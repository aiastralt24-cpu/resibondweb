import { cmsMfaAuthorized } from "../../lib/cms-mfa-access";
import type { CollectionConfig } from "payload";
import { logCollectionChange, logCollectionDelete } from "../audit-log";

const isAdmin = async ({ req }: any): Promise<boolean> => (req.user as { role?: string } | null)?.role === "admin" && await cmsMfaAuthorized(req);

export const Users: CollectionConfig = {
  slug: "users",
  auth: {
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000,
    tokenExpiration: 60 * 60 * 8,
    cookies: { secure: process.env.NODE_ENV === "production", sameSite: "Strict" },
  },
  admin: { useAsTitle: "email", defaultColumns: ["email", "role", "updatedAt"] },
  access: {
    admin: ({ req }) => cmsMfaAuthorized(req),
    create: isAdmin,
    read: isAdmin,
    update: isAdmin,
    delete: isAdmin,
    unlock: isAdmin,
  },
  hooks: {
    afterChange: [logCollectionChange],
    afterDelete: [logCollectionDelete],
    beforeValidate: [async ({ data, req }) => {
      if (!data) return data;
      if (!req.user) {
        const existingUsers = await req.payload.find({ collection: "users", limit: 1, depth: 0, overrideAccess: true });
        if (existingUsers.docs.length === 0) return { ...data, role: "admin" };
      }
      return data.role ? data : { ...data, role: "editor" };
    }],
  },
  fields: [
    {
      name: "role",
      type: "select",
      required: true,
      defaultValue: "editor",
      options: [
        { label: "Administrator", value: "admin" },
        { label: "Editor", value: "editor" },
      ],
      access: { update: isAdmin },
    },
  ],
};
