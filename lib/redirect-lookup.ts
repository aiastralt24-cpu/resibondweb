import { validRedirectPath } from "@/lib/redirect-path";

type Redirect = { source: string; destination: string; status: string; enabled?: boolean };
let cached: { until: number; entries: Promise<Map<string, Redirect>> } | undefined;

export async function findRedirect(path: string): Promise<Redirect | undefined> {
  if (process.env.PAYLOAD_CMS_ENABLED !== "true" && !(process.env.DATABASE_URL && process.env.PAYLOAD_SECRET)) return;
  if (!cached || cached.until < Date.now()) {
    const entries = (async () => {
      const [{ getPayload }, { default: config }] = await Promise.all([import("payload"), import("@payload-config")]);
      const payload = await getPayload({ config });
      const result = await payload.find({ collection: "redirects", where: { enabled: { equals: true } }, limit: 5000, pagination: false, overrideAccess: true });
      const map = new Map<string, Redirect>();
      for (const doc of result.docs as unknown as Redirect[]) {
        if (validRedirectPath(doc.source, true) && validRedirectPath(doc.destination) && (doc.status === "301" || doc.status === "302")) map.set(doc.source, doc);
      }
      return map;
    })().catch(error => { cached = undefined; console.error("Unable to load CMS redirects", error); return new Map<string, Redirect>(); });
    cached = { until: Date.now() + 30_000, entries };
  }
  const map = await cached.entries;
  const first = map.get(path);
  if (!first) return;
  const seen = new Set([path]);
  let destination = first.destination;
  while (map.has(destination)) {
    if (seen.has(destination)) return;
    seen.add(destination);
    destination = map.get(destination)!.destination;
  }
  return { ...first, destination };
}
