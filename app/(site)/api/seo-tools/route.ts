import { cmsRequestAuthorized } from "@/lib/cms-mfa-access";
import { cmsOrigins } from "@/lib/cms-origins";
import { validSeoPath } from "@/lib/seo-audit";
import { auditOrigin, inspectPage, traceSitePath } from "@/lib/seo-inspection";
import { readSearchConsole } from "@/lib/search-console";
import { getMfaPayload } from "@/lib/mfa-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || !cmsOrigins(process.env).csrf.includes(origin) || !await cmsRequestAuthorized(request.headers)) return reply({ error: "Unauthorized." }, 403);
  try {
    const body = await request.json() as { action?: string; path?: unknown };
    if (body.action === "search-console") return reply(await readSearchConsole());
    const payload = await getMfaPayload();
    if (body.action === "audit" && validSeoPath(body.path)) {
      const page = await payload.find({ collection: "page-seo", where: { and: [{ path: { equals: body.path } }, { inWebsite: { equals: true } }] }, limit: 1, depth: 0, overrideAccess: true, context: { skipWebsiteSEOSync: true } });
      if (!page.docs.length) return reply({ error: "Unknown website page." }, 404);
      return reply(await inspectPage(body.path));
    }
    if (body.action === "redirects") {
      const redirects = await payload.find({ collection: "redirects", where: { enabled: { equals: true } }, limit: 50, depth: 0, overrideAccess: true });
      const results = [];
      for (let i = 0; i < redirects.docs.length; i += 5) {
        results.push(...await Promise.all(redirects.docs.slice(i, i + 5).map(async entry => {
          const result = await traceSitePath(entry.source, auditOrigin());
          return { ...result.trace, expected: entry.destination, configuredStatus: entry.status };
        })));
      }
      return reply({ results, total: redirects.totalDocs });
    }
    return reply({ error: "Invalid action." }, 400);
  } catch (error) {
    return reply({ error: error instanceof Error && ["Search Console is not configured.", "Search Console authentication failed.", "Search Console could not read this property.", "Page exceeds the 2 MB audit limit."].includes(error.message) ? error.message : "The check could not be completed." }, 500);
  }
}
