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
async function getLabels() { return [...new Set((await getProducts()).flatMap((product) => product.applications))].sort(); }
async function getLabel(slug: string) { return (await getLabels()).find((label) => slugify(label) === slug); }
export async function generateStaticParams() { return (await getLabels()).map((label) => ({ slug: slugify(label) })); }
async function baseMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const label = await getLabel((await params).slug);
  return label ? createPageMetadata({ title: `${label} Sealants & Adhesives`, description: `Compare Resibond sealants and adhesives recommended for ${label.toLowerCase()}, including suitable chemistries, surfaces and environments.`, path: `/applications/${slugify(label)}` }) : {};
}
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const [label, products] = await Promise.all([getLabel((await params).slug), getProducts()]); if (!label) notFound();
  const matches = products.filter((product) => product.applications.includes(label));
  const base = siteUrl;
  const chemistryRoutes = [...new Set(matches.map((product) => product.chemistry))];
  const environments = [...new Set(matches.flatMap((product) => product.environment))];
  const relatedSubstrates = [...new Set(matches.flatMap((product) => product.substrates))];
  return <>
    <BreadcrumbJsonLd items={[{ name: "Home", path: "/" }, { name: "Applications", path: "/applications" }, { name: label, path: `/applications/${slugify(label)}` }]} />
    <JsonLd data={{ "@context": "https://schema.org", "@type": "CollectionPage", name: `Sealants and adhesives for ${label}`, description: `Resibond products recommended for ${label.toLowerCase()}.`, url: `${base}/applications/${slugify(label)}`, mainEntity: { "@type": "ItemList", numberOfItems: matches.length, itemListElement: matches.map((product, index) => ({ "@type": "ListItem", position: index + 1, url: `${base}/products/${product.slug}`, name: product.name })) } }} />
    <Breadcrumbs backHref="/applications" backLabel="Applications" items={[{ label: "Home", href: "/" }, { label: "Products", href: "/products" }, { label: "By application", href: "/applications" }, { label }]} />
    <header className="page-hero"><span className="section-index">Application guide</span><SeoHeading path={`/applications/${slugify(label)}`}>Products for {label.toLowerCase()}.</SeoHeading><CmsIntro path={`/applications/${slugify(label)}`}>Compare {matches.length} Resibond product{matches.length === 1 ? "" : "s"} recommended for this job, then confirm the surfaces and exposure conditions.</CmsIntro></header>
    <section className="section-shell"><div className="product-grid">{matches.map((product) => <ProductCard key={product.slug} product={product} reason={`${product.chemistry} product for ${label.toLowerCase()} in ${product.environment.join(" and ").toLowerCase()} conditions.`} />)}</div></section>
    <section className="product-section tinted"><div className="section-heading"><span className="section-index">Application requirements</span><h2>What to confirm for {label.toLowerCase()}.</h2></div><div className="data-columns"><div><h3>Chemistries</h3>{chemistryRoutes.map((item) => <Link key={item} href={`/chemistries/${slugify(item)}`}>{item} →</Link>)}</div><div><h3>Environments</h3>{environments.map((item) => <span key={item}>{item}</span>)}</div><div><h3>Surfaces</h3>{relatedSubstrates.slice(0, 8).map((item) => <Link key={item} href={`/substrates/${slugify(item)}`}>{item} →</Link>)}</div></div><p className="technical-source-note">Final suitability depends on the actual surfaces, coatings, movement and exposure. Review the selected product’s technical data before use.</p></section>
    <section className="application-help"><div><h2>Need help confirming the product?</h2><p>Share the surfaces and project conditions with the Resibond team.</p></div><Link className="button gold" href={`/contact?source=application-${slugify(label)}`}>Discuss this application →</Link></section>
    <CmsPageSections path={`/applications/${slugify(label)}`} />
  </>;
}

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<CmsMetadata> {
  const { slug } = await props.params;
  return applyCmsSEO(await baseMetadata(props), `/applications/${slug}`);
}
