import { cmsMfaAuthorized } from "../../lib/cms-mfa-access";
import type { CollectionConfig } from "payload";

export const Media: CollectionConfig = {
  slug: "media",
  upload: {
    mimeTypes: ["image/*", "application/pdf"],
    staticDir: "public/cms-media",
  },
  admin: { useAsTitle: "filename", defaultColumns: ["filename", "mimeType", "filesize"] },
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
