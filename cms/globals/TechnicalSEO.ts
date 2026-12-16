import { cmsMfaAuthorized } from "../../lib/cms-mfa-access";
import type { GlobalConfig } from "payload";
import { defaultAIIntro, defaultRobotRules, normalizeRobotRules } from "@/lib/seo-settings-defaults";
import { logGlobalChange } from "../audit-log";

const validPath = (value: unknown) => typeof value === "string" && /^\/(?!\/)[a-zA-Z0-9/_\-.]*$/.test(value) && !value.includes("..") && !value.includes("//");
const paths = (value: unknown) => !value || (typeof value === "string" && value.split(/\r?\n/).filter(Boolean).every(validPath)) || "Enter one valid website path per line.";

export const TechnicalSEO: GlobalConfig = {
  slug: "technical-seo",
  label: "Technical SEO",
  admin: { group: "SEO", description: "Manage the generated sitemap, crawler rules and AI discovery file." },
  access: { read: ({ req }) => cmsMfaAuthorized(req), update: ({ req }) => cmsMfaAuthorized(req) },
  hooks: {
    afterChange: [logGlobalChange],
    afterRead: [({ doc }) => ({ ...doc, robotRules: normalizeRobotRules(doc.robotRules) })],
    beforeChange: [({ data }) => data?.robotRules ? { ...data, robotRules: normalizeRobotRules(data.robotRules) } : data],
  },
  fields: [{ type: "tabs", tabs: [
    { label: "Sitemap", fields: [
      { name: "sitemapExcludedPaths", type: "textarea", validate: paths, admin: { description: "One path per line. Published pages are included automatically unless excluded or marked noindex. Preview at /sitemap.xml." } },
    ] },
    { label: "Robots.txt", fields: [
      { name: "robotRules", type: "array", defaultValue: defaultRobotRules, minRows: 1, fields: [
        { name: "agent", type: "text", required: true, validate: (v: unknown) => typeof v === "string" && /^(\*|[a-zA-Z0-9_-]+)$/.test(v) || "Enter a crawler name or * ." },
        { name: "allow", type: "textarea", validate: paths, admin: { description: "One allowed path per line." } },
        { name: "disallow", type: "textarea", validate: paths, admin: { description: "One blocked path per line. Admin, CMS, MFA and API paths are always excluded." } },
      ] },
    ] },
    { label: "AI discovery", fields: [
      { name: "aiIntro", type: "textarea", defaultValue: defaultAIIntro, admin: { description: "Company summary for /llms.txt." } },
      { name: "aiIncludeProducts", type: "checkbox", defaultValue: true },
      { name: "aiIncludeSolutions", type: "checkbox", defaultValue: true },
      { name: "aiExcludedPaths", type: "textarea", validate: paths, admin: { description: "Exclude specific paths from /llms.txt, one per line." } },
    ] },
  ] }],
};
