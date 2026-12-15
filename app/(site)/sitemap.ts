import type { MetadataRoute } from "next";
import { slugify } from "@/lib/catalog";
import { getProducts, getSolutions } from "@/lib/catalog-data";
import { contentUpdatedAt, siteUrl } from "@/lib/seo";
import { getAllPageSEO } from "@/lib/cms-seo";
import { getSEOSettings, pathLines } from "@/lib/seo-settings";

export const revalidate = 60;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, solutions, seoRecords, settings] = await Promise.all([getProducts(), getSolutions(), getAllPageSEO(), getSEOSettings()]);
  const chemistries = [...new Set(products.map((product) => product.chemistry))];
  const environments = [...new Set(products.flatMap((product) => product.environment))];
  const ranges = [...new Set(products.map((product) => product.range))];
  const applications = [...new Set(products.flatMap((product) => product.applications))];
  const substrates = [...new Set(products.flatMap((product) => product.substrates))];
  const base = siteUrl;
  const seoByPath = new Map(seoRecords.map(record => [record.path, record.updatedAt]));
  const modified = (path: string, contentDate?: string | Date) => {
    const dates = [contentDate, seoByPath.get(path)].filter((date): date is string | Date => Boolean(date)).map(date => new Date(date)).filter(date => !Number.isNaN(date.getTime()));
    return dates.length ? new Date(Math.max(...dates.map(date => date.getTime()))) : undefined;
  };
  const staticRoutes = ["", "/products", "/solutions", "/chemistries", "/applications", "/substrates", "/environments", "/brands", "/product-finder", "/technical-data-sheets", "/about", "/privacy", "/contact"];
  const entries: MetadataRoute.Sitemap = [
    ...staticRoutes.map((route) => ({ url: `${base}${route}`, lastModified: modified(route || "/", contentUpdatedAt), changeFrequency: "monthly" as const, priority: route === "" ? 1 : 0.7 })),
    ...products.map((product) => ({ url: `${base}/products/${product.slug}`, lastModified: modified(`/products/${product.slug}`, product.updatedAt), changeFrequency: "monthly" as const, priority: 0.9 })),
    ...solutions.map((solution) => ({ url: `${base}/solutions/${solution.slug}`, lastModified: modified(`/solutions/${solution.slug}`, solution.updatedAt), changeFrequency: "monthly" as const, priority: 0.85 })),
    ...chemistries.map((label) => ({ url: `${base}/chemistries/${slugify(label)}`, changeFrequency: "monthly" as const, priority: 0.8 })),
    ...environments.map((label) => ({ url: `${base}/environments/${slugify(label)}`, changeFrequency: "monthly" as const, priority: 0.8 })),
    ...ranges.map((label) => ({ url: `${base}/brands/${slugify(label)}`, changeFrequency: "monthly" as const, priority: 0.8 })),
    ...applications.map((label) => ({ url: `${base}/applications/${slugify(label)}`, changeFrequency: "monthly" as const, priority: 0.7 })),
    ...substrates.map((label) => ({ url: `${base}/substrates/${slugify(label)}`, changeFrequency: "monthly" as const, priority: 0.7 })),
  ];
  const excluded = new Set(seoRecords.filter((record) => record.includeInSitemap === false || record.indexing === "noindex" || (record.canonicalPath && record.canonicalPath !== record.path)).map((record) => record.path));
  for (const path of pathLines(settings.sitemapExcludedPaths)) excluded.add(path);
  return [...new Map(entries.filter((entry) => !excluded.has(new URL(entry.url).pathname)).map(entry => [entry.url, entry])).values()];
}
