import { cmsMfaAuthorized } from "../../lib/cms-mfa-access";
import type { CollectionConfig, PayloadRequest } from "payload";
import { redirectOnSlugChange } from "../redirect-on-slug-change";
import { logCollectionChange, logCollectionDelete } from "../audit-log";

const canEdit = ({ req }: { req: PayloadRequest }) => cmsMfaAuthorized(req);

const stringList = (name: string, label: string, required = false) => ({
  name,
  label,
  type: "array" as const,
  required,
  fields: [{ name: "value", type: "text" as const, required: true }],
});

export const Products: CollectionConfig = {
  slug: "products",
  versions: { drafts: { autosave: true, schedulePublish: true } },
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "range", "chemistry", "_status", "updatedAt"],
    group: "Website content",
    description: "Manage the Resibond catalogue. Draft edits stay private until published.",
  },
  access: {
    read: async ({ req }) => await cmsMfaAuthorized(req) ? true : { _status: { equals: "published" } },
    create: canEdit,
    update: canEdit,
    delete: canEdit,
  },
  hooks: {
    afterChange: [redirectOnSlugChange("/products"), logCollectionChange],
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
      { label: "Product details", fields: [
        { name: "name", type: "text", required: true },
        { name: "slug", type: "text", required: true, unique: true, index: true },
        { name: "range", type: "select", required: true, options: ["Resibond", "Resibond NXT"] },
        { name: "chemistry", type: "select", required: true, options: ["Acrylic", "Acetoxy", "Neutral", "Hybrid", "SBS"] },
        { name: "positioning", type: "text", required: true },
        { name: "description", type: "textarea", required: true },
      ] },
      { label: "Images & documents", fields: [
        { name: "imageFile", type: "upload", relationTo: "media", label: "Uploaded product image" },
        { name: "imageURL", type: "text", label: "Existing site image path or external image URL" },
        { name: "tdsFile", type: "upload", relationTo: "media", label: "Technical data sheet PDF" },
        { name: "tdsUrl", type: "text", label: "Existing TDS path or external URL" },
        { name: "sourceUrl", type: "text" },
      ] },
      { label: "Applications & specifications", fields: [
        stringList("environment", "Environments", true),
        stringList("applications", "Applications", true),
        stringList("substrates", "Substrates", true),
        stringList("benefits", "Benefits"),
        stringList("packSizes", "Pack sizes"),
        stringList("colours", "Colours"),
        stringList("preparation", "Surface preparation"),
        stringList("applicationSteps", "Application steps"),
        stringList("limitations", "Limitations"),
        stringList("related", "Related product slugs"),
        { name: "shelfLife", type: "text" },
        { name: "storage", type: "text" },
      ] },
    ] },
  ],
};
