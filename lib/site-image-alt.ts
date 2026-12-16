import { cache } from "react";
import { cmsContentEnabled } from "./cms-runtime";

type AltOverride = { altText?: string | null; decorative?: boolean | null };

export function normalizeStaticImagePath(src: string) {
  try { return decodeURIComponent(src); } catch { return src; }
}

const lookup = cache(async (src: string): Promise<AltOverride | undefined> => {
  if (!cmsContentEnabled() || !src.startsWith("/assets/")) return undefined;
  try {
    const [{ getPayload }, { default: config }] = await Promise.all([import("payload"), import("@payload-config")]);
    const payload = await getPayload({ config });
    const result = await payload.find({ collection: "site-image-alts", where: { imagePath: { equals: normalizeStaticImagePath(src) } }, limit: 1, depth: 0 });
    return result.docs[0] as AltOverride | undefined;
  } catch {
    return undefined;
  }
});

export async function getSiteImageAlt(src: string, fallback: string) {
  const override = await lookup(src);
  return override ? (override.decorative ? "" : override.altText || "") : fallback;
}
