import { cmsMfaAuthorized } from "../../lib/cms-mfa-access";
import type { CollectionConfig } from "payload";
import { logCollectionChange, logCollectionDelete } from "../audit-log";

export const Media: CollectionConfig = {
  slug: "media",
  upload: {
    mimeTypes: ["image/*", "application/pdf"],
    staticDir: "public/cms-media",
  },
  admin: { useAsTitle: "filename", defaultColumns: ["filename", "mimeType", "filesize"] },
  hooks: { afterChange: [logCollectionChange], afterDelete: [logCollectionDelete] },
  access: {
    read: () => true,
    create: ({ req }) => cmsMfaAuthorized(req),
    update: ({ req }) => cmsMfaAuthorized(req),
    delete: ({ req }) => cmsMfaAuthorized(req),
  },
  fields: [
    { name: "alt", type: "text", required: true },
    { name: "imageTitle", type: "text" },
    { name: "caption", type: "textarea" },
  ],
};
