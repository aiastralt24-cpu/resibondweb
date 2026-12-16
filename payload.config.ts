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
import { AuditLogs } from "./cms/collections/AuditLogs";
import { SiteImageAlts } from "./cms/collections/SiteImageAlts";
import { cmsOrigins } from "./lib/cms-origins";
import { MfaCredentials, MfaEvents } from "./cms/collections/MfaStorage";
import { randomBytes } from "node:crypto";
import { cmsRuntimeAvailable } from "./lib/cms-runtime";

const databaseUrl = process.env.DATABASE_URL;
const secret = process.env.PAYLOAD_SECRET;
const cmsAvailable = cmsRuntimeAvailable();
const useLocalSQLite = process.env.NODE_ENV !== "production" && (!databaseUrl || databaseUrl.startsWith("file:"));
const origins = cmsAvailable ? cmsOrigins(process.env) : { serverURL: undefined, csrf: [] };

export default buildConfig({
  serverURL: origins.serverURL,
  csrf: origins.csrf,
  secret: cmsAvailable ? (secret || "local-only-payload-secret-change-before-deploy-2026") : randomBytes(32).toString("hex"),
  onInit: () => {
    if (!cmsAvailable) throw new Error("CMS is not configured. Set the production CMS environment variables.");
  },
  db: useLocalSQLite
    ? sqliteAdapter({ client: { url: databaseUrl || "file:.data/payload.db" } })
    : postgresAdapter({ pool: { connectionString: cmsAvailable ? databaseUrl : "postgres://disabled:disabled@127.0.0.1:1/disabled" } }),
  collections: [Users, Media, Products, Solutions, PageSEO, Redirects, AuditLogs, SiteImageAlts, MfaCredentials, MfaEvents],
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
      views: {
        dashboard: { Component: "/cms/tools/CmsHome#CmsHome" },
        seoDashboard: { Component: "/cms/tools/SeoDashboard#SeoDashboard", path: "/seo-dashboard" },
        siteAudit: { Component: "/cms/tools/SiteAudit#SiteAudit", path: "/site-audit" },
      },
      beforeNavLinks: ["/cms/branding/CmsWorkspaceNav#WorkspaceHomeLink"],
      afterNavLinks: ["/cms/branding/CmsWorkspaceNav#AccountSecurityLink"],
      graphics: {
      Logo: "/cms/branding/ResibondBrand#ResibondLogo",
      Icon: "/cms/branding/ResibondBrand#ResibondIcon",
    } },
  },
  typescript: { outputFile: "./payload-types.ts" },
});
