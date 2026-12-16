import { SeoHeading } from "@/components/seo-heading";
import { CmsIntro, CmsPageSections } from "@/components/cms-page-content";
import type { Metadata as CmsMetadata } from "next";
import { applyCmsSEO } from "@/lib/cms-seo";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BreadcrumbJsonLd } from "@/components/breadcrumb-json-ld";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ProductCard } from "@/components/product-card";
import { JsonLd } from "@/components/json-ld";
import { slugify } from "@/lib/catalog";
import { getProducts } from "@/lib/catalog-data";
import { createPageMetadata, siteUrl } from "@/lib/seo";

export const revalidate = 60;
async function getChemistries() { return [...new Set((await getProducts()).map((product) => product.chemistry))]; }
async function getChemistry(slug: string) { return (await getChemistries()).find((item) => slugify(item) === slug); }
export async function generateStaticParams() { return (await getChemistries()).map((chemistry) => ({ slug: slugify(chemistry) })); }
async function baseMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const chemistry = await getChemistry((await params).slug);
  return chemistry ? createPageMetadata({ title: `${chemistry} Sealants & Adhesives`, description: `Compare Resibond ${chemistry.toLowerCase()} sealants and adhesives by application, surface and environment.`, path: `/chemistries/${slugify(chemistry)}` }) : {};
}
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const [chemistry, products] = await Promise.all([getChemistry((await params).slug), getProducts()]); if (!chemistry) notFound();
  const matches = products.filter((product) => product.chemistry === chemistry);
  return <>
    <BreadcrumbJsonLd items={[{ name: "Home", path: "/" }, { name: "Chemistries", path: "/chemistries" }, { name: chemistry, path: `/chemistries/${slugify(chemistry)}` }]} />
    <JsonLd data={{ "@context": "https://schema.org", "@type": "CollectionPage", name: `${chemistry} sealants and adhesives`, description: `Resibond ${chemistry.toLowerCase()} products organised by application and environment.`, url: `${siteUrl}/chemistries/${slugify(chemistry)}`, mainEntity: { "@type": "ItemList", numberOfItems: matches.length, itemListElement: matches.map((product, index) => ({ "@type": "ListItem", position: index + 1, name: product.name, url: `${siteUrl}/products/${product.slug}` })) } }} />
    <Breadcrumbs backHref="/chemistries" backLabel="Chemistries" items={[{ label: "Home", href: "/" }, { label: "Products", href: "/products" }, { label: "By chemistry", href: "/chemistries" }, { label: chemistry }]} />
    <header className="page-hero"><span className="section-index">Chemistry guide</span><SeoHeading path={`/chemistries/${slugify(chemistry)}`}>{chemistry} products from Resibond.</SeoHeading><CmsIntro path={`/chemistries/${slugify(chemistry)}`}>Compare products in this chemistry, then review the application and surface guidance.</CmsIntro></header>
    <section className="section-shell"><div className="product-grid">{matches.map((product) => <ProductCard key={product.slug} product={product} />)}</div></section>
    <CmsPageSections path={`/chemistries/${slugify(chemistry)}`} />
  </>;
}

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<CmsMetadata> {
  const { slug } = await props.params;
  return applyCmsSEO(await baseMetadata(props), `/chemistries/${slug}`);
}
