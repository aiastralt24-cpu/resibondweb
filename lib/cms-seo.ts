import { cmsContentEnabled } from "./cms-runtime";
import type { Metadata } from "next";
import { cache } from "react";
import { defaultSocialImage, siteName } from "@/lib/seo";

type PageSEO = {
  path: string;
  h1Override?: string | null;
  introOverride?: string | null;
  contentSections?: Array<{ heading?: string | null; body?: string | null }>;
  updatedAt?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  socialTitle?: string | null;
  socialDescription?: string | null;
  socialImage?: { url?: string | null; alt?: string | null } | number | null;
  socialImageUrl?: string | null;
  canonicalPath?: string | null;
  includeInSitemap?: boolean | null;
  indexing?: "inherit" | "index" | "noindex" | null;
};

const enabled = cmsContentEnabled();

async function getRecords(path?: string): Promise<PageSEO[]> {
  if (!enabled) return [];
  const [{ getPayload }, { default: config }] = await Promise.all([import("payload"), import("@payload-config")]);
  const payload = await getPayload({ config });
  const result = await payload.find({ collection: "page-seo", ...(path ? { where: { path: { equals: path } } } : {}), limit: path ? 1 : 1000, pagination: false, depth: 1 });
  return result.docs as unknown as PageSEO[];
}

const getPageSEO = cache(async (path: string) => (await getRecords(path))[0]);
export const getSeoHeading = async (path: string) => (await getPageSEO(path))?.h1Override?.trim() || undefined;
export const getPageIntro = async (path: string) => (await getPageSEO(path))?.introOverride?.trim() || undefined;
export const getPageSections = async (path: string) => (await getPageSEO(path))?.contentSections || [];
export const getAllPageSEO = () => getRecords();

export async function applyCmsSEO(base: Metadata, path: string): Promise<Metadata> {
  const seo = await getPageSEO(path);
  if (!seo) return base;
  const image = seo.socialImage && typeof seo.socialImage === "object" && seo.socialImage.url
    ? { url: seo.socialImage.url, alt: seo.socialImage.alt || siteName }
    : seo.socialImageUrl ? { url: seo.socialImageUrl, alt: siteName } : undefined;
  const socialTitle = seo.socialTitle || seo.seoTitle;
  const socialDescription = seo.socialDescription || seo.seoDescription;
  const hasSocial = Boolean(socialTitle || socialDescription || image || seo.canonicalPath);
  const defaultTitle = typeof base.title === "string" ? base.title : base.title && ("absolute" in base.title ? base.title.absolute : base.title.default);
  return {
    ...base,
    ...(seo.seoTitle ? { title: { absolute: seo.seoTitle } } : {}),
    ...(seo.seoDescription ? { description: seo.seoDescription } : {}),
    ...(seo.canonicalPath ? { alternates: { ...base.alternates, canonical: seo.canonicalPath } } : {}),
    ...(seo.indexing === "noindex" || seo.indexing === "index" ? { robots: { index: seo.indexing === "index", follow: true } } : {}),
    ...(hasSocial ? {
      openGraph: {
        type: "website", siteName, locale: "en_IN",
        title: socialTitle || defaultTitle || siteName,
        description: socialDescription || base.description || undefined,
        url: seo.canonicalPath || path,
        images: image ? [image] : base.openGraph?.images || [defaultSocialImage],
      },
      twitter: {
        card: "summary_large_image",
        title: socialTitle || defaultTitle || siteName,
        description: socialDescription || base.description || undefined,
        images: image ? [image.url] : base.twitter?.images || [defaultSocialImage],
      },
    } : {}),
  };
}
