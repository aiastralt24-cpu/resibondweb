import { getProducts, getSolutions } from "@/lib/catalog-data";
import { siteUrl } from "@/lib/seo";
import { getSEOSettings, pathLines } from "@/lib/seo-settings";
import { getAllPageSEO } from "@/lib/cms-seo";

export const revalidate = 60;

export async function GET() {
  const [products, solutions, settings, seo] = await Promise.all([getProducts(), getSolutions(), getSEOSettings(), getAllPageSEO()]);
  const excluded = new Set([...pathLines(settings.aiExcludedPaths), ...seo.filter(record => record.indexing === "noindex" || (record.canonicalPath && record.canonicalPath !== record.path)).map(record => record.path)]);
  const directories = [
    ["Products", "/products", "Complete current product catalogue."],
    ["Product finder", "/product-finder", "Filter recommendations by application, surface, environment and chemistry."],
    ["Solutions", "/solutions", "Application-led selection guides."],
    ["Chemistries", "/chemistries", "Acrylic, acetoxy, neutral, hybrid and SBS chemistry guides."],
    ["Applications", "/applications", "Product routes organised by job."],
    ["Substrates", "/substrates", "Compatibility routes organised by surface."],
    ["Technical data sheets", "/technical-data-sheets", "Available official TDS documents."],
  ];
  const content = [
    "# Resibond",
    "",
    `> ${settings.aiIntro}`,
    "",
    "## Official website",
    `- Canonical site: ${siteUrl}`,
    "- Customer support: customercare@astraladhesives.com",
    "- Phone: +91-7311103331",
    "",
    "## Primary directories",
    ...directories.filter(([, path]) => !excluded.has(path)).map(([name, path, description]) => `- [${name}](${siteUrl}${path}): ${description}`),
    "",
    ...(settings.aiIncludeSolutions ? ["## Solution guides", ...solutions.filter(item => !excluded.has(`/solutions/${item.slug}`)).map((item) => `- [${item.name}](${siteUrl}/solutions/${item.slug}): ${item.description}`)] : []),
    "",
    ...(settings.aiIncludeProducts ? ["## Product pages", ...products.filter(item => !excluded.has(`/products/${item.slug}`)).map((item) => `- [${item.name}](${siteUrl}/products/${item.slug}): ${item.positioning} Chemistry: ${item.chemistry}. Environments: ${item.environment.join(", ")}.`)] : []),
    "",
    "## Source and safety policy",
    "Specifications are published only when supported by official product information. Always confirm compatibility, preparation, limitations and performance in the current technical data sheet before specification or use.",
  ].join("\n");

  return new Response(content, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=60" } });
}
