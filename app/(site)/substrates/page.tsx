import { getSeoHeading, getPageIntro } from "@/lib/cms-seo";
import { CmsPageSections } from "@/components/cms-page-content";
import { staticSeo } from "@/lib/seo-defaults";
import type { Metadata as CmsMetadata } from "next";
import { applyCmsSEO } from "@/lib/cms-seo";
import type { Metadata } from "next";
import { slugify, substrateAliases } from "@/lib/catalog";
import { getProducts } from "@/lib/catalog-data";
import { SubstrateDirectory } from "@/components/substrate-directory";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { createPageMetadata } from "@/lib/seo";

const baseMetadata = staticSeo["/substrates"];

export const revalidate = 60;
export default async function Page() {
  const products = await getProducts();
  const substrates = [...new Set(products.flatMap((product) => product.substrates))].sort();
  const entries = substrates.map((name) => ({
    name,
    slug: slugify(name),
    aliases: substrateAliases[name] || [],
    products: products
      .filter((product) => product.substrates.includes(name))
      .map((product) => ({ name: product.name, slug: product.slug })),
  }));

  const [heading, description] = await Promise.all([getSeoHeading("/substrates"), getPageIntro("/substrates")]);
  return <><Breadcrumbs backHref="/products" backLabel="Products" items={[{ label: "Home", href: "/" }, { label: "Products", href: "/products" }, { label: "By substrate" }]} /><SubstrateDirectory heading={heading} description={description} entries={entries} /><CmsPageSections path="/substrates" /></>;
}

export async function generateMetadata(): Promise<CmsMetadata> {
  return applyCmsSEO(baseMetadata, "/substrates");
}
