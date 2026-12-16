import { SeoHeading } from "@/components/seo-heading";
import { CmsIntro, CmsPageSections } from "@/components/cms-page-content";
import { staticSeo } from "@/lib/seo-defaults";
import type { Metadata as CmsMetadata } from "next";
import { applyCmsSEO } from "@/lib/cms-seo";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { slugify } from "@/lib/catalog";
import { getProducts } from "@/lib/catalog-data";
import { createPageMetadata } from "@/lib/seo";

const baseMetadata = staticSeo["/chemistries"];

const chemistrySummaries: Record<string, string> = {
  Acrylic: "Products for interior gaps, sanitary finishing, frames, HVAC and fire-stop applications.",
  Acetoxy: "Products for general-purpose and sanitary sealing applications.",
  Neutral: "Products for glazing, façades, weatherproofing and finish-sensitive joints.",
  Hybrid: "Products for sealing, mounting and bonding across mixed materials.",
  SBS: "Construction adhesives for fixing and mounting applications.",
};

export const revalidate = 60;
export default async function ChemistriesPage(){const products=await getProducts();const chemistries=[...new Set(products.map((product)=>product.chemistry))];return <><Breadcrumbs backHref="/products" backLabel="Products" items={[{label:"Home",href:"/"},{label:"Products",href:"/products"},{label:"By chemistry"}]}/><header className="page-hero"><span className="section-index">Chemistry guide</span><SeoHeading path={"/chemistries"}>Choose the chemistry that fits the joint.</SeoHeading><CmsIntro path="/chemistries">Compare the Resibond range by chemistry and intended application.</CmsIntro></header><section className="section-shell"><div className="directory-grid">{chemistries.map((chemistry)=>{const matches=products.filter((product)=>product.chemistry===chemistry);return <article key={chemistry}><span className="section-index">{matches.length} products</span><h2><Link href={`/chemistries/${slugify(chemistry)}`}>{chemistry}</Link></h2><p>{chemistrySummaries[chemistry]}</p><div>{matches.map((product)=><Link key={product.slug} href={`/products/${product.slug}`}>{product.name} →</Link>)}</div></article>})}</div></section><CmsPageSections path="/chemistries" /></>}

export async function generateMetadata(): Promise<CmsMetadata> {
  return applyCmsSEO(baseMetadata, "/chemistries");
}
