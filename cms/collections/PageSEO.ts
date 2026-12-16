import { cmsMfaAuthorized } from "../../lib/cms-mfa-access";
import type { CollectionConfig, PayloadRequest } from "payload";
import { syncWebsiteSEO } from "../sync-website-seo";
import { logCollectionChange, logCollectionDelete } from "../audit-log";

const canEdit = ({ req }: { req: PayloadRequest }) => cmsMfaAuthorized(req);
const validPath = (value: unknown) => typeof value === "string" && /^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*)?$/.test(value) && !/^\/(?:admin|cms|api)(?:\/|$)/.test(value);

export const PageSEO: CollectionConfig = {
  slug: "page-seo",
  labels: { singular: "Page SEO", plural: "Page SEO" },
  admin: {
    useAsTitle: "path",
    defaultColumns: ["path", "pageType", "seoTitle", "indexing"],
    group: "SEO",
    description: "Website pages appear here automatically. Open a page to edit its search and social metadata.",
    baseFilter: () => ({ inWebsite: { equals: true } }),
  },
  defaultSort: "path",
  access: { read: canEdit, create: () => false, update: canEdit, delete: () => false },
  hooks: {
    afterChange: [logCollectionChange],
    afterDelete: [logCollectionDelete],
    beforeOperation: [async ({ operation, req }) => {
      if (operation === "read" && !req.context.skipWebsiteSEOSync && await cmsMfaAuthorized(req)) await syncWebsiteSEO(req.payload);
    }],
  },
  fields: [
    { name: "path", type: "text", required: true, unique: true, index: true, admin: { readOnly: true, description: "Website path. This follows the page in the website." }, validate: (value: unknown) => validPath(value) || "Enter a website path without a query, fragment, or trailing slash." },
    { name: "pageType", type: "select", admin: { readOnly: true }, options: ["Page", "Product", "Solution", "Application", "Surface", "Chemistry", "Environment", "Range"] },
    { type: "tabs", tabs: [
      { label: "Search", fields: [
        { name: "seoTitle", type: "text", admin: { description: "Full search result title, including the brand if desired." } },
        { name: "seoDescription", type: "textarea", admin: { description: "Search result description. Aim for roughly 150–160 characters." } },
        { name: "h1Override", type: "text", admin: { description: "Page & media audit shows the current rendered H1. Enter a replacement here; this now applies across supported website pages." } },
        { name: "focusKeyword", type: "text", admin: { description: "Editorial keyword for this page. This is not emitted as a meta keywords tag." } },
        { name: "secondaryKeywords", type: "textarea", admin: { description: "Optional related terms for editorial planning." } },
        { name: "searchPreview", type: "ui", admin: { components: { Field: "/cms/tools/SeoPreview#SeoPreview" } } },
      ] },
      { label: "Social sharing", fields: [
        { name: "socialTitle", type: "text" },
        { name: "socialDescription", type: "textarea" },
        { name: "socialImage", type: "upload", relationTo: "media", admin: { description: "Image used when sharing this page on social platforms." } },
        { name: "socialImageUrl", type: "text", admin: { description: "Existing image path or HTTPS URL. An uploaded image takes priority." }, validate: (value: unknown) => !value || (typeof value === "string" && (/^\/(?!\/)/.test(value) || /^https:\/\//i.test(value))) || "Use a site path or HTTPS URL." },
      ] },
      { label: "Page content", fields: [
        { name: "introOverride", type: "textarea", admin: { description: "Optional replacement for this page's lead paragraph. Leave blank to keep the website copy." } },
        { name: "contentSections", type: "array", fields: [
          { name: "heading", type: "text", required: true },
          { name: "body", type: "textarea", required: true },
        ], admin: { description: "Add extra content sections below the page's existing content." } },
      ] },
      { label: "Indexing & sitemap", fields: [
        { name: "canonicalPath", type: "text", admin: { description: "Optional preferred path on this website. Leave blank to use the page URL." }, validate: (value: unknown) => !value || validPath(value) || "Enter a valid website path." },
        { name: "includeInSitemap", type: "checkbox", defaultValue: true, admin: { description: "Include this page in the XML sitemap when it is indexable and canonical." } },
        { name: "indexing", type: "select", defaultValue: "inherit", required: true, options: [
          { label: "Use page default", value: "inherit" },
          { label: "Allow indexing", value: "index" },
          { label: "Hide from search engines", value: "noindex" },
        ] },
      ] },
    ] },
    { name: "inWebsite", type: "checkbox", defaultValue: true, admin: { hidden: true } },
    { name: "managed", type: "checkbox", defaultValue: false, admin: { hidden: true } },
  ],
};
