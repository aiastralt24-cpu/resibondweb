import assert from "node:assert/strict";
import test from "node:test";
import { randomBytes } from "node:crypto";
import { decryptSecret, encryptSecret, matchTotp, readMfaTicket, signMfaTicket, totpAt } from "../lib/mfa-crypto.ts";

process.env.MFA_ENCRYPTION_KEY = randomBytes(32).toString("hex");

test("TOTP matches RFC 6238 SHA-1 and rejects invalid codes", () => {
  const secret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
  assert.equal(totpAt(secret, 1), "287082");
  assert.equal(matchTotp(secret, "287082", 59000), 1);
  assert.equal(matchTotp(secret, "not-a-code", 59000), null);
});

test("secrets are authenticated and tickets bind to the correct session and area", () => {
  const encrypted = encryptSecret("test-secret");
  assert.equal(decryptSecret(encrypted), "test-secret");
  assert.throws(() => decryptSecret(encrypted.slice(0, -4) + "AAAA"));
  const ticket = signMfaTicket("portal", "user", "session-one", "123", 60);
  assert.equal(readMfaTicket(ticket, "portal", "session-one")?.subject, "user");
  assert.equal(readMfaTicket(ticket, "portal", "session-two"), null);
  assert.equal(readMfaTicket(ticket, "cms", "session-one"), null);
  assert.equal(readMfaTicket(ticket + "x", "portal", "session-one"), null);
});
