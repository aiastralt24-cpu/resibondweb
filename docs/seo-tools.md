# Resibond SEO tools

Open the Payload CMS at `/cms`, complete MFA, then select **SEO Dashboard**. The dashboard synchronizes the published website page inventory and links to each Page SEO record. New published products and solutions appear when the inventory is refreshed. Removed pages are retained in storage and hidden from the website list.

## Editing pages

Each Page SEO record controls the search title, description, canonical path, indexing, sitemap inclusion, social title, description and image. An optional heading override changes the page H1. Leave it blank to retain the page heading. Focus and secondary keywords are editorial notes and are not emitted as meta keywords. Search and social previews update while editing. Save the record to publish changes. Public pages and the sitemap may take up to 60 seconds to refresh in production.

Use the Media collection for image alt text, title and caption. Upload metadata is separate from the social image chosen on each page.

## Technical tools

The SEO group also contains Redirects and the Technical SEO global. Technical SEO controls sitemap exclusions, robots rules and the contents of llms.txt. Sitemap entries are generated from published website content and respect noindex and canonical settings. Robots rules allow public crawling by default and disallow /admin, /api, /cms and /mfa for every configured agent. The default groups include GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot and Google-Extended. Existing customized rules are retained with these protected-path exclusions. Missing default agent groups inherit the wildcard policy. Robots rules do not secure private routes or guarantee removal from search results. The llms.txt file is an optional discovery aid and has no guaranteed ranking benefit.

Use **Inspect** to check a page's rendered title, description, canonical, H1, image alt attributes and basic JSON-LD syntax and structure. It checks up to 30 internal links per run. Query-string links, external links, and protected routes are skipped. The check is read-only and reports redirects and failures. It does not validate every Schema.org or Google rich-result requirement.

**Check redirects** checks up to 50 enabled redirect entries against the configured status and destination. The tool reports how many entries were checked. Checks run on demand and may take time on slower sites.

Set `SEO_AUDIT_ORIGIN` to the trusted public site origin if it differs from `PAYLOAD_SERVER_URL`. Use HTTPS in production. The audit only requests paths on this configured origin. Access requires a verified CMS session.

## Google Search Console

Search Console is optional. Create a Google Cloud service account, enable the Search Console API, and grant the service account access to the property in Search Console. Set `GOOGLE_SEARCH_CONSOLE_PROPERTY` to the exact URL-prefix property or domain property identifier, and configure the client email and private key in server-side secrets. The private key may contain escaped newline sequences. The dashboard enables **Read Search Console** when all three values are present. Clicking it requests read-only data for a recent 28-day period. It displays totals and the top 25 pages and queries. Google may omit data.

No paid SEO service is required for the CMS tools. Hosting, database, storage and operational costs still apply. Google Search Console access is subject to Google's own account and API requirements.

## Deployment

Use the Node version in `.nvmrc`. Back up the production database and run `npm run cms:migrate` before deploying the updated application. The migration adds the new editorial fields. Configure the audit origin and optional Search Console secrets in the deployment environment. Keep private keys out of source control. Test a page inspection and a redirect after deployment.

The generated metadata and structured data help search engines understand the site. Search engines decide what to index and display.
