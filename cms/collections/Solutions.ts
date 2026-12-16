import { cmsMfaAuthorized } from "../../lib/cms-mfa-access";
import type { CollectionConfig, PayloadRequest } from "payload";
import { redirectOnSlugChange } from "../redirect-on-slug-change";
import { logCollectionChange, logCollectionDelete } from "../audit-log";

const canEdit = ({ req }: { req: PayloadRequest }) => cmsMfaAuthorized(req);
const stringList = (name: string, label: string) => ({ name, label, type: "array" as const, fields: [{ name: "value", type: "text" as const, required: true }] });

export const Solutions: CollectionConfig = {
  slug: "solutions",
  versions: { drafts: { autosave: true, schedulePublish: true } },
  admin: { useAsTitle: "name", defaultColumns: ["name", "slug", "_status", "updatedAt"], group: "Website content" },
  access: {
    read: async ({ req }) => await cmsMfaAuthorized(req) ? true : { _status: { equals: "published" } },
    create: canEdit,
    update: canEdit,
    delete: canEdit,
  },
  hooks: {
    afterChange: [redirectOnSlugChange("/solutions"), logCollectionChange],
    afterDelete: [logCollectionDelete],
    beforeValidate: [({ data }) => {
      if (!data) return data;
      const name = typeof data.name === "string" ? data.name : "";
      const slug = typeof data.slug === "string" ? data.slug : "";
      return slug || !name ? data : { ...data, slug: name.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") };
    }],
  },
  fields: [
    { type: "tabs", tabs: [
      { label: "Guide content", fields: [
        { name: "name", type: "text", required: true },
        { name: "shortName", type: "text", required: true },
        { name: "slug", type: "text", required: true, unique: true, index: true },
        { name: "title", type: "text", required: true },
        { name: "description", type: "textarea", required: true },
        { name: "intro", type: "textarea", required: true },
        { name: "body", type: "textarea", required: true },
      ] },
      { label: "Related content", fields: [
        stringList("productSlugs", "Recommended product slugs"),
        stringList("applicationLabels", "Related applications"),
        { name: "considerations", type: "array", fields: [{ name: "title", type: "text", required: true }, { name: "text", type: "textarea", required: true }] },
      ] },
      { label: "FAQs", fields: [
        { name: "faqs", type: "array", fields: [{ name: "q", type: "text", required: true }, { name: "a", type: "textarea", required: true }] },
      ] },
    ] },
  ],
};
