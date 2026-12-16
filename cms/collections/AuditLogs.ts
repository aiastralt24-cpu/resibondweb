import type { CollectionConfig } from "payload";
import { cmsMfaAuthorized } from "../../lib/cms-mfa-access";

export const AuditLogs: CollectionConfig = {
  slug: "audit-logs",
  labels: { singular: "Change log", plural: "Change log" },
  defaultSort: "-createdAt",
  admin: {
    group: "Administration",
    useAsTitle: "documentLabel",
    defaultColumns: ["createdAt", "actorEmail", "action", "entity", "documentLabel"],
    description: "A read-only record of content and SEO changes made in the CMS.",
  },
  access: {
    read: ({ req }) => cmsMfaAuthorized(req),
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    { name: "actorEmail", type: "text", required: true, admin: { readOnly: true } },
    { name: "actorRole", type: "text", required: true, admin: { readOnly: true } },
    { name: "action", type: "select", required: true, options: ["create", "update", "delete"], admin: { readOnly: true } },
    { name: "entity", type: "text", required: true, admin: { readOnly: true } },
    { name: "documentId", type: "text", required: true, admin: { readOnly: true } },
    { name: "documentLabel", type: "text", required: true, admin: { readOnly: true } },
    { name: "changes", type: "array", admin: { readOnly: true }, fields: [
      { name: "field", type: "text", required: true },
      { name: "before", type: "textarea" },
      { name: "after", type: "textarea" },
    ] },
  ],
};
