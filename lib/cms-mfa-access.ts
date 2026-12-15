import type { PayloadRequest } from "payload";
import { cmsTokenClaims, cookieValue, mfaCookie, readMfaTicket } from "./mfa-crypto";
import { findCredential, getMfaPayload, identityFor } from "./mfa-store";

export async function cmsMfaAuthorized(req: Pick<PayloadRequest, "user" | "headers" | "payload">) {
  if (!req.user || req.user.collection !== "users") return false;
  const subject = String(req.user.id);
  const token = cookieValue(req.headers, "payload-token");
  if (!(req.user as { _sid?: string })._sid || cmsTokenClaims(token).sid !== (req.user as { _sid?: string })._sid) return false;
  const ticket = readMfaTicket(cookieValue(req.headers, mfaCookie("cms")), "cms", token);
  if (!ticket || ticket.subject !== subject) return false;
  const record = await findCredential(req.payload, identityFor("cms", subject));
  return Boolean(record?.active && record.generation === ticket.credential);
}

export async function cmsRequestAuthorized(headers: Headers) {
  const token = cookieValue(headers, "payload-token");
  if (!readMfaTicket(cookieValue(headers, mfaCookie("cms")), "cms", token)) return false;
  try {
    const payload = await getMfaPayload();
    const { user } = await payload.auth({ headers });
    return await cmsMfaAuthorized({ headers, user, payload });
  } catch { return false; }
}
