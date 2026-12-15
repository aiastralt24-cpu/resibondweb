# Payload CMS setup

In production, the public website can build without CMS credentials using the bundled catalogue and SEO defaults. CMS and MFA access remain unavailable until the PostgreSQL URL, Payload secret, Blob token, MFA encryption key and HTTPS site origin are configured. Set these in the deployment environment and redeploy to enable CMS-backed content. Check the deployed catalogue before directing traffic to a build without CMS configuration.

Payload manages products, solution guides, public product media, and page SEO settings. The CMS admin is at `/cms`; the existing lead-management portal remains at `/admin`, and enquiries remain in Supabase.

## Requirements

- Node.js 24.22.3 or newer (`.nvmrc` records the minimum supported version).
- A PostgreSQL database for Payload, separate from the website's Supabase lead tables.
- For production, a Vercel Blob store for uploaded product images and TDS PDFs.
- Server-only `DATABASE_URL`, `PAYLOAD_SECRET` (at least 32 random characters), and `BLOB_READ_WRITE_TOKEN` environment variables.
- Set `PAYLOAD_SERVER_URL` to the exact HTTPS origin serving the CMS. Production can also use `NEXT_PUBLIC_SITE_URL` when it is the same origin. Cookie authentication only accepts configured origins.

Payload itself is open source. The database and file storage are billed by their providers. Do not expose these values with a `NEXT_PUBLIC_` prefix.

MFA is mandatory for CMS and portal users. Configure `MFA_ENCRYPTION_KEY` and follow [Authenticator MFA](mfa.md) before deployment.

## Local development

1. Add a local CMS secret to `.env.local` as `PAYLOAD_SECRET` and set `PAYLOAD_CMS_ENABLED=true`. You can leave `DATABASE_URL` unset; development defaults to an ignored SQLite file at `.data/payload.db`. If you prefer Postgres locally, set `DATABASE_URL` to its connection string.
   Local CMS cookie authentication defaults to `http://localhost:3000` and `http://127.0.0.1:3000`. For another port, set `PAYLOAD_SERVER_URL` to the exact local origin.
2. Run `npm install`, then `npm run dev`. Payload's local adapter syncs schema changes in development.
4. Visit `/cms/create-first-user` and create the first administrator. Once an account exists, the first-user setup route is no longer available.
5. Run `npm run cms:import-content` to import the current product catalogue and solution guides. The import skips existing slugs so it can be safely re-run without overwriting editorial changes.
6. Visit `/cms` to create or edit products and solution guides. Save drafts for review, then publish. Published product updates appear on the site within about one minute; new products also appear in catalogue filters and application, substrate, chemistry, range, and environment directories.

Local uploaded media is written under `public/cms-media/`, which is git-ignored. Production uploads use Vercel Blob.

## Production setup

1. Create the production Postgres database and Vercel Blob store; enable automated database backups.
2. Add `DATABASE_URL`, `PAYLOAD_SECRET`, the Blob token, and the CMS origin to the Vercel project for the production environment. Set the Node.js version to 24.x; Payload 3.96 requires at least 24.22.3.
3. Before the first production release, create and review a Postgres migration with `npm run cms:migration:create`, then commit it. Apply migrations with `npm run cms:migrate` before building/deploying.
4. Restrict access during initial setup, create the first administrator at `/cms/create-first-user`, and run the content import once against the production database. Open public access after the administrator exists.
5. Confirm `/cms` login, public published content, private drafts, media uploads, and the existing `/admin` and enquiry flows.

Do not run `payload migrate:fresh` or `payload migrate:reset` against production; those commands delete data.

## Content model

- **Products:** description, slug, range, chemistry, applications, substrates, environment, benefits, pack sizes, colours, preparation, application steps, limitations, related products, image, and TDS.
- **Solutions:** guide copy, related products, applications, selection considerations, and FAQs.
- **Media:** uploaded images and PDFs.
- **Page SEO:** open the collection to see website pages, products, solutions and category pages. Entries are populated automatically with their current metadata. Filter by page type or search by path, then edit the search title, description, social settings, canonical path or indexing setting. New published pages appear when the collection is opened again. Existing edits are preserved during sync. Pages removed from the site are hidden from the list and their SEO settings are retained. Pages marked noindex or pointing to another canonical path are omitted from the sitemap. Allow about one minute for cached pages to refresh.
- **Users:** administrator and editor accounts.

## Technical SEO controls

In the CMS, open the **SEO** group. **Technical SEO** contains tabs for Sitemap, Robots.txt and AI discovery. The sitemap includes published canonical pages automatically. Use **Page SEO** to exclude an individual page from the sitemap, or enter paths in Technical SEO to exclude them centrally. Pages marked noindex are always excluded. View the generated files at `/sitemap.xml`, `/robots.txt` and `/llms.txt`.

Edit crawler rules in the Robots.txt tab. CMS, admin and API paths are always added to the disallow rules. Robots rules are advisory and do not replace authentication. The AI discovery tab controls the company summary, product and solution sections, and paths to omit from `/llms.txt`.

Use **Redirects** to add local 301 or 302 redirects. Chains and loops are rejected. Published product and solution slug changes attempt to create a 301 automatically. Review Redirects after a slug change, especially if a draft was involved. Changes to redirects can take up to 30 seconds to appear and generated files can take up to a minute.

The Page SEO collection requires a CMS login. SEO settings change metadata for existing routes and do not create new pages. Production deployments need a reviewed database migration for the collection and its fields before release.

Only published products and solutions are returned to public pages and APIs. Editors can manage content; user-account management stays administrator-only.

Run `npm run test:security` to check JSON-LD escaping, CMS origin restrictions and legacy authentication. The integration tests use a separate local SQLite database and a loopback server.
