import type { CollectionConfig } from "payload";
import { cmsMfaAuthorized } from "../../lib/cms-mfa-access";

export const SiteImageAlts: CollectionConfig = {
  slug: "site-image-alts",
  labels: { singular: "Site image alt text", plural: "Site image alt text" },
  admin: {
    group: "Website content",
    useAsTitle: "imagePath",
    defaultColumns: ["imagePath", "altText", "decorative", "updatedAt"],
    description: "Edit alt text for static website images. The asset stays in the website; this record changes its rendered text alternative.",
  },
  access: {
    read: () => true,
    create: ({ req }) => cmsMfaAuthorized(req),
    update: ({ req }) => cmsMfaAuthorized(req),
    delete: ({ req }) => cmsMfaAuthorized(req),
  },
  fields: [
    { name: "imagePath", type: "text", required: true, unique: true, index: true, validate: (value: unknown) => typeof value === "string" && /^\/assets\/[a-zA-Z0-9_./% -]+$/.test(value) && !value.includes("..") || "Use a local path under /assets/." },
    { name: "altText", type: "text", admin: { description: "Describe the image when it conveys information. Leave blank only when the image is decorative." } },
    { name: "decorative", type: "checkbox", defaultValue: false, required: true, admin: { description: "Use an empty alt attribute for purely decorative images." } },
  ],
};
