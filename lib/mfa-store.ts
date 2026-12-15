import { cmsRuntimeAvailable } from "./cms-runtime";
import { randomUUID } from "node:crypto";
import type { Payload } from "payload";
import { decryptSecret, encryptSecret, keyedHash, matchTotp, newTotpSecret, normalizeRecovery, recoveryCodes, type MfaArea } from "./mfa-crypto";

type Credential = { id: string | number; identity: string; generation: string; encryptedSecret: string; active: boolean; recoveryHashes?: string[] };
export const identityFor = (area: MfaArea, subject: string) => `${area}:${subject}`;

export async function getMfaPayload() {
  if (!cmsRuntimeAvailable()) throw new Error("CMS is not configured.");
  const [{ getPayload }, { default: config }] = await Promise.all([import("payload"), import("@payload-config")]);
  return getPayload({ config });
}
export async function findCredential(payload: Payload, identity: string): Promise<Credential | null> {
  const result = await payload.find({ collection: "mfa-credentials" as never, where: { identity: { equals: identity } }, limit: 1, depth: 0, overrideAccess: true });
  return (result.docs[0] as unknown as Credential) || null;
}
export async function beginEnrollment(payload: Payload, identity: string) {
  let record = await findCredential(payload, identity);
  if (!record) {
    try {
      record = await payload.create({ collection: "mfa-credentials" as never, data: {
        identity, generation: randomUUID(), encryptedSecret: encryptSecret(newTotpSecret()), active: false,
      } as never, overrideAccess: true }) as unknown as Credential;
    } catch (error) {
      record = await findCredential(payload, identity);
      if (!record) throw error;
    }
  }
  if (record.active) throw new Error("Authenticator is already enrolled.");
  return decryptSecret(record.encryptedSecret);
}
async function claimEvent(payload: Payload, key: string, kind: string, expiresAt: Date) {
  try {
    await payload.create({ collection: "mfa-events" as never, data: { key, kind, expiresAt: expiresAt.toISOString() } as never, overrideAccess: true });
    return true;
  } catch {
    return false;
  }
}
export async function allowMfaAttempt(payload: Payload, identity: string) {
  const bucket = Math.floor(Date.now() / 600000);
  const keys = Array.from({ length: 5 }, (_, i) => keyedHash("attempt", `${identity}:${bucket}:${i}`));
  const used = await payload.find({ collection: "mfa-events" as never, where: { key: { in: keys } }, limit: 5, depth: 0, overrideAccess: true });
  const taken = new Set((used.docs as unknown as { key: string }[]).map(doc => doc.key));
  for (const key of keys) {
    if (!taken.has(key) && await claimEvent(payload, key, "attempt", new Date((bucket + 2) * 600000))) return true;
  }
  return false;
}
export async function confirmEnrollment(payload: Payload, identity: string, code: string) {
  const record = await findCredential(payload, identity);
  if (!record || record.active) return null;
  const counter = matchTotp(decryptSecret(record.encryptedSecret), code);
  if (counter === null) return null;
  if (!await claimEvent(payload, keyedHash("enrollment", record.generation), "enrollment", new Date("2100-01-01T00:00:00Z"))) return null;
  if (!await claimEvent(payload, keyedHash("totp", `${record.generation}:${counter}`), "totp", new Date((counter + 3) * 30000))) return null;
  const codes = recoveryCodes();
  const hashes = codes.map(c => keyedHash("recovery", `${identity}:${normalizeRecovery(c)}`));
  // Conditional update prevents two concurrent confirmations from replacing recovery codes.
  const result = await payload.update({ collection: "mfa-credentials" as never, where: { and: [
    { id: { equals: record.id } }, { active: { equals: false } },
  ] }, data: { active: true, recoveryHashes: hashes } as never, overrideAccess: true });
  if (!result.docs.length) return null;
  return { credential: record.generation, codes };
}
export async function verifyFactor(payload: Payload, identity: string, code: string) {
  const record = await findCredential(payload, identity);
  if (!record?.active) return null;
  const counter = matchTotp(decryptSecret(record.encryptedSecret), code);
  if (counter !== null) {
    return await claimEvent(payload, keyedHash("totp", `${record.generation}:${counter}`), "totp", new Date((counter + 3) * 30000)) ? record.generation : null;
  }
  const normalized = normalizeRecovery(code);
  if (!/^[a-f0-9]{20}$/.test(normalized)) return null;
  const hash = keyedHash("recovery", `${identity}:${normalized}`);
  if (!record.recoveryHashes?.includes(hash)) return null;
  return await claimEvent(payload, keyedHash("used-recovery", `${record.generation}:${hash}`), "recovery", new Date("2100-01-01T00:00:00Z")) ? record.generation : null;
}
