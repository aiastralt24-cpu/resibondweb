import { staticSeo } from "@/lib/seo-defaults";
import type { Metadata as CmsMetadata } from "next";
import { applyCmsSEO } from "@/lib/cms-seo";
import type { Metadata } from "next";
import { InternalPageHero } from "@/components/internal-page-hero";
import { getProducts } from "@/lib/catalog-data";
import { createPageMetadata } from "@/lib/seo";
import { CatalogueExplorer } from "./catalogue-explorer";

const baseMetadata = staticSeo["/products"];

export const revalidate = 60;

export default async function ProductsPage() {
  const products = await getProducts();
  return <><InternalPageHero path="/products" eyebrow={`Product catalogue · ${products.length} products`} title="Find a Resibond product." description="Search by job, surface or chemistry. Filter and compare without leaving the catalogue." className="catalogue-hero" /><section className="section-shell catalogue-shell"><CatalogueExplorer products={products} /></section></>;
}

export async function generateMetadata(): Promise<CmsMetadata> {
  return applyCmsSEO(baseMetadata, "/products");
}
