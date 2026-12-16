import { cmsRequestAuthorized } from "@/lib/cms-mfa-access";
import { cmsOrigins } from "@/lib/cms-origins";
import { validSeoPath } from "@/lib/seo-audit";
import { auditOrigin, inspectPage, traceSitePath } from "@/lib/seo-inspection";
import { readSearchConsole } from "@/lib/search-console";
import { getMfaPayload } from "@/lib/mfa-store";
import { syncWebsiteSEO } from "@/cms/sync-website-seo";
import sitemap from "@/app/(site)/sitemap";
import { normalizeStaticImagePath } from "@/lib/site-image-alt";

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
    if (body.action === "save-image-alt") {
      const imagePath = typeof body.path === "string" ? normalizeStaticImagePath(body.path) : "";
      const altText = typeof (body as { altText?: unknown }).altText === "string" ? (body as { altText: string }).altText.trim() : "";
      const decorative = (body as { decorative?: unknown }).decorative === true;
      if (!/^\/assets\/[a-zA-Z0-9_./% -]+$/.test(imagePath) || imagePath.includes("..") || altText.length > 500) return reply({ error: "Invalid image path or alt text." }, 400);
      if (!decorative && !altText) return reply({ error: "Add alt text or mark the image as decorative." }, 400);
      const found = await payload.find({ collection: "site-image-alts", where: { imagePath: { equals: imagePath } }, limit: 1, depth: 0, overrideAccess: true });
      const before = found.docs[0] as { id: string | number; altText?: string | null; decorative?: boolean | null } | undefined;
      const saved = before
        ? await payload.update({ collection: "site-image-alts", id: before.id, data: { altText, decorative }, overrideAccess: true })
        : await payload.create({ collection: "site-image-alts", data: { imagePath, altText, decorative }, overrideAccess: true });
      const { user } = await payload.auth({ headers: request.headers });
      if (user) await payload.create({ collection: "audit-logs" as never, overrideAccess: true, data: {
        action: before ? "update" : "create", entity: "Site image alt text", documentId: String(saved.id), documentLabel: imagePath,
        actorEmail: user.email || "Unknown user", actorRole: user.role || "editor",
        changes: [{ field: "altText", before: before?.altText || "", after: altText }, { field: "decorative", before: String(Boolean(before?.decorative)), after: String(decorative) }],
      } as never });
      return reply({ imagePath, altText, decorative });
    }
    if (body.action === "save-h1") {
      if (!validSeoPath(body.path)) return reply({ error: "Invalid page path." }, 400);
      const h1 = typeof (body as { h1?: unknown }).h1 === "string" ? (body as { h1: string }).h1.trim() : "";
      if (!h1 || h1.length > 240) return reply({ error: "Enter an H1 heading up to 240 characters." }, 400);
      const found = await payload.find({ collection: "page-seo", where: { and: [{ path: { equals: body.path } }, { inWebsite: { equals: true } }] }, limit: 1, depth: 0, overrideAccess: true, context: { skipWebsiteSEOSync: true } });
      const record = found.docs[0] as { id: string | number; h1Override?: string | null } | undefined;
      if (!record) return reply({ error: "Unknown website page." }, 404);
      const previous = record.h1Override || "";
      await payload.update({ collection: "page-seo", id: record.id, data: { h1Override: h1 }, overrideAccess: true, context: { skipWebsiteSEOSync: true } });
      const { user } = await payload.auth({ headers: request.headers });
      if (user) await payload.create({ collection: "audit-logs" as never, overrideAccess: true, data: {
        action: "update", entity: "Page SEO", documentId: String(record.id), documentLabel: body.path,
        actorEmail: user.email || "Unknown user", actorRole: user.role || "editor",
        changes: [{ field: "h1Override", before: previous, after: h1 }],
      } as never });
      return reply({ path: body.path, h1 });
    }
    if (body.action === "audit" && validSeoPath(body.path)) {
      const page = await payload.find({ collection: "page-seo", where: { and: [{ path: { equals: body.path } }, { inWebsite: { equals: true } }] }, limit: 1, depth: 0, overrideAccess: true, context: { skipWebsiteSEOSync: true } });
      if (!page.docs.length) return reply({ error: "Unknown website page." }, 404);
      return reply(await inspectPage(body.path));
    }
    if (body.action === "content-audit") {
      await syncWebsiteSEO(payload);
      const [records, sitemapEntries] = await Promise.all([
        payload.find({ collection: "page-seo", where: { inWebsite: { equals: true } }, limit: 5000, pagination: false, depth: 0, overrideAccess: true, context: { skipWebsiteSEOSync: true }, sort: "path" }),
        sitemap(),
      ]);
      const pagesByPath = new Map(records.docs.filter((record: { path: string }) => validSeoPath(record.path)).map((record: { id: string | number; path: string; canonicalPath?: string | null; indexing?: string | null }) => [record.path, record]));
      const paths = [...pagesByPath.keys()];
      const inSitemap = new Set(sitemapEntries.map(entry => new URL(entry.url).pathname));
      const pages = [];
      for (let i = 0; i < paths.length; i += 4) {
        pages.push(...await Promise.all(paths.slice(i, i + 4).map(async path => {
          try {
            const result = await inspectPage(path, { checkLinks: false });
            const pageRecord = pagesByPath.get(path)!;
            return { id: pageRecord.id, path, title: result.title, description: result.description, h1: result.h1, h1Count: result.h1TagCount,
              canonicalPath: pageRecord.canonicalPath || path, indexing: pageRecord.indexing === "noindex" ? "noindex" : "index",
              sitemap: inSitemap.has(path), status: result.trace.status, error: result.trace.error || (result.trace.status >= 400 ? "Page returned HTTP " + result.trace.status : undefined), images: result.images };
          } catch {
            const pageRecord = pagesByPath.get(path)!;
            return { id: pageRecord.id, path, title: "", description: "", h1: [], h1Count: 0, canonicalPath: pageRecord.canonicalPath || path,
              indexing: pageRecord.indexing === "noindex" ? "noindex" : "index", sitemap: inSitemap.has(path), status: 0, error: "Page could not be scanned.", images: [] };
          }
        })));
      }
      const mediaMap = new Map<string, { src: string; alt: string | null; pages: Set<string>; missingAlt: boolean; decorative: boolean }>();
      for (const page of pages) for (const image of page.images) {
        const existing = mediaMap.get(image.src);
        if (existing) {
          existing.pages.add(page.path);
          if (image.missingAlt) existing.missingAlt = true;
          if (image.alt && !existing.alt) existing.alt = image.alt;
        } else mediaMap.set(image.src, { src: image.src, alt: image.alt, pages: new Set([page.path]), missingAlt: image.missingAlt, decorative: image.decorative });
      }
      const [imageAlts] = await Promise.all([payload.find({ collection: "site-image-alts", limit: 5000, pagination: false, depth: 0, overrideAccess: true })]);
      const overrides = new Map(imageAlts.docs.map(record => [normalizeStaticImagePath(record.imagePath), record]));
      const media = [...mediaMap.values()].map(image => {
        const override = overrides.get(normalizeStaticImagePath(image.src)) as { altText?: string | null; decorative?: boolean | null } | undefined;
        return { ...image, alt: override ? (override.decorative ? "" : override.altText || "") : image.alt,
          decorative: override ? Boolean(override.decorative) : image.decorative,
          missingAlt: override ? (!override.decorative && !override.altText?.trim()) : image.missingAlt,
          pages: [...image.pages].sort() };
      }).sort((a, b) => Number(b.missingAlt) - Number(a.missingAlt) || a.src.localeCompare(b.src));
      return reply({ pages, media, sitemapCount: inSitemap.size, scannedAt: new Date().toISOString() });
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
