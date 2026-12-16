import { cmsMfaAuthorized } from "../../lib/cms-mfa-access";
import type { CollectionConfig } from "payload";
import { validRedirectPath } from "@/lib/redirect-path";
import { logCollectionChange, logCollectionDelete } from "../audit-log";

export const Redirects: CollectionConfig = {
  slug: "redirects",
  labels: { singular: "Redirect", plural: "Redirects" },
  admin: { group: "SEO", useAsTitle: "source", defaultColumns: ["source", "destination", "status", "enabled"] },
  access: { read: ({ req }) => cmsMfaAuthorized(req), create: ({ req }) => cmsMfaAuthorized(req), update: ({ req }) => cmsMfaAuthorized(req), delete: ({ req }) => cmsMfaAuthorized(req) },
  hooks: {
    afterChange: [logCollectionChange],
    afterDelete: [logCollectionDelete],
    beforeChange: [async ({ data, originalDoc, req }) => {
    const entry = { ...originalDoc, ...data };
    if (!validRedirectPath(entry.source, true) || !validRedirectPath(entry.destination) || entry.source === entry.destination) throw new Error("Enter distinct local source and destination paths.");
    if (entry.enabled !== false) {
      const existing = await req.payload.find({ collection: "redirects", limit: 5000, pagination: false, overrideAccess: true, req });
      const conflict = existing.docs.find(doc => doc.id !== originalDoc?.id && doc.enabled && (doc.source === entry.destination || doc.destination === entry.source));
      if (conflict) throw new Error("This redirect would create a chain or loop. Point directly to the final page.");
    }
    return data;
    }],
  },
  fields: [
    { name: "source", type: "text", required: true, unique: true, index: true, validate: (v: unknown) => validRedirectPath(v, true) || "Enter a local path such as /old-page." },
    { name: "destination", type: "text", required: true, validate: (v: unknown) => validRedirectPath(v) || "Enter a local destination path." },
    { name: "status", type: "select", required: true, defaultValue: "301", options: ["301", "302"] },
    { name: "enabled", type: "checkbox", defaultValue: true },
  ],
};
