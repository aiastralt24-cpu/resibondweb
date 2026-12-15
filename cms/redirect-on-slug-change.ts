import type { CollectionAfterChangeHook } from "payload";

export function redirectOnSlugChange(prefix: "/products" | "/solutions"): CollectionAfterChangeHook {
  return async ({ doc, previousDoc, req, operation }) => {
    if (operation !== "update" || previousDoc?._status !== "published" || doc._status !== "published" || !previousDoc.slug || previousDoc.slug === doc.slug) return doc;
    const source = `${prefix}/${previousDoc.slug}`;
    const destination = `${prefix}/${doc.slug}`;
    try {
      const existing = await req.payload.find({ collection: "redirects", where: { source: { equals: source } }, limit: 1, overrideAccess: true, req });
      if (!existing.docs.length) await req.payload.create({ collection: "redirects", overrideAccess: true, req, data: { source, destination, status: "301", enabled: true } });
    } catch (error) {
      req.payload.logger.warn({ err: error, msg: `Could not create redirect for ${source}. Review Redirects in the CMS.` });
    }
    return doc;
  };
}
