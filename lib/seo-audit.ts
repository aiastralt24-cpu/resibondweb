export type SeoRecord = {
  id: string | number;
  path: string;
  pageType?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  h1Override?: string | null;
  focusKeyword?: string | null;
  secondaryKeywords?: string | null;
  socialTitle?: string | null;
  socialDescription?: string | null;
  socialImage?: unknown;
  socialImageUrl?: string | null;
  canonicalPath?: string | null;
  indexing?: string | null;
  includeInSitemap?: boolean | null;
};

export type SeoCheck = { label: string; detail: string; level: "error" | "notice" };
export type SeoRow = SeoRecord & { checks: SeoCheck[] };

export function analyzeSeoRecords(records: SeoRecord[]): SeoRow[] {
  const normalize = (value?: string | null) => (value || "").trim().toLowerCase().replace(/\s+/g, " ");
  const counts = (key: "seoTitle" | "seoDescription") => {
    const map = new Map<string, number>();
    for (const record of records) {
      const value = normalize(record[key]);
      if (value) map.set(value, (map.get(value) || 0) + 1);
    }
    return map;
  };
  const titles = counts("seoTitle");
  const descriptions = counts("seoDescription");
  return records.map(record => {
    const checks: SeoCheck[] = [];
    const add = (label: string, detail: string, level: SeoCheck["level"] = "notice") => checks.push({ label, detail, level });
    const title = (record.seoTitle || "").trim();
    const description = (record.seoDescription || "").trim();
    if (!title) add("Missing title", "Add a unique search title.", "error");
    else {
      if ((titles.get(normalize(title)) || 0) > 1) add("Duplicate title", "Use a distinct title for this page.", "error");
      if (title.length < 30 || title.length > 60) add("Title length", "Review the title length for search result display.");
    }
    if (!description) add("Missing description", "Add a search description.", "error");
    else {
      if ((descriptions.get(normalize(description)) || 0) > 1) add("Duplicate description", "Write a distinct description.", "error");
      if (description.length < 70 || description.length > 160) add("Description length", "Review the description length for search result display.");
    }
    if (!record.socialImage && !record.socialImageUrl?.trim()) add("Social image", "Set a sharing image or verify the site default.");
    if (record.indexing === "noindex" && record.includeInSitemap) add("Sitemap exclusion", "This page is excluded from the generated sitemap because it is noindex.");
    if (record.canonicalPath && record.canonicalPath !== record.path && record.includeInSitemap) add("Canonical exclusion", "This page is excluded from the sitemap because its canonical path differs.");
    return { ...record, socialImage: Boolean(record.socialImage), checks };
  });
}

export function validSeoPath(path: unknown): path is string {
  return typeof path === "string" && path.length <= 250 &&
    /^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*)?$/.test(path) &&
    !/^\/(?:admin|cms|api|mfa)(?:\/|$)/.test(path);
}
