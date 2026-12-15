import type { CollectionConfig } from "payload";

const deny = () => false;
const privateAccess = { read: deny, create: deny, update: deny, delete: deny };

export const MfaCredentials: CollectionConfig = {
  slug: "mfa-credentials",
  admin: { hidden: true },
  access: privateAccess,
  fields: [
    { name: "identity", type: "text", required: true, unique: true, index: true },
    { name: "generation", type: "text", required: true, unique: true },
    { name: "encryptedSecret", type: "text", required: true },
    { name: "active", type: "checkbox", defaultValue: false, required: true },
    { name: "recoveryHashes", type: "json" },
  ],
};

export const MfaEvents: CollectionConfig = {
  slug: "mfa-events",
  admin: { hidden: true },
  access: privateAccess,
  fields: [
    { name: "key", type: "text", required: true, unique: true, index: true },
    { name: "kind", type: "text", required: true },
    { name: "expiresAt", type: "date", required: true, index: true },
  ],
};
