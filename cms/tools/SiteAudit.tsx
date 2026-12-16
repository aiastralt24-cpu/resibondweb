import type { AdminViewServerProps } from "payload";
import { DefaultTemplate } from "@payloadcms/next/templates";
import { redirect } from "next/navigation";
import { cmsMfaAuthorized } from "@/lib/cms-mfa-access";
import { SiteAuditClient } from "./SiteAuditClient";

export async function SiteAudit(props: AdminViewServerProps) {
  const { initPageResult, i18n, locale, params, payload, permissions, searchParams, user, viewActions } = props;
  const { req } = initPageResult;
  if (!await cmsMfaAuthorized(req)) redirect("/mfa?area=cms");
  return <DefaultTemplate i18n={i18n} locale={locale} params={params} payload={payload} permissions={permissions}
    req={req} searchParams={searchParams} user={user} visibleEntities={initPageResult.visibleEntities}
    viewType="siteAudit" viewActions={viewActions} className="site-audit">
    <SiteAuditClient />
  </DefaultTemplate>;
}
