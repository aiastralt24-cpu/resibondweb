import { staticSeo } from "@/lib/seo-defaults";
import type { Metadata as CmsMetadata } from "next";
import { applyCmsSEO } from "@/lib/cms-seo";
import type { Metadata } from "next";
import { getProducts } from "@/lib/catalog-data";
import { UnifiedFinder } from "./unified-finder";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { InternalPageHero } from "@/components/internal-page-hero";
import { createPageMetadata } from "@/lib/seo";

const baseMetadata = staticSeo["/product-finder"];

export const revalidate = 60;

export default async function Page() {
  const products = await getProducts();
  return <>
    <Breadcrumbs backHref="/products" backLabel="Products" items={[{ label: "Home", href: "/" }, { label: "Products", href: "/products" }, { label: "Guided finder" }]} />
    <InternalPageHero path="/product-finder" eyebrow="Product finder" title="Find the right product." description="Match two surfaces for a ranked recommendation, or browse by application, exposure and chemistry." />
    <section className="section-shell catalogue-shell" id="finder"><UnifiedFinder products={products} /></section>
  </>;
}

export async function generateMetadata(): Promise<CmsMetadata> {
  return applyCmsSEO(baseMetadata, "/product-finder");
}
