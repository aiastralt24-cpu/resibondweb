import type { Metadata } from "next";

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.resibond.com").replace(/\/$/, "");
export const siteName = "Resibond";
export const defaultSocialImage = "/assets/products/resibond-range-without-nozzles-updated.png";
export const contentUpdatedAt = new Date("2026-09-21T00:00:00+05:30");

export function createPageMetadata({
  title,
  description,
  path,
  image = defaultSocialImage,
  noIndex = false,
}: {
  title: string;
  description: string;
  path: string;
  image?: string;
  noIndex?: boolean;
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: noIndex ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      type: "website",
      siteName,
      title: `${title} | ${siteName}`,
      description,
      url: path,
      images: [{ url: image, alt: `${title} — Resibond` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${siteName}`,
      description,
      images: [image],
    },
  };
}
