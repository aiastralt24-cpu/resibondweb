import { SeoHeading } from "@/components/seo-heading";
import { CmsIntro, CmsPageSections } from "@/components/cms-page-content";
import type { Metadata as CmsMetadata } from "next";
import { applyCmsSEO } from "@/lib/cms-seo";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BreadcrumbJsonLd } from "@/components/breadcrumb-json-ld";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd } from "@/components/json-ld";
import { ProductCard } from "@/components/product-card";
import { slugify } from "@/lib/catalog";
import { getProducts } from "@/lib/catalog-data";
import { createPageMetadata, siteUrl } from "@/lib/seo";

export const revalidate = 60;
async function getEnvironments() { return [...new Set((await getProducts()).flatMap((product) => product.environment))].sort(); }
async function getEnvironment(slug: string) { return (await getEnvironments()).find((item) => slugify(item) === slug); }
export async function generateStaticParams() { return (await getEnvironments()).map((environment) => ({ slug: slugify(environment) })); }
async function baseMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const environment = await getEnvironment((await params).slug);
  return environment ? createPageMetadata({ title: `${environment} Sealants & Adhesives`, description: `Compare Resibond sealants and adhesives for ${environment.toLowerCase()} applications by chemistry, job and surface.`, path: `/environments/${slugify(environment)}` }) : {};
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const [environment, products] = await Promise.all([getEnvironment((await params).slug), getProducts()]); if (!environment) notFound();
  const matches = products.filter((product) => product.environment.includes(environment));
  const base = siteUrl;
  return <>
    <BreadcrumbJsonLd items={[{ name: "Home", path: "/" }, { name: "Environments", path: "/environments" }, { name: environment, path: `/environments/${slugify(environment)}` }]} />
    <JsonLd data={{ "@context": "https://schema.org", "@type": "CollectionPage", name: `${environment} Resibond products`, url: `${base}/environments/${slugify(environment)}`, mainEntity: { "@type": "ItemList", itemListElement: matches.map((product, index) => ({ "@type": "ListItem", position: index + 1, name: product.name, url: `${base}/products/${product.slug}` })) } }} />
    <Breadcrumbs backHref="/environments" backLabel="Environments" items={[{ label: "Home", href: "/" }, { label: "Products", href: "/products" }, { label: "By environment", href: "/environments" }, { label: environment }]} />
    <header className="page-hero compact-page-hero"><span className="section-index">{matches.length} products</span><SeoHeading path={`/environments/${slugify(environment)}`}>{environment} products.</SeoHeading><CmsIntro path={`/environments/${slugify(environment)}`}>Use exposure as an initial filter, then confirm the application, surfaces, movement and technical data.</CmsIntro><Link className="button primary" href="/product-finder">Refine in Product Finder →</Link></header>
    <section className="section-shell"><div className="product-grid">{matches.map((product) => <ProductCard key={product.slug} product={product} />)}</div></section>
    <CmsPageSections path={`/environments/${slugify(environment)}`} />
  </>;
}

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<CmsMetadata> {
  const { slug } = await props.params;
  return applyCmsSEO(await baseMetadata(props), `/environments/${slug}`);
}
