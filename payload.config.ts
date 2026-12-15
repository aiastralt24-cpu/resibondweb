import { postgresAdapter } from "@payloadcms/db-postgres";
import { sqliteAdapter } from "@payloadcms/db-sqlite";
import { vercelBlobStorage } from "@payloadcms/storage-vercel-blob";
import { buildConfig } from "payload";
import { Media } from "./cms/collections/Media";
import { Products } from "./cms/collections/Products";
import { PageSEO } from "./cms/collections/PageSEO";
import { Solutions } from "./cms/collections/Solutions";
import { Users } from "./cms/collections/Users";
import { TechnicalSEO } from "./cms/globals/TechnicalSEO";
import { Redirects } from "./cms/collections/Redirects";
import { cmsOrigins } from "./lib/cms-origins";
import { MfaCredentials, MfaEvents } from "./cms/collections/MfaStorage";
import { mfaKey } from "./lib/mfa-crypto";

const databaseUrl = process.env.DATABASE_URL;
const secret = process.env.PAYLOAD_SECRET;
const productionPostgresUrl = Boolean(databaseUrl && /^postgres(?:ql)?:\/\//i.test(databaseUrl));

if (process.env.NODE_ENV === "production" && (!productionPostgresUrl || !secret || secret.length < 32 || !process.env.BLOB_READ_WRITE_TOKEN)) {
  throw new Error("Production CMS requires DATABASE_URL, a PAYLOAD_SECRET of at least 32 characters, and BLOB_READ_WRITE_TOKEN.");
}
if (process.env.NODE_ENV === "production") mfaKey();

const useLocalSQLite = process.env.NODE_ENV !== "production" && (!databaseUrl || databaseUrl.startsWith("file:"));
const origins = cmsOrigins(process.env);

export default buildConfig({
  serverURL: origins.serverURL,
  csrf: origins.csrf,
  secret: secret || "local-only-payload-secret-change-before-deploy-2026",
  db: useLocalSQLite
    ? sqliteAdapter({ client: { url: databaseUrl || "file:.data/payload.db" } })
    : postgresAdapter({ pool: { connectionString: databaseUrl } }),
  collections: [Users, Media, Products, Solutions, PageSEO, Redirects, MfaCredentials, MfaEvents],
  globals: [TechnicalSEO],
  plugins: [vercelBlobStorage({
    enabled: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
    collections: { media: true },
    token: process.env.BLOB_READ_WRITE_TOKEN,
    clientUploads: true,
  })],
  routes: { admin: "/cms", api: "/api/cms" },
  admin: {
    user: Users.slug,
    meta: { titleSuffix: "· Resibond CMS" },
    components: {
      views: { seoDashboard: { Component: "/cms/tools/SeoDashboard#SeoDashboard", path: "/seo-dashboard" } },
      afterNavLinks: ["/cms/branding/AccountSecurityLink#AccountSecurityLink"],
      graphics: {
      Logo: "/cms/branding/ResibondBrand#ResibondLogo",
      Icon: "/cms/branding/ResibondBrand#ResibondIcon",
    } },
  },
  typescript: { outputFile: "./payload-types.ts" },
});
