import { expect, test } from "@playwright/test";
import { testAdminPassword } from "./admin-test-credentials";
import { totpAt } from "../lib/mfa-crypto";

const origin = "http://127.0.0.1:3210";
async function enroll(request: import("@playwright/test").APIRequestContext, area: "cms" | "portal") {
  const post = (data: object) => request.post("/api/mfa", { headers: { Origin: origin }, data: { area, ...data } });
  const start = await post({ action: "begin" });
  expect(start.status(), await start.text()).toBe(200);
  const { secret } = await start.json();
  const result = await post({ action: "confirm", code: totpAt(secret, Math.floor(Date.now() / 30000)) });
  expect(result.status(), await result.text()).toBe(200);
  const { codes } = await result.json();
  expect(codes).toHaveLength(8);
  return codes as string[];
}

test("CMS blocks password-only and sibling-origin writes while allowing MFA administration", async ({ page, playwright }) => {
  test.setTimeout(150000);
  const robots = await page.request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  const securityHeaders = robots.headers();
  expect(securityHeaders["content-security-policy"]).toContain("frame-ancestors 'self'");
  expect(securityHeaders["x-content-type-options"]).toBe("nosniff");
  expect(securityHeaders["x-frame-options"]).toBe("SAMEORIGIN");
  expect(securityHeaders["permissions-policy"]).toContain("microphone=()");
  expect(securityHeaders["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  const robotsText = await robots.text();
  for (const agent of ["GPTBot", "OAI-SearchBot", "ClaudeBot", "PerplexityBot", "Google-Extended"]) {
    expect(robotsText).toContain("User-Agent: " + agent);
  }
  expect(robotsText).toContain("Disallow: /mfa");
  expect(robotsText).toContain("Sitemap: ");
  const request = page.request;
  const origin = "http://127.0.0.1:3210";
  const headers = { Origin: origin };
  const first = await request.post("/api/cms/users/first-register", {
    headers,
    data: { email: "cms-admin@example.test", password: "test-only-cms-password", role: "admin" },
  });
  expect(first.status(), await first.text()).toBe(200);
  const before = await request.post("/api/cms/users", { headers, data: { email: "blocked@example.test", password: "test-only-password" } });
  expect([401, 403]).toContain(before.status());
  expect((await request.get("/api/cms/payload-preferences/test", { headers })).status()).toBe(403);
  await page.goto("/cms");
  await expect(page).toHaveURL(/\/mfa\?area=cms/);
  await page.getByRole("button", { name: "Set up authenticator" }).click();
  const secret = await page.locator("code").first().innerText();
  await page.getByLabel("Authenticator code").fill(totpAt(secret, Math.floor(Date.now() / 30000)));
  await page.getByRole("button", { name: "Verify code" }).click();
  await expect(page.getByText("Save your recovery codes")).toBeVisible();
  const recovery = await page.locator("li code").first().innerText();
  await page.getByRole("link", { name: "Continue to CMS" }).click();
  await expect(page).toHaveURL(/\/cms/);
  await expect(page.getByRole("heading", { name: "Content workspace" })).toBeVisible();
  await expect(page.getByText("Published products", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "New product" }).click();
  await expect(page.getByText("Images & documents", { exact: true })).toBeVisible();
  await expect(page.getByText("Applications & specifications", { exact: true })).toBeVisible();
  expect((await request.post("/api/seo-tools", { headers: { Origin: "http://sibling.example.test" }, data: { action: "redirects" } })).status()).toBe(403);
  await page.goto("/cms/seo-dashboard");
  await expect(page.getByRole("heading", { name: "SEO Dashboard" })).toBeVisible({ timeout: 60000 });
  await expect(page.getByRole("heading", { name: "Website pages" })).toBeVisible();
  await expect(page.locator(".template-default .nav")).toBeVisible();
  const openMenu = page.getByRole("button", { name: /open menu/i }).first();
  if (await openMenu.isVisible()) await openMenu.click();
  await expect(page.getByRole("link", { name: "Overview", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "SEO Dashboard", exact: true })).toHaveAttribute("aria-current", "page");
  await page.getByRole("link", { name: "Overview", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Content workspace" })).toBeVisible();
  await page.getByRole("link", { name: "SEO Dashboard", exact: true }).first().click();
  await expect(page.getByRole("heading", { name: "SEO Dashboard" })).toBeVisible();
  await page.getByRole("textbox", { name: "Search" }).fill("/about");
  await expect(page.getByRole("cell", { name: /\/about/ })).toBeVisible();
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/cms");
  await expect(page.getByRole("heading", { name: "Content workspace" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
  if (viewport) await page.setViewportSize(viewport);
  await page.goto("/cms/seo-dashboard");
  const records = await request.get("/api/cms/page-seo?limit=1000", { headers });
  expect(records.status()).toBe(200);
  const home = (await records.json()).docs.find((doc: { path: string }) => doc.path === "/");
  expect(home).toBeTruthy();
  await page.goto("/cms/collections/page-seo/" + home.id);
  await expect(page.getByText("Search and social preview")).toBeVisible({ timeout: 60000 });
  await page.locator("#field-seoTitle").fill("Live preview title");
  await expect(page.getByText("Live preview title", { exact: true }).last()).toBeVisible();
  const update = await request.patch("/api/cms/page-seo/" + home.id, { headers, data: { h1Override: "SEO test heading", seoTitle: "Resibond SEO test title" } });
  expect(update.status(), await update.text()).toBe(200);
  if (process.env.TEST_CMS_CONTENT === "true") {
    const homepage = await request.get("/");
    expect(homepage.status()).toBe(200);
    const html = await homepage.text();
    expect(html).toContain("SEO test heading");
    expect(html).toContain("<title>Resibond SEO test title</title>");
  }
  const audit = await request.post("/api/seo-tools", { headers, data: { action: "audit", path: "/" }, timeout: 90000 });
  expect(audit.status(), await audit.text()).toBe(200);
  expect((await audit.json()).trace.status).toBe(200);
  await page.goto("/cms/collections/users");
  await expect(page.locator("table").getByText("cms-admin@example.test")).toBeVisible();

  const attack = await request.post("/api/cms/users", {
    headers: { Origin: "http://sibling.example.test" },
    multipart: { _payload: JSON.stringify({ email: "attacker@example.test", password: "test-only-attacker-password", role: "admin" }) },
  });
  expect([401, 403]).toContain(attack.status());

  const legitimate = await request.post("/api/cms/users", {
    headers,
    multipart: { _payload: JSON.stringify({ email: "editor@example.test", password: "test-only-editor-password", role: "editor" }) },
  });
  expect(legitimate.status(), await legitimate.text()).toBe(201);
  expect((await request.post("/api/cms/users/logout", { headers })).ok()).toBeTruthy();
  await page.goto("/cms/login");
  await page.getByLabel(/email/i).fill("cms-admin@example.test");
  await page.getByLabel(/password/i).fill("test-only-cms-password");
  await page.getByRole("button", { name: "Login" }).click();
  await expect(page).toHaveURL(/\/mfa\?area=cms/);
  await page.getByLabel("Authenticator or recovery code").fill(recovery);
  await page.getByRole("button", { name: "Verify code" }).click();
  await page.getByRole("link", { name: "Continue to CMS" }).click();
  await expect(page).toHaveURL(/\/cms/);
  const editor = await playwright.request.newContext({ baseURL: origin, extraHTTPHeaders: headers });
  try {
    expect((await editor.post("/api/cms/users/login", { data: { email: "editor@example.test", password: "test-only-editor-password" } })).status()).toBe(200);
    await enroll(editor, "cms");
    expect((await editor.get("/api/cms/page-seo")).status()).toBe(200);
    const created = await legitimate.json();
    const reset = (target: string) => request.post("/api/mfa", { headers, data: { area: "cms", action: "reset", target } });
    expect((await reset(String(created.doc.id))).status()).toBe(200);
    expect((await editor.get("/api/cms/page-seo")).status()).toBe(403);
  } finally { await editor.dispose(); }
});

test("legacy portal rejects the removed default and accepts explicitly configured credentials", async ({ request }) => {
  const login = (password: string) => request.post("/api/admin/login", {
    data: { email: "admin@resibond.in", password },
  });
  expect((await login("resibond-local-admin")).status()).toBe(401);
  expect((await login(testAdminPassword)).status()).toBe(200);
  expect((await request.get("/admin/enquiries", { maxRedirects: 0 })).status()).toBe(307);
  const codes = await enroll(request, "portal");
  const portal = await request.get("/admin/enquiries", { maxRedirects: 0 });
  expect(portal.status()).toBe(200);
  expect((await request.post("/api/admin/logout", { maxRedirects: 0 })).status()).toBe(307);
  expect((await login(testAdminPassword)).status()).toBe(200);
  const verify = (code: string) => request.post("/api/mfa", { headers: { Origin: origin }, data: { area: "portal", action: "verify", code } });
  expect((await verify(codes[0])).status()).toBe(200);
  expect((await request.post("/api/admin/logout", { maxRedirects: 0 })).status()).toBe(307);
  expect((await login(testAdminPassword)).status()).toBe(200);
  expect((await verify(codes[0])).status()).toBe(400);
});
