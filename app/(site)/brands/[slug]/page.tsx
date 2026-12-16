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
import { siteUrl } from "@/lib/seo";

export const revalidate = 60;
async function getRanges() { return [...new Set((await getProducts()).map((product) => product.range))]; }
async function getRange(slug: string) { return (await getRanges()).find((range) => slugify(range) === slug); }
export async function generateStaticParams() { return (await getRanges()).map((range) => ({ slug: slugify(range) })); }
async function baseMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const range = await getRange((await params).slug);
  if (!range) return {};
  const isCoreRange = range === "Resibond";
  return {
    title: isCoreRange ? "Professional Sealants & Adhesives" : `${range} Professional Sealants`,
    description: isCoreRange
      ? "Explore the Resibond range of professional sealants and adhesives for glazing, weatherproofing, sanitary applications, gap filling and bonding."
      : "Explore Resibond NXT professional sealants for fire protection, HVAC ducting, mirror installation and sanitary applications.",
    alternates: { canonical: `/brands/${slugify(range)}` },
    openGraph: {
      title: isCoreRange ? "Resibond Professional Sealants & Adhesives" : `${range} Professional Sealants`,
      description: isCoreRange
        ? "Professional products for glazing, weatherproofing, sanitary applications, gap filling and bonding."
        : "Professional sealants for fire protection, HVAC ducting, mirror installation and sanitary applications.",
      url: `/brands/${slugify(range)}`,
    },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const [range, products] = await Promise.all([getRange((await params).slug), getProducts()]); if (!range) notFound();
  const matches = products.filter((product) => product.range === range);
  const base = siteUrl;
  return <>
    <BreadcrumbJsonLd items={[{ name: "Home", path: "/" }, { name: "Ranges", path: "/brands" }, { name: range, path: `/brands/${slugify(range)}` }]} />
    <JsonLd data={{ "@context": "https://schema.org", "@type": "CollectionPage", name: `${range} product range`, url: `${base}/brands/${slugify(range)}`, mainEntity: { "@type": "ItemList", itemListElement: matches.map((product, index) => ({ "@type": "ListItem", position: index + 1, name: product.name, url: `${base}/products/${product.slug}` })) } }} />
    <Breadcrumbs backHref="/brands" backLabel="Ranges" items={[{ label: "Home", href: "/" }, { label: "Products", href: "/products" }, { label: "By range", href: "/brands" }, { label: range }]} />
    <header className="page-hero compact-page-hero"><span className="section-index">{matches.length} current products</span><SeoHeading path={`/brands/${slugify(range)}`}>{range} product range.</SeoHeading><CmsIntro path={`/brands/${slugify(range)}`}>{range === "Resibond" ? "Core products for sealing, glazing, weatherproofing, gap filling and bonding." : "Application-specific professional products. Confirm final specifications using the latest approved technical documentation."}</CmsIntro></header>
    <section className="section-shell"><div className="product-grid">{matches.map((product) => <ProductCard key={product.slug} product={product} />)}</div></section>
    <CmsPageSections path={`/brands/${slugify(range)}`} />
  </>;
}

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<CmsMetadata> {
  const { slug } = await props.params;
  return applyCmsSEO(await baseMetadata(props), `/brands/${slug}`);
}
