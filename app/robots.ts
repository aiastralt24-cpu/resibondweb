import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";
import { getSEOSettings, pathLines } from "@/lib/seo-settings";
import { normalizeRobotRules } from "@/lib/seo-settings-defaults";

export const revalidate = 60;
export default async function robots(): Promise<MetadataRoute.Robots> {
  const settings = await getSEOSettings();
  return {
    rules: normalizeRobotRules(settings.robotRules).map(rule => ({
      userAgent: rule.agent,
      allow: pathLines(rule.allow),
      disallow: pathLines(rule.disallow),
    })),
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
