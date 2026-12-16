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

const baseMetadata = staticSeo["/environments"];

export const revalidate = 60;
export default async function Page() {
  const products = await getProducts();
  const environments = [...new Set(products.flatMap((product) => product.environment))].sort();
  return <>
    <Breadcrumbs backHref="/products" backLabel="Products" items={[{ label: "Home", href: "/" }, { label: "Products", href: "/products" }, { label: "By environment" }]} />
    <header className="page-hero compact-page-hero"><span className="section-index">Exposure guide</span><SeoHeading path={"/environments"}>Choose where the joint performs.</SeoHeading><CmsIntro path="/environments">Start with interior, exterior or specialist exposure, then confirm the application, surfaces and latest technical documentation.</CmsIntro></header>
    <section className="section-shell"><div className="directory-grid">{environments.map((environment) => {
      const matches = products.filter((product) => product.environment.includes(environment));
      return <article key={environment}><span className="section-index">{matches.length} products</span><h2><Link href={`/environments/${slugify(environment)}`}>{environment}</Link></h2><p>{environment === "Interior" ? "Products for indoor finishing, sanitary joints, mounting and frame junctions." : environment === "Exterior" ? "Products for weather-exposed joints, façades, frames and exterior bonding." : "Products for industrial, HVAC, fire-related and high-temperature applications."}</p><div>{matches.map((product) => <Link key={product.slug} href={`/products/${product.slug}`}>{product.name} →</Link>)}</div></article>;
    })}</div></section>
    <CmsPageSections path="/environments" />
  </>;
}

export async function generateMetadata(): Promise<CmsMetadata> {
  return applyCmsSEO(baseMetadata, "/environments");
}
