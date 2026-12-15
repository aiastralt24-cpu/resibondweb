import { passwordAdminSession, adminCookie } from "./admin-auth";
import { cmsTokenClaims, cookieValue, mfaCookie, pendingCookie, readMfaTicket, type MfaArea } from "./mfa-crypto";
import { findCredential, getMfaPayload, identityFor } from "./mfa-store";

export async function mfaContext(headers: Headers, area: MfaArea) {
  const payload = await getMfaPayload();
  const token = cookieValue(headers, area === "cms" ? "payload-token" : adminCookie.name);
  if (!token) return null;
  let subject: string, email: string, isAdmin: boolean;
  if (area === "cms") {
    const { user } = await payload.auth({ headers });
    if (!user || user.collection !== "users" || !(user as { _sid?: string })._sid || cmsTokenClaims(token).sid !== (user as { _sid?: string })._sid) return null;
    subject = String(user.id);
    email = user.email || subject;
    isAdmin = user.role === "admin";
  } else {
    const session = await passwordAdminSession(token);
    if (!session) return null;
    subject = session.user.user_id;
    email = session.user.email;
    isAdmin = session.user.role === "super_admin";
  }
  const identity = identityFor(area, subject);
  const record = await findCredential(payload, identity);
  const gate = readMfaTicket(cookieValue(headers, mfaCookie(area)), area, token);
  const verified = Boolean(gate && gate.subject === subject && record?.active && record.generation === gate.credential);
  const pending = area === "portal"
    ? readMfaTicket(cookieValue(headers, pendingCookie), area, token)
    : null;
  const iat = cmsTokenClaims(token).iat;
  const fresh = area === "cms"
    ? typeof iat === "number" && iat * 1000 <= Date.now() && Date.now() - iat * 1000 < 600000
    : Boolean(pending && pending.subject === subject && pending.credential === "pending");
  return { payload, token, subject, email, identity, isAdmin, record, gate, verified, fresh };
}
