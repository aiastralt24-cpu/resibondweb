import { expect, test } from "@playwright/test";

test("Google tag queues one page view per client navigation", async ({ page }) => {
  await page.route("https://www.googletagmanager.com/gtag/js?**", route =>
    route.fulfill({ contentType: "application/javascript", body: "" }));
  await page.goto("/");
  const commands = () => page.evaluate(() => (window.dataLayer || []).map(item => Array.from(item as ArrayLike<unknown>)));
  await expect.poll(async () => (await commands()).filter(item => item[0] === "event" && item[1] === "page_view").length).toBe(1);
  const initial = await commands();
  expect(initial.filter(item => item[0] === "config" && item[1] === "G-QBPRK61LGX")).toHaveLength(1);
  expect(initial.find(item => item[0] === "config")?.[2]).toEqual({ send_page_view: false });
  await page.locator('a[href="/products"]:visible').first().click();
  await expect(page).toHaveURL(/\/products$/);
  await expect.poll(async () => (await commands()).filter(item => item[0] === "event" && item[1] === "page_view").length).toBe(2);
  const views = (await commands()).filter(item => item[0] === "event" && item[1] === "page_view");
  expect(views[1][2]).toMatchObject({ page_path: "/products", page_referrer: expect.stringMatching(/\/$/) });
});
