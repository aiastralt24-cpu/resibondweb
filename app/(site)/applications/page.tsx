import { getSeoHeading, getPageIntro } from "@/lib/cms-seo";
import { CmsPageSections } from "@/components/cms-page-content";
import { staticSeo } from "@/lib/seo-defaults";
import type { Metadata as CmsMetadata } from "next";
import { applyCmsSEO } from "@/lib/cms-seo";
import type { Metadata } from "next";
import { applicationAliases, slugify } from "@/lib/catalog";
import { getProducts } from "@/lib/catalog-data";
import { ApplicationDirectory, type ApplicationEntry } from "./application-directory";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { createPageMetadata } from "@/lib/seo";

const baseMetadata = staticSeo["/applications"];

const categoryRules: Array<[ApplicationEntry["category"], RegExp]> = [
  ["Bathrooms & Kitchens", /bath|sanitary|shower|toilet|washbasin|sink|kitchen|gypsum|electrical board/i],
  ["Glazing & Mirrors", /glass|glazing|mirror|window|curtain wall|tinted/i],
  ["Automotive & Industrial", /automotive|vehicle|engine|gasket|bus|industrial|metal fabrication/i],
  ["HVAC & Fire", /hvac|duct|fire/i],
  ["Building & Facades", /acp|facade|weather|building|roof|plinth|exterior/i],
  ["Mounting & Construction", /bond|mount|fix|joinery|grass|crack|gap|sealing/i],
];

function categoryFor(name: string): ApplicationEntry["category"] {
  return categoryRules.find(([, pattern]) => pattern.test(name))?.[0] ?? "Mounting & Construction";
}

export const revalidate = 60;
export default async function Page() {
  const products = await getProducts();
  const applications = [...new Set(products.flatMap((product) => product.applications))].sort();
  const entries: ApplicationEntry[] = await Promise.all(applications.map(async (name) => {
    const matches = products.filter((product) => product.applications.includes(name));
    return {
      name,
      slug: slugify(name),
      aliases: applicationAliases[name] || [],
      category: categoryFor(name),
      products: matches.map(({ name: productName, slug, image, imageAlt }) => ({ name: productName, slug, image, imageAlt })),
    };
  }));

  const [heading, description] = await Promise.all([getSeoHeading("/applications"), getPageIntro("/applications")]);
  return <><Breadcrumbs backHref="/products" backLabel="Products" items={[{ label: "Home", href: "/" }, { label: "Products", href: "/products" }, { label: "By application" }]} /><ApplicationDirectory heading={heading} description={description} entries={entries} /><CmsPageSections path="/applications" /></>;
}

export async function generateMetadata(): Promise<CmsMetadata> {
  return applyCmsSEO(baseMetadata, "/applications");
}
