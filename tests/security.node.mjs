import assert from "node:assert/strict";
import { scryptSync } from "node:crypto";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { extractJWT } from "../node_modules/payload/dist/auth/extractJWT.js";
import { JsonLd } from "../components/json-ld.tsx";
import { cmsOrigins } from "../lib/cms-origins.ts";
import { createLegacySession, verifyLegacyPassword } from "../lib/admin-auth.ts";

test("JSON-LD cannot close its script and preserves the original data", () => {
  for (const name of ["Sealant", "</ScRiPt><script>alert(1)</script>", "<!--<script>"]) {
    const html = renderToStaticMarkup(createElement(JsonLd, { data: { name } }));
    const json = html.match(/^<script type="application\/ld\+json">([\s\S]*)<\/script>$/)?.[1];
    assert.ok(json);
    assert.doesNotMatch(json, /</);
    assert.deepEqual(JSON.parse(json), { name });
  }
});

test("CMS rejects untrusted cookie origins and accepts its configured origin", () => {
  const { csrf, serverURL } = cmsOrigins({ NODE_ENV: "production", PAYLOAD_SERVER_URL: "https://www.example.com/" });
  assert.equal(serverURL, "https://www.example.com");
  const token = (origin) => extractJWT({
    headers: new Headers({ cookie: "payload-token=sample", origin }),
    payload: { config: { cookiePrefix: "payload", csrf, auth: { jwtOrder: ["cookie"] } } },
  });
  assert.equal(token("https://www.example.com"), "sample");
  assert.equal(token("https://sibling.example.com"), null);
  assert.equal(token("https://www.example.com.attacker.test"), null);
  assert.equal(token("null"), null);
});

test("CMS origin configuration fails closed in production", () => {
  assert.throws(() => cmsOrigins({ NODE_ENV: "production" }));
  for (const url of ["http://www.example.com", "https://user@example.com", "https://example.com/path", "https://example.com?x=1"]) {
    assert.throws(() => cmsOrigins({ NODE_ENV: "production", PAYLOAD_SERVER_URL: url }));
  }
  assert.ok(cmsOrigins({ NODE_ENV: "development" }).csrf.includes("http://localhost:3000"));
  assert.equal(cmsOrigins({ NODE_ENV: "development", PAYLOAD_SERVER_URL: "http://localhost:3210" }).serverURL, "http://localhost:3210");
});

test("legacy login requires an explicit hash and session secret", () => {
  const oldHash = process.env.ADMIN_PASSWORD_HASH;
  const oldSecret = process.env.ADMIN_SESSION_SECRET;
  try {
    delete process.env.ADMIN_PASSWORD_HASH;
    delete process.env.ADMIN_SESSION_SECRET;
    assert.equal(verifyLegacyPassword("resibond-local-admin"), false);
    assert.throws(() => createLegacySession("test@example.com"));
    const salt = "test-only-salt";
    const password = "test-only-password";
    process.env.ADMIN_PASSWORD_HASH = `scrypt:${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
    process.env.ADMIN_SESSION_SECRET = "too-short";
    assert.equal(verifyLegacyPassword(password), false);
    process.env.ADMIN_SESSION_SECRET = "test-only-secret-with-at-least-32-characters";
    assert.equal(verifyLegacyPassword(password), true);
    assert.equal(verifyLegacyPassword("wrong"), false);
    assert.match(createLegacySession("test@example.com"), /^legacy\./);
    process.env.ADMIN_PASSWORD_HASH += ":extra";
    assert.equal(verifyLegacyPassword(password), false);
  } finally {
    if (oldHash === undefined) delete process.env.ADMIN_PASSWORD_HASH;
    else process.env.ADMIN_PASSWORD_HASH = oldHash;
    if (oldSecret === undefined) delete process.env.ADMIN_SESSION_SECRET;
    else process.env.ADMIN_SESSION_SECRET = oldSecret;
  }
});
