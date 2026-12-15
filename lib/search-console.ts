import { createSign } from "node:crypto";

export function searchConsoleConfigured() {
  return Boolean(process.env.GOOGLE_SEARCH_CONSOLE_PROPERTY && process.env.GOOGLE_SEARCH_CONSOLE_CLIENT_EMAIL && process.env.GOOGLE_SEARCH_CONSOLE_PRIVATE_KEY);
}

export async function readSearchConsole() {
  if (!searchConsoleConfigured()) throw new Error("Search Console is not configured.");
  const now = Math.floor(Date.now() / 1000);
  const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const unsigned = encode({ alg: "RS256", typ: "JWT" }) + "." + encode({
    iss: process.env.GOOGLE_SEARCH_CONSOLE_CLIENT_EMAIL,
    scope: "https://www.googleapis.com/auth/webmasters.readonly",
    aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600,
  });
  const signature = createSign("RSA-SHA256").update(unsigned).sign(process.env.GOOGLE_SEARCH_CONSOLE_PRIVATE_KEY!.replace(/\\n/g, "\n"), "base64url");
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: unsigned + "." + signature }),
    signal: AbortSignal.timeout(10000), cache: "no-store",
  });
  if (!tokenResponse.ok) throw new Error("Search Console authentication failed.");
  const token = await tokenResponse.json() as { access_token?: string };
  if (!token.access_token) throw new Error("Search Console authentication failed.");
  const date = (days: number) => new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
  const startDate = date(30), endDate = date(3);
  const query = async (dimensions: string[]) => {
    const response = await fetch("https://www.googleapis.com/webmasters/v3/sites/" + encodeURIComponent(process.env.GOOGLE_SEARCH_CONSOLE_PROPERTY!) + "/searchAnalytics/query", {
      method: "POST", headers: { authorization: "Bearer " + token.access_token, "content-type": "application/json" },
      body: JSON.stringify({ startDate, endDate, dimensions, rowLimit: 25 }),
      signal: AbortSignal.timeout(10000), cache: "no-store",
    });
    if (!response.ok) throw new Error("Search Console could not read this property.");
    return await response.json() as { rows?: Array<{ keys?: string[]; clicks: number; impressions: number; ctr: number; position: number }> };
  };
  const [totals, pages, queries] = await Promise.all([query([]), query(["page"]), query(["query"])]);
  return { startDate, endDate, totals: totals.rows?.[0] || null, pages: pages.rows || [], queries: queries.rows || [] };
}
