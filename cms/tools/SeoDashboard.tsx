import type { AdminViewServerProps } from "payload";
import { DefaultTemplate } from "@payloadcms/next/templates";
import { redirect } from "next/navigation";
import { cmsMfaAuthorized } from "@/lib/cms-mfa-access";
import { analyzeSeoRecords, type SeoRecord } from "@/lib/seo-audit";
import { searchConsoleConfigured } from "@/lib/search-console";
import { syncWebsiteSEO } from "@/cms/sync-website-seo";
import { SeoDashboardClient } from "./SeoDashboardClient";

export async function SeoDashboard(props: AdminViewServerProps) {
  const { initPageResult, i18n, locale, params, payload, permissions, searchParams, user, viewActions } = props;
  const { req } = initPageResult;
  if (!await cmsMfaAuthorized(req)) redirect("/mfa?area=cms");
  await syncWebsiteSEO(req.payload);
  const result = await req.payload.find({
    collection: "page-seo", where: { inWebsite: { equals: true } }, limit: 5000,
    pagination: false, depth: 0, overrideAccess: true, context: { skipWebsiteSEOSync: true }, sort: "path",
  });
  const rows = analyzeSeoRecords(result.docs as unknown as SeoRecord[]);
  return <DefaultTemplate
    i18n={i18n} locale={locale} params={params} payload={payload}
    permissions={permissions} req={req} searchParams={searchParams} user={user}
    visibleEntities={initPageResult.visibleEntities} viewType="seoDashboard" viewActions={viewActions}
    className="seo-dashboard"
  >
    <SeoDashboardClient rows={rows} consoleConfigured={searchConsoleConfigured()} />
  </DefaultTemplate>;
}
