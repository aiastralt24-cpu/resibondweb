import { parseDocument, DomUtils } from "htmlparser2";
import { validSeoPath } from "./seo-audit";

export function auditOrigin() {
  const configured = process.env.SEO_AUDIT_ORIGIN || process.env.PAYLOAD_SERVER_URL || process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.NODE_ENV !== "production" ? "http://localhost:3000" : "");
  const url = new URL(configured);
  const local = process.env.NODE_ENV !== "production" && url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if ((!local && url.protocol !== "https:") || url.username || url.password || url.pathname !== "/" || url.search || url.hash) throw new Error("Invalid audit origin.");
  return url.origin;
}

function safeLink(path: string) {
  return path.length <= 500 && /^\/(?:[a-zA-Z0-9_-]+\/?)*[a-zA-Z0-9_.-]*$/.test(path) &&
    !path.split("/").some(part => part === "." || part === "..") &&
    !/^\/(?:api|cms|admin|mfa|_next)(?:\/|$)/i.test(path);
}

export type Trace = { path: string; status: number; hops: string[]; statuses?: number[]; error?: string };
export type PageImageAudit = { src: string; alt: string | null; decorative: boolean; missingAlt: boolean };

export async function traceSitePath(path: string, origin: string, method: "GET" | "HEAD" = "HEAD") {
  const hops: string[] = [];
  const statuses: number[] = [];
  let current = path;
  for (let i = 0; i < 5; i++) {
    if (!safeLink(current) || hops.includes(current)) return { trace: { path, status: 0, hops, error: "Unsafe path or redirect loop." } as Trace };
    hops.push(current);
    let response: Response;
    try {
      response = await fetch(new URL(current, origin), { method, redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(7000) });
      if (method === "HEAD" && response.status === 405) {
        response = await fetch(new URL(current, origin), { redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(7000) });
        await response.body?.cancel();
      }
    } catch {
      return { trace: { path, status: 0, hops, error: "Request failed or timed out." } as Trace };
    }
    statuses.push(response.status);
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("location");
      await response.body?.cancel();
      if (!location) return { trace: { path, status: response.status, hops, error: "Redirect has no location." } as Trace };
      const target = new URL(location, new URL(current, origin));
      if (target.origin !== origin || target.search) return { trace: { path, status: response.status, hops, error: "Redirect leaves the audit origin or contains a query." } as Trace };
      current = target.pathname;
      continue;
    }
    if (method === "HEAD") await response.body?.cancel();
    return { trace: { path, status: response.status, hops, statuses } as Trace, response: method === "GET" ? response : undefined };
  }
  return { trace: { path, status: 0, hops, error: "Too many redirects." } as Trace };
}

async function limitedHtml(response: Response) {
  const reader = response.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 2_000_000) { await reader.cancel(); throw new Error("Page exceeds the 2 MB audit limit."); }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export async function inspectPage(path: string, options: { checkLinks?: boolean } = {}) {
  if (!validSeoPath(path)) throw new Error("Invalid page path.");
  const origin = auditOrigin();
  const { trace, response } = await traceSitePath(path, origin, "GET");
  if (!response || !response.ok) {
    await response?.body?.cancel();
    return { trace, issues: ["Page could not be inspected."], title: "", description: "", h1: [], h1TagCount: 0, images: [], links: [], checkedLinks: 0, omittedLinks: 0 };
  }
  const document = parseDocument(await limitedHtml(response));
  const tags = (name: string) => DomUtils.getElementsByTagName(name, document.children, true);
  const issues: string[] = [];
  const h1Elements = tags("h1");
  const headings = h1Elements.length;
  const h1 = h1Elements.map(element => DomUtils.getText(element).replace(/\s+/g, " ").trim()).filter(Boolean);
  const title = tags("title").map(element => DomUtils.getText(element).replace(/\s+/g, " ").trim()).find(Boolean) || "";
  const description = tags("meta").find(element => element.attribs.name?.toLowerCase() === "description")?.attribs.content?.trim() || "";
  const images: PageImageAudit[] = tags("img").flatMap(element => {
    const raw = element.attribs.src || element.attribs["data-src"] || "";
    if (!raw || raw.startsWith("data:") || raw.startsWith("blob:")) return [];
    try {
      const url = new URL(raw, new URL(path, origin));
      if (url.protocol !== "http:" && url.protocol !== "https:") return [];
      const optimized = url.pathname === "/_next/image" ? url.searchParams.get("url") : null;
      const sourceUrl = optimized ? new URL(optimized, origin) : url;
      if (sourceUrl.protocol !== "http:" && sourceUrl.protocol !== "https:") return [];
      const source = sourceUrl.origin === origin ? sourceUrl.pathname : sourceUrl.toString();
      const hasAlt = Object.hasOwn(element.attribs, "alt");
      const alt = hasAlt ? element.attribs.alt.trim() : null;
      return [{ src: source, alt, decorative: hasAlt && alt === "", missingAlt: !hasAlt }];
    } catch { return []; }
  });
  if (headings !== 1) issues.push("Found " + headings + " H1 headings.");
  const missingAlt = images.filter(image => image.missingAlt).length;
  if (missingAlt) issues.push(missingAlt + " images lack an alt attribute.");
  if (!title) issues.push("Missing rendered title.");
  if (!description) issues.push("Missing rendered description.");
  if (!tags("link").some(element => element.attribs.rel?.toLowerCase() === "canonical" && element.attribs.href)) issues.push("Missing canonical link.");
  for (const element of tags("script").filter(element => element.attribs.type?.toLowerCase() === "application/ld+json")) {
    try {
      const data = JSON.parse(DomUtils.getText(element));
      const entries = Array.isArray(data) ? data : [data];
      if (entries.some(entry => !entry || typeof entry !== "object" || !entry["@context"] || (!entry["@type"] && !entry["@graph"]))) issues.push("JSON-LD lacks a context or type.");
    } catch { issues.push("Invalid JSON-LD syntax."); }
  }
  const links = new Set<string>();
  const publicOrigin = process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL).origin : origin;
  for (const element of options.checkLinks === false ? [] : tags("a")) {
    const href = element.attribs.href;
    if (!href || href.startsWith("#")) continue;
    try {
      const url = new URL(href, new URL(path, origin));
      if ((url.origin === origin || url.origin === publicOrigin) && !url.search && safeLink(url.pathname) && url.pathname !== path) links.add(url.pathname);
    } catch { /* Ignore invalid and non-HTTP links. */ }
  }
  const selected = [...links].slice(0, 30);
  const results: Trace[] = [];
  for (let i = 0; i < selected.length; i += 5) {
    const batch = await Promise.all(selected.slice(i, i + 5).map(link => traceSitePath(link, origin)));
    results.push(...batch.map(item => item.trace));
  }
  return { trace, issues, title, description, h1, h1TagCount: headings, images, links: results.filter(item => item.status >= 400 || item.error || item.hops.length > 1), checkedLinks: results.length, omittedLinks: links.size - results.length };
}
