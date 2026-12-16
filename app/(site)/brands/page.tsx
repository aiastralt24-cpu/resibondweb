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

const baseMetadata = staticSeo["/brands"];

export const revalidate = 60;
export default async function Page() {
  const products = await getProducts();
  const ranges = [...new Set(products.map((product) => product.range))];
  return <>
    <Breadcrumbs backHref="/products" backLabel="Products" items={[{ label: "Home", href: "/" }, { label: "Products", href: "/products" }, { label: "By range" }]} />
    <header className="page-hero compact-page-hero"><span className="section-index">Range directory</span><SeoHeading path={"/brands"}>Two ranges. One application-led system.</SeoHeading><CmsIntro path="/brands">Explore the core Resibond range and the application-specific Resibond NXT portfolio.</CmsIntro></header>
    <section className="section-shell"><div className="directory-grid">{ranges.map((range) => {
      const matches = products.filter((product) => product.range === range);
      return <article key={range}><span className="section-index">{matches.length} products</span><h2><Link href={`/brands/${slugify(range)}`}>{range}</Link></h2><p>{range === "Resibond" ? "Core sealing, glazing, gap-filling and bonding products." : "Application-specific products for professional installation routes."}</p><div>{matches.map((product) => <Link key={product.slug} href={`/products/${product.slug}`}>{product.name} →</Link>)}</div></article>;
    })}</div></section>
    <CmsPageSections path="/brands" />
  </>;
}

export async function generateMetadata(): Promise<CmsMetadata> {
  return applyCmsSEO(baseMetadata, "/brands");
}
