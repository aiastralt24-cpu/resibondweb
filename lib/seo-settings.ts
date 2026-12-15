import { defaultAIIntro, defaultRobotRules } from "@/lib/seo-settings-defaults";

export type SEOSettings = {
  sitemapExcludedPaths: string; robotRules: Array<{ agent: string; allow?: string | null; disallow?: string | null }>;
  aiIntro: string; aiIncludeProducts: boolean; aiIncludeSolutions: boolean; aiExcludedPaths: string;
};
const defaults: SEOSettings = { sitemapExcludedPaths: "", robotRules: defaultRobotRules, aiIntro: defaultAIIntro, aiIncludeProducts: true, aiIncludeSolutions: true, aiExcludedPaths: "" };
export const pathLines = (value?: string | null) => (value || "").split(/\r?\n/).map(line => line.trim()).filter(Boolean);

export async function getSEOSettings(): Promise<SEOSettings> {
  if (process.env.PAYLOAD_CMS_ENABLED !== "true" && !(process.env.DATABASE_URL && process.env.PAYLOAD_SECRET)) return defaults;
  const [{ getPayload }, { default: config }] = await Promise.all([import("payload"), import("@payload-config")]);
  const payload = await getPayload({ config });
  const settings = await payload.findGlobal({ slug: "technical-seo", overrideAccess: true });
  return { ...defaults, ...Object.fromEntries(Object.entries(settings).filter(([, value]) => value !== null && value !== undefined)) } as SEOSettings;
}
