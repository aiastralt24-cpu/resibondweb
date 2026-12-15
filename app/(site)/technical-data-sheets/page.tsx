import { staticSeo } from "@/lib/seo-defaults";
import type { Metadata as CmsMetadata } from "next";
import { applyCmsSEO } from "@/lib/cms-seo";
import type { Metadata } from "next";import Link from "next/link";import { InternalPageHero } from "@/components/internal-page-hero";import { TechnicalDocumentDirectory } from "@/components/technical-document-directory";import { getProducts } from "@/lib/catalog-data";
const baseMetadata = staticSeo["/technical-data-sheets"];
export const revalidate = 60;
export default async function Page(){const products=await getProducts();const available=products.filter((product)=>product.tdsUrl).length;return <><InternalPageHero path="/technical-data-sheets" eyebrow="Technical library" title="Product data sheets." description="Find available Resibond technical data sheets by product." /><section className="section-shell"><aside className="document-scope-note" aria-label="Technical document availability"><strong>Document scope</strong><p>This library contains available TDS documents. Contact the technical team for SDS or certification requests.</p><Link href="/contact?source=technical-library">Request a document →</Link></aside><TechnicalDocumentDirectory products={products}/><p className="directory-note">{available} of {products.length} product TDS documents are available.</p></section></>}

export async function generateMetadata(): Promise<CmsMetadata> {
  return applyCmsSEO(baseMetadata, "/technical-data-sheets");
}
