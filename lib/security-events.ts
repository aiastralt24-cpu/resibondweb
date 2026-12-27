// Fixed fields only. Never forward request bodies, exception text or contact details.
type Failure = "lead_audit_failed" | "cms_audit_failed" | "rate_limit_degraded";
export function securityFailure(event: Failure) {
  console.error(JSON.stringify({ source: "resibond.security", event, at: new Date().toISOString() }));
}

export async function trackAudit<T>(area: "lead" | "cms", write: () => Promise<T>) {
  try {
    return await write();
  } catch (error) {
    securityFailure(area === "cms" ? "cms_audit_failed" : "lead_audit_failed");
    // The lead update already committed. Retrying it could duplicate the operation.
    if (area === "cms") throw error;
  }
}
