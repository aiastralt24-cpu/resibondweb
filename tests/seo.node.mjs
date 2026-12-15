import test from "node:test";
import assert from "node:assert/strict";
import { analyzeSeoRecords, validSeoPath } from "../lib/seo-audit.ts";

test("SEO checks flag duplicate metadata and indexing conflicts", () => {
  const rows = analyzeSeoRecords([
    { id: 1, path: "/", seoTitle: " Same title ", seoDescription: "Shared description", indexing: "noindex", includeInSitemap: true },
    { id: 2, path: "/products", seoTitle: "same title", seoDescription: "shared description", canonicalPath: "/", includeInSitemap: true },
    { id: 3, path: "/about" },
  ]);
  assert(rows[0].checks.some(c => c.label === "Duplicate title"));
  assert(rows[0].checks.some(c => c.label === "Sitemap exclusion"));
  assert(rows[1].checks.some(c => c.label === "Canonical exclusion"));
  assert(rows[2].checks.some(c => c.label === "Missing description"));
});

test("only public page paths are accepted for inspection", () => {
  for (const path of ["/", "/products/abc-123"]) assert(validSeoPath(path));
  for (const path of ["//evil.test", "/api/users", "/cms", "/mfa", "/a?x=1", "/../secret", "/a/"]) assert(!validSeoPath(path));
});

test("inspection reports rendered issues and only checks safe internal links", async () => {
  const { inspectPage } = await import("../lib/seo-inspection.ts");
  const originalFetch = globalThis.fetch;
  const originalOrigin = process.env.SEO_AUDIT_ORIGIN;
  const originalSite = process.env.NEXT_PUBLIC_SITE_URL;
  process.env.SEO_AUDIT_ORIGIN = "http://127.0.0.1:4567";
  process.env.NEXT_PUBLIC_SITE_URL = "http://127.0.0.1:4567";
  const requested = [];
  globalThis.fetch = async (url, options) => {
    const target = new URL(url);
    requested.push(target.href);
    if (target.pathname === "/") return new Response(
      '<html><head><title>Test</title><script type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage"}</script></head><body><h1>One</h1><h1>Two</h1><img src="/x"><a href="/missing">Missing</a><a href="/cms">CMS</a><a href="https://outside.test/">External</a></body></html>',
      { status: 200, headers: { "content-type": "text/html" } });
    return new Response(null, { status: 404 });
  };
  try {
    const result = await inspectPage("/");
    assert(result.issues.some(issue => issue.includes("2 H1")));
    assert(result.issues.some(issue => issue.includes("alt attribute")));
    assert(!result.issues.some(issue => issue.includes("JSON-LD")));
    assert.equal(result.links[0].status, 404);
    assert.deepEqual(requested, ["http://127.0.0.1:4567/", "http://127.0.0.1:4567/missing"]);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalOrigin === undefined) delete process.env.SEO_AUDIT_ORIGIN; else process.env.SEO_AUDIT_ORIGIN = originalOrigin;
    if (originalSite === undefined) delete process.env.NEXT_PUBLIC_SITE_URL; else process.env.NEXT_PUBLIC_SITE_URL = originalSite;
  }
});

test("robots rules protect CMS routes in every group and preserve custom policy", async () => {
  const { defaultRobotAgents, defaultRobotRules, normalizeRobotRules, protectedRobotPaths } = await import("../lib/seo-settings-defaults.ts");
  assert.deepEqual(defaultRobotAgents, ["*", "GPTBot", "OAI-SearchBot", "ClaudeBot", "PerplexityBot", "Google-Extended"]);
  const rules = normalizeRobotRules([{ agent: "*", allow: "/\n/cms/private", disallow: "/private" }]);
  assert.equal(rules.length, defaultRobotAgents.length);
  for (const rule of rules) {
    assert.equal(rule.allow, "/");
    for (const path of ["/private", ...protectedRobotPaths]) assert(rule.disallow.split("\n").includes(path));
  }
  const legacy = ["*", "OAI-SearchBot", "ChatGPT-User", "GPTBot", "Claude-SearchBot", "Claude-User", "ClaudeBot", "PerplexityBot", "Perplexity-User", "Google-Extended"]
    .map(agent => ({ agent, allow: "/", disallow: "/admin\n/api\n/cms" }));
  assert.deepEqual(normalizeRobotRules(legacy), defaultRobotRules);
});
