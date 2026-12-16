"use client";

import { useMemo, useState } from "react";
import { Image, ListChecks, RefreshCw, Search } from "lucide-react";
import styles from "./site-audit.module.css";

type PageAudit = { id: string | number; path: string; title: string; description: string; h1: string[]; h1Count: number; canonicalPath: string; indexing: string; sitemap: boolean; status: number; error?: string; images: { src: string; alt: string | null; decorative: boolean; missingAlt: boolean }[] };
type MediaAudit = { src: string; alt: string | null; pages: string[]; missingAlt: boolean; decorative: boolean };
type Audit = { pages: PageAudit[]; media: MediaAudit[]; sitemapCount: number; scannedAt: string };

export function SiteAuditClient() {
  const [audit, setAudit] = useState<Audit | null>(null);
  const [section, setSection] = useState<"pages" | "media">("pages");
  const [search, setSearch] = useState("");
  const [needsReview, setNeedsReview] = useState(false);
  const [editingH1, setEditingH1] = useState("");
  const [h1Draft, setH1Draft] = useState("");
  const [editingImage, setEditingImage] = useState("");
  const [altDraft, setAltDraft] = useState("");
  const [decorativeDraft, setDecorativeDraft] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async () => {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/seo-tools", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "content-audit" }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The site audit could not be completed.");
      setAudit(data);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "The site audit could not be completed."); }
    finally { setBusy(false); }
  };
  const saveH1 = async (path: string) => {
    setSaving(true); setError("");
    try {
      const response = await fetch("/api/seo-tools", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "save-h1", path, h1: h1Draft }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The H1 could not be saved.");
      setAudit(current => current && ({ ...current, pages: current.pages.map(page => page.path === path ? { ...page, h1: [data.h1], h1Count: 1 } : page) }));
      setEditingH1("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "The H1 could not be saved."); }
    finally { setSaving(false); }
  };
  const saveAlt = async (src: string) => {
    setSaving(true); setError("");
    try {
      const response = await fetch("/api/seo-tools", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "save-image-alt", path: src, altText: altDraft, decorative: decorativeDraft }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The image alt text could not be saved.");
      setAudit(current => current && ({ ...current, media: current.media.map(item => item.src === src ? { ...item, alt: data.decorative ? "" : data.altText, decorative: data.decorative, missingAlt: !data.decorative && !data.altText } : item) }));
      setEditingImage("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "The image alt text could not be saved."); }
    finally { setSaving(false); }
  };
  const pages = useMemo(() => (audit?.pages || []).filter(page => {
    const text = (page.path + " " + page.title + " " + page.h1.join(" ")).toLowerCase();
    return text.includes(search.toLowerCase()) && (!needsReview || !!page.error || page.h1Count !== 1 || !page.title || !page.description);
  }), [audit, search, needsReview]);
  const media = useMemo(() => (audit?.media || []).filter(item =>
    (item.src + " " + (item.alt || "") + " " + item.pages.join(" ")).toLowerCase().includes(search.toLowerCase()) &&
    (!needsReview || item.missingAlt)), [audit, search, needsReview]);
  const issues = audit?.pages.filter(page => !!page.error || page.h1Count !== 1 || !page.title || !page.description).length || 0;
  const missingAlt = audit?.media.filter(item => item.missingAlt).length || 0;
  return <main className={styles.audit}>
    <header className={styles.hero}>
      <div><p className={styles.eyebrow}>Resibond CMS · Website review</p><h1>Page and media audit</h1>
        <p>Read the published website to review its current headings, image descriptions and sitemap coverage.</p></div>
      <button className={styles.scan} disabled={busy} onClick={run}><RefreshCw size={17} aria-hidden="true" className={busy ? styles.spinning : ""} />{busy ? "Scanning pages…" : audit ? "Scan website again" : "Scan website"}</button>
    </header>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    {!audit && !busy && <section className={styles.empty}><ListChecks size={25} /><h2>Scan the published pages</h2><p>The audit reads the current page headings and image alt text, then checks each page against the generated XML sitemap.</p><button onClick={run}>Start scan</button></section>}
    {busy && <p role="status" className={styles.loading}>Scanning the website pages and their images…</p>}
    {audit && <>
      <section className={styles.stats} aria-label="Audit summary">
        <article><strong>{audit.pages.length}</strong><span>Pages scanned</span></article>
        <article><strong>{audit.media.length}</strong><span>Images found</span></article>
        <article data-alert={issues > 0}><strong>{issues}</strong><span>Pages to review</span></article>
        <article data-alert={missingAlt > 0}><strong>{missingAlt}</strong><span>Images missing alt text</span></article>
      </section>
      <p className={styles.timestamp}>Last scanned {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(audit.scannedAt))}. {audit.sitemapCount} sitemap URLs found.</p>
      <nav className={styles.tabs} aria-label="Audit sections">
        <button aria-pressed={section === "pages"} onClick={() => setSection("pages")}><ListChecks size={17} /> Pages <span>{audit.pages.length}</span></button>
        <button aria-pressed={section === "media"} onClick={() => setSection("media")}><Image size={17} /> Media <span>{audit.media.length}</span></button>
      </nav>
      <div className={styles.filters}>
        <label className={styles.search}><Search size={17} aria-hidden="true" /><input aria-label="Search audit" placeholder={section === "pages" ? "Search pages, titles or headings" : "Search images, alt text or page"} value={search} onChange={event => setSearch(event.target.value)} /></label>
        <label className={styles.reviewFilter}><input type="checkbox" checked={needsReview} onChange={event => setNeedsReview(event.target.checked)} /> Needs review</label>
      </div>
      {section === "media" && <p className={styles.libraryLink}><a className={styles.edit} href="/cms/collections/media">Open media library</a> to update alt text for uploaded media.</p>}
      {section === "pages" ? <div className={styles.tableWrap}><table><thead><tr><th>Page</th><th>Current H1</th><th>Images</th><th>Indexing & sitemap</th><th>Action</th></tr></thead>
        <tbody>{pages.map(page => <tr key={page.path}>
          <td><a className={styles.path} href={page.path} target="_blank" rel="noreferrer">{page.path}</a><small>{page.title || page.error || "HTTP " + page.status}</small>{page.description && <small>{page.description}</small>}</td>
          <td>{page.h1.length ? page.h1.map((heading, index) => <div key={index}>{heading}</div>) : <span className={styles.issue}>Missing H1</span>}
            {page.h1Count > 1 && <small className={styles.issue}>{page.h1Count} H1 tags found</small>}
            {editingH1 === page.path ? <form className={styles.inlineEdit} onSubmit={event => { event.preventDefault(); void saveH1(page.path); }}>
              <input aria-label={`H1 for ${page.path}`} maxLength={240} value={h1Draft} onChange={event => setH1Draft(event.target.value)} />
              <button disabled={saving}>{saving ? "Saving…" : "Save H1"}</button><button type="button" onClick={() => setEditingH1("")}>Cancel</button>
            </form> : <button className={styles.edit} onClick={() => { setEditingH1(page.path); setH1Draft(page.h1[0] || ""); }}>Edit H1</button>}
          </td>
          <td>{page.images.length} found{page.images.some(image => image.missingAlt) && <small className={styles.issue}>{page.images.filter(image => image.missingAlt).length} without alt text</small>}</td>
          <td><div>{page.indexing === "noindex" ? <span className={styles.issue}>Noindex</span> : <span className={styles.good}>Indexable</span>}</div><small>Canonical: {page.canonicalPath === page.path ? "Self" : page.canonicalPath}</small><small className={page.sitemap ? styles.good : styles.issue}>Sitemap: {page.sitemap ? "Included" : "Excluded"}</small></td>
          <td><a className={styles.edit} href={"/cms/collections/page-seo/" + encodeURIComponent(page.id)}>Edit SEO</a></td>
        </tr>)}</tbody></table>{!pages.length && <p className={styles.noResults}>No pages match these filters.</p>}</div> :
        <div className={styles.tableWrap}><table><thead><tr><th>Image</th><th>Current alt text</th><th>Used on</th><th>Status</th></tr></thead>
          <tbody>{media.map(item => <tr key={item.src}>
            <td><div className={styles.mediaCell}><img src={item.src} alt="" loading="lazy" /><a className={styles.mediaPath} href={item.src} target="_blank" rel="noreferrer">{item.src}</a></div></td>
            <td>{item.alt || (item.decorative ? <span className={styles.muted}>Marked decorative</span> : <span className={styles.issue}>Missing alt text</span>)}
              {editingImage === item.src ? <form className={styles.inlineEdit} onSubmit={event => { event.preventDefault(); void saveAlt(item.src); }}>
                <input aria-label={`Alt text for ${item.src}`} maxLength={500} disabled={decorativeDraft} value={altDraft} onChange={event => setAltDraft(event.target.value)} />
                <label><input type="checkbox" checked={decorativeDraft} onChange={event => setDecorativeDraft(event.target.checked)} /> Decorative</label>
                <button disabled={saving}>{saving ? "Saving…" : "Save alt"}</button><button type="button" onClick={() => setEditingImage("")}>Cancel</button>
              </form> : <button className={styles.edit} onClick={() => { setEditingImage(item.src); setAltDraft(item.alt || ""); setDecorativeDraft(item.decorative); }}>Edit alt text</button>}
            </td>
            <td>{item.pages.map(path => <a key={path} className={styles.pageChip} href={path} target="_blank" rel="noreferrer">{path}</a>)}</td>
            <td><span className={item.missingAlt ? styles.issue : styles.good}>{item.missingAlt ? "Needs alt text" : item.decorative ? "Decorative" : "Has alt text"}</span></td>
          </tr>)}</tbody></table>{!media.length && <p className={styles.noResults}>No images match these filters.</p>}</div>}
      <p className={styles.note}>This audit shows what the published pages currently render. Change H1 content in the page editor and image alt text where the image is managed, then scan again.</p>
    </>}
  </main>;
}
