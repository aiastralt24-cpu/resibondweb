import type { Metadata } from "next";
import type { Payload } from "payload";
import { slugify } from "@/lib/catalog";
import { createPageMetadata, defaultSocialImage, siteName } from "@/lib/seo";
import { staticSeo } from "@/lib/seo-defaults";

type InventoryProduct = {
  slug: string; name: string; chemistry: string; range: string; positioning: string; description: string;
  imageURL?: string | null; imageFile?: { url?: string | null } | number | null;
  applications?: Array<{ value: string }>; substrates?: Array<{ value: string }>;
  environment?: Array<{ value: string }>;
};
type InventorySolution = { slug: string; name: string; description: string };
type PageType = "Page" | "Product" | "Solution" | "Application" | "Surface" | "Chemistry" | "Environment" | "Range";
type ExistingSEO = { id: string | number; path: string; inWebsite?: boolean | null; pageType?: PageType | null };

function pageType(path: string): PageType {
  const types: Record<string, PageType> = { products: "Product", solutions: "Solution", applications: "Application", substrates: "Surface", chemistries: "Chemistry", environments: "Environment", brands: "Range" };
  const parts = path.split("/");
  return parts.length === 3 ? types[parts[1]] || "Page" : "Page";
}

function inventory(products: InventoryProduct[], solutions: InventorySolution[]) {
  const pages = new Map<string, Metadata>(Object.entries(staticSeo));
  for (const product of products) {
    const path = `/products/${product.slug}`;
    const image = product.imageFile && typeof product.imageFile === "object" ? product.imageFile.url : product.imageURL;
    pages.set(path, createPageMetadata({
      title: `${product.name} ${product.chemistry} ${product.chemistry === "SBS" ? "Adhesive" : "Sealant"}`,
      description: `${product.positioning} ${product.description}`.slice(0, 158), path, image: image || undefined,
    }));
  }
  for (const solution of solutions) {
    pages.set(`/solutions/${solution.slug}`, { title: solution.name, description: solution.description,
      openGraph: { title: `${solution.name} | ${siteName}`, description: solution.description } });
  }
  const addDirectory = (kind: string, labels: string[], title: (label: string) => string, description: (label: string) => string) => {
    for (const label of new Set(labels)) {
      const path = `/${kind}/${slugify(label)}`;
      if (path.endsWith("/")) continue;
      pages.set(path, createPageMetadata({ title: title(label), description: description(label), path }));
    }
  };
  addDirectory("applications", products.flatMap(p => p.applications?.map(v => v.value) || []), l => `${l} Sealants & Adhesives`, l => `Compare Resibond sealants and adhesives recommended for ${l.toLowerCase()}, including suitable chemistries, surfaces and environments.`);
  addDirectory("substrates", products.flatMap(p => p.substrates?.map(v => v.value) || []), l => `Sealants & Adhesives for ${l}`, l => `Compare Resibond sealants and adhesives for ${l.toLowerCase()} surfaces, with application and compatibility guidance.`);
  addDirectory("chemistries", products.map(p => p.chemistry), l => `${l} Sealants & Adhesives`, l => `Compare Resibond ${l.toLowerCase()} sealants and adhesives by application, surface and environment.`);
  addDirectory("environments", products.flatMap(p => p.environment?.map(v => v.value) || []), l => `${l} Sealants & Adhesives`, l => `Compare Resibond sealants and adhesives for ${l.toLowerCase()} applications by chemistry, job and surface.`);
  for (const range of new Set(products.map(p => p.range))) {
    const core = range === "Resibond";
    pages.set(`/brands/${slugify(range)}`, {
      title: core ? "Professional Sealants & Adhesives" : `${range} Professional Sealants`,
      description: core ? "Explore the Resibond range of professional sealants and adhesives for glazing, weatherproofing, sanitary applications, gap filling and bonding." : "Explore Resibond NXT professional sealants for fire protection, HVAC ducting, mirror installation and sanitary applications.",
      openGraph: { title: core ? "Resibond Professional Sealants & Adhesives" : `${range} Professional Sealants`, description: core ? "Professional products for glazing, weatherproofing, sanitary applications, gap filling and bonding." : "Professional sealants for fire protection, HVAC ducting, mirror installation and sanitary applications." },
    });
  }
  return pages;
}

function defaults(path: string, metadata: Metadata) {
  const title = metadata.title;
  const fullTitle = typeof title === "string" ? `${title} | ${siteName}` : title && ("absolute" in title ? title.absolute : title.default);
  const graphTitle = metadata.openGraph?.title;
  const images = metadata.openGraph?.images;
  const firstImage = Array.isArray(images) ? images[0] : images;
  const imageUrl = typeof firstImage === "string" ? firstImage : firstImage && typeof firstImage === "object" && "url" in firstImage ? String(firstImage.url) : defaultSocialImage;
  return {
    path, pageType: pageType(path), seoTitle: fullTitle || siteName, seoDescription: metadata.description || "",
    socialTitle: typeof graphTitle === "string" ? graphTitle : fullTitle || siteName,
    socialDescription: metadata.openGraph?.description || metadata.description || "",
    socialImageUrl: imageUrl, canonicalPath: path,
    indexing: metadata.robots && typeof metadata.robots === "object" && metadata.robots.index === false ? "noindex" as const : "inherit" as const,
    inWebsite: true, managed: true,
  };
}

const syncing = new WeakMap<Payload, Promise<void>>();

async function sync(payload: Payload) {
  const context = { skipWebsiteSEOSync: true };
  const [products, solutions, existing] = await Promise.all([
    payload.find({ collection: "products", where: { _status: { equals: "published" } }, limit: 1000, pagination: false, depth: 1, overrideAccess: true, context }),
    payload.find({ collection: "solutions", where: { _status: { equals: "published" } }, limit: 1000, pagination: false, depth: 0, overrideAccess: true, context }),
    payload.find({ collection: "page-seo", limit: 5000, pagination: false, depth: 0, overrideAccess: true, context }),
  ]);
  const pages = inventory(products.docs as unknown as InventoryProduct[], solutions.docs as unknown as InventorySolution[]);
  const records = existing.docs as unknown as ExistingSEO[];
  const byPath = new Map(records.map(record => [record.path, record]));
  const changes: Array<() => Promise<unknown>> = [];
  for (const [path, metadata] of pages) {
    const record = byPath.get(path);
    if (!record) changes.push(() => payload.create({ collection: "page-seo", overrideAccess: true, context, data: defaults(path, metadata) }));
    else if (!record.inWebsite || record.pageType !== pageType(path)) changes.push(() => payload.update({ collection: "page-seo", id: record.id, overrideAccess: true, context, data: { inWebsite: true, pageType: pageType(path) } }));
  }
  for (const record of records) {
    if (record.inWebsite && !pages.has(record.path)) changes.push(() => payload.update({ collection: "page-seo", id: record.id, overrideAccess: true, context, data: { inWebsite: false } }));
  }
  for (let i = 0; i < changes.length; i += 10) await Promise.all(changes.slice(i, i + 10).map(change => change()));
}

export async function syncWebsiteSEO(payload: Payload) {
  const current = syncing.get(payload);
  if (current) return current;
  const work = sync(payload).finally(() => syncing.delete(payload));
  syncing.set(payload, work);
  return work;
}
