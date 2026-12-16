import { staticSeo } from "@/lib/seo-defaults";
import type { Metadata as CmsMetadata } from "next";
import { applyCmsSEO } from "@/lib/cms-seo";
import type { Metadata } from "next";
import Link from "next/link";
import { getProducts } from "@/lib/catalog-data";
import { ProductPack } from "@/components/product-pack";
import { SeoHeading } from "@/components/seo-heading";
import { CmsIntro, CmsPageSections } from "@/components/cms-page-content";

const baseMetadata = staticSeo["/compare"];

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ products?: string }> }) {
  const allProducts = await getProducts();
  const selected = (await searchParams).products?.split(",").map((slug) => allProducts.find((product) => product.slug === slug)).filter(Boolean).slice(0, 3) ?? [];
  if (selected.length < 2) return <><header className="page-hero"><span className="section-index">Product comparison</span><SeoHeading path="/compare">Compare the routes that fit your job.</SeoHeading><CmsIntro path="/compare">Select two or three products from the catalogue to compare their current application data.</CmsIntro></header><section className="section-shell empty-state"><Link className="button primary" href="/products">Choose products →</Link></section><CmsPageSections path="/compare" /></>;
  const rows = [
    { label: "Chemistry", values: selected.map((p) => p?.chemistry) },
    { label: "Environment", values: selected.map((p) => p?.environment.join(", ")) },
    { label: "Applications", values: selected.map((p) => p?.applications.join(", ")) },
    { label: "Substrates", values: selected.map((p) => p?.substrates.join(", ")) },
    { label: "Colours", values: selected.map((p) => p?.colours.join(", ")) },
    { label: "Pack sizes", values: selected.map((p) => p?.packSizes.join(", ")) },
  ];
  return <><header className="page-hero"><span className="section-index">Product comparison</span><SeoHeading path="/compare">Compare product routes side by side.</SeoHeading><CmsIntro path="/compare">Use this table for orientation, then verify final selection against the official technical data sheet.</CmsIntro></header><section className="section-shell"><div className={`comparison-table comparison-${selected.length}`}><div className="comparison-label">Product</div>{selected.map((p) => p && <div className="comparison-product" key={p.slug}><ProductPack name={p.name} image={p.image} imageAlt={p.imageAlt} width={150} height={320} /><h2>{p.name}</h2><p>{p.positioning}</p><Link href={`/products/${p.slug}`}>View details →</Link></div>)}{rows.flatMap((row) => [<div className="comparison-label" key={`${row.label}-label`}>{row.label}</div>, ...row.values.map((value, index) => <div key={`${row.label}-${index}`}>{value}</div>)])}</div><div className="comparison-mobile">{selected.map((p, productIndex) => p && <article key={p.slug}><ProductPack name={p.name} image={p.image} imageAlt={p.imageAlt} width={150} height={320}/><h2>{p.name}</h2><p>{p.positioning}</p><dl>{rows.map((row)=><div key={row.label}><dt>{row.label}</dt><dd>{row.values[productIndex]}</dd></div>)}</dl><Link href={`/products/${p.slug}`}>View product details →</Link></article>)}</div></section><CmsPageSections path="/compare" /></>;
}

export async function generateMetadata(): Promise<CmsMetadata> {
  return applyCmsSEO(baseMetadata, "/compare");
}

export const revalidate = 60;
