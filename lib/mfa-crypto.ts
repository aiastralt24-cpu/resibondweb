import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export type MfaArea = "cms" | "portal";
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export const mfaCookie = (area: MfaArea) => `resibond_mfa_${area}`;
export const pendingCookie = "resibond_mfa_pending";

export function mfaKey() {
  const value = process.env.MFA_ENCRYPTION_KEY;
  if (!value || !/^[a-f0-9]{64}$/i.test(value)) throw new Error("MFA_ENCRYPTION_KEY must be 64 hexadecimal characters.");
  return Buffer.from(value, "hex");
}
function derived(label: string) {
  return createHmac("sha256", mfaKey()).update(`resibond-mfa:${label}`).digest();
}
export function keyedHash(label: string, value: string) {
  return createHmac("sha256", derived(label)).update(value).digest("hex");
}
function equal(a: string, b: string) {
  const left = Buffer.from(a), right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
export function cookieValue(headers: Headers, name: string) {
  const entry = (headers.get("cookie") || "").split(";").map(part => part.trim()).find(part => part.startsWith(name + "="));
  if (!entry) return "";
  try { return decodeURIComponent(entry.slice(name.length + 1)); } catch { return ""; }
}
export function cmsTokenClaims(token: string): { sid?: string; iat?: number } {
  try { return JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()); } catch { return {}; }
}
function binding(area: MfaArea, token: string) {
  // The Payload session ID stays stable when its JWT is refreshed.
  const value = area === "cms" ? cmsTokenClaims(token).sid : token;
  return value ? createHash("sha256").update(value).digest("hex") : "";
}
export function signMfaTicket(area: MfaArea, subject: string, token: string, credential: string, seconds: number) {
  if (!binding(area, token)) throw new Error("Missing authenticated session.");
  const body = Buffer.from(JSON.stringify({ area, subject, binding: binding(area, token), credential, iat: Date.now(), exp: Date.now() + seconds * 1000 })).toString("base64url");
  return body + "." + keyedHash("ticket", body);
}
export function readMfaTicket(value: string, area: MfaArea, token: string) {
  if (!value || !token) return null;
  try {
    const [body, signature, ...extra] = value.split(".");
    if (!body || !signature || extra.length || !equal(signature, keyedHash("ticket", body))) return null;
    const ticket = JSON.parse(Buffer.from(body, "base64url").toString());
    if (!binding(area, token) || ticket.area !== area || ticket.binding !== binding(area, token) || typeof ticket.subject !== "string" ||
      typeof ticket.credential !== "string" || !Number.isFinite(ticket.exp) || ticket.exp <= Date.now()) return null;
    return ticket as { subject: string; credential: string; iat: number; exp: number };
  } catch { return null; }
}
export function encryptSecret(secret: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", derived("encryption"), iv);
  const encrypted = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map(v => v.toString("base64url")).join(".");
}
export function decryptSecret(value: string) {
  const [iv, tag, encrypted] = value.split(".").map(v => Buffer.from(v, "base64url"));
  const decipher = createDecipheriv("aes-256-gcm", derived("encryption"), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
}
export function newTotpSecret() {
  const bytes = randomBytes(20);
  let bits = 0, value = 0, result = "";
  for (const byte of bytes) {
    value = (value << 8) | byte; bits += 8;
    while (bits >= 5) { result += alphabet[(value >>> (bits - 5)) & 31]; bits -= 5; }
  }
  return result;
}
function decodeBase32(secret: string) {
  let bits = 0, value = 0;
  const bytes: number[] = [];
  for (const char of secret.toUpperCase()) {
    const index = alphabet.indexOf(char);
    if (index < 0) throw new Error("Invalid TOTP secret.");
    value = (value << 5) | index; bits += 5;
    if (bits >= 8) { bytes.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  return Buffer.from(bytes);
}
export function totpAt(secret: string, counter: number) {
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(BigInt(counter));
  const digest = createHmac("sha1", decodeBase32(secret)).update(message).digest();
  const offset = digest[digest.length - 1] & 15;
  return ((digest.readUInt32BE(offset) & 0x7fffffff) % 1000000).toString().padStart(6, "0");
}
export function matchTotp(secret: string, code: string, now = Date.now()) {
  if (!/^\d{6}$/.test(code)) return null;
  const counter = Math.floor(now / 30000);
  for (const candidate of [counter, counter - 1, counter + 1]) {
    if (candidate >= 0 && equal(totpAt(secret, candidate), code)) return candidate;
  }
  return null;
}
export function recoveryCodes() {
  return Array.from({ length: 8 }, () => randomBytes(10).toString("hex").match(/.{1,5}/g)!.join("-"));
}
export function normalizeRecovery(code: string) { return code.toLowerCase().replace(/[-\s]/g, ""); }
export function csrfMfaCookieOptions(maxAge: number) {
  return { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict" as const, path: "/", maxAge };
}
