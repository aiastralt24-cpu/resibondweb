"use client";
import { useEffect, useRef, useState } from "react";
import { Search, ArrowRight, Link2, ScanSearch } from "lucide-react";
import type { SeoRow } from "@/lib/seo-audit";
import styles from "./seo.module.css";

type Trace = { path: string; status: number; hops: string[]; statuses?: number[]; error?: string; expected?: string; configuredStatus?: string };
type Inspection = { trace: Trace; issues: string[]; links: Trace[]; checkedLinks: number; omittedLinks: number };
type Metrics = { keys?: string[]; clicks: number; impressions: number; ctr: number; position: number };
type ConsoleData = { startDate: string; endDate: string; totals: Metrics | null; pages: Metrics[]; queries: Metrics[] };

export function SeoDashboardClient({ rows, consoleConfigured }: { rows: SeoRow[]; consoleConfigured: boolean }) {
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("All");
  const [issuesOnly, setIssuesOnly] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [inspection, setInspection] = useState<Inspection | null>(null);
  const [redirects, setRedirects] = useState<{ results: Trace[]; total: number } | null>(null);
  const [consoleData, setConsoleData] = useState<ConsoleData | null>(null);
  const [panel, setPanel] = useState("");
  const resultRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (panel && !busy) resultRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [panel, busy]);
  const kinds = ["All", ...new Set(rows.map(row => row.pageType || "Page"))].filter((v, i, a) => a.indexOf(v) === i);
  const filtered = rows.filter(row => (kind === "All" || row.pageType === kind) &&
    (!issuesOnly || row.checks.length > 0) && (row.path + " " + (row.seoTitle || "")).toLowerCase().includes(search.toLowerCase()));
  const run = async (action: string, path?: string) => {
    setBusy(true); setError(""); setPanel(action);
    try {
      const response = await fetch("/api/seo-tools", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, path }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Check failed.");
      if (action === "audit") setInspection(data);
      if (action === "redirects") setRedirects(data);
      if (action === "search-console") setConsoleData(data);
    } catch (e) { setError(e instanceof Error ? e.message : "Check failed."); }
    finally { setBusy(false); }
  };
  const editUrl = (id: string | number) => "/cms/collections/page-seo/" + encodeURIComponent(id);
  return <main className={styles.dashboard}>
    <header><p className={styles.eyebrow}>Resibond CMS · SEO</p><h1>SEO Dashboard</h1>
      <p>Manage page metadata and inspect the published website.</p></header>
    <div className={styles.stats}>
      {[["Website pages", rows.length], ["With editorial checks", rows.filter(r => r.checks.length).length],
        ["Missing titles", rows.filter(r => !r.seoTitle?.trim()).length],
        ["Noindex", rows.filter(r => r.indexing === "noindex").length]].map(([label, value]) =>
        <div className={styles.stat} key={label}><strong>{value}</strong><span>{label}</span></div>)}
    </div>
    <section className={styles.tools} aria-label="Technical checks">
      <span className={styles.toolLabel}>Technical checks</span>
      <a href="/cms/site-audit" className={styles.auditLink}><ScanSearch size={16} aria-hidden="true" /> Audit pages & media</a>
      <button disabled={busy} onClick={() => run("redirects")}><Link2 size={16} aria-hidden="true" /> Check redirects</button>
      <button disabled={busy || !consoleConfigured} onClick={() => run("search-console")}><ScanSearch size={16} aria-hidden="true" /> Read Search Console</button>
      {!consoleConfigured && <small>Search Console is not configured.</small>}
    </section>
    <div ref={resultRef}>
    {busy && <p role="status">Running check…</p>}
    {error && <p role="alert">{error}</p>}
    {!busy && !error && panel === "audit" && inspection && <section className={styles.result}>
      <h2>Page inspection · {inspection.trace.path}</h2>
      <p>HTTP {inspection.trace.status || "unavailable"} · {inspection.trace.hops.join(" → ")} {inspection.trace.error}</p>
      <ul>{inspection.issues.map((issue, i) => <li key={i}>{issue}</li>)}</ul>
      <p>{inspection.checkedLinks} internal links checked. {inspection.omittedLinks} omitted by the limit.</p>
      <ul>{inspection.links.map(link => <li key={link.path}>{link.path} · {link.status || "failed"} · {link.error || link.hops.join(" → ")}</li>)}</ul>
      {!inspection.issues.length && !inspection.links.length && <p>No issues found in the checked items.</p>}
    </section>}
    {!busy && !error && panel === "redirects" && redirects && <section className={styles.result}>
      <h2>Redirect check</h2><p>{redirects.results.length} of {redirects.total} enabled redirects checked.</p>
      <ul>{redirects.results.map(item => <li key={item.path}>{item.path} → {item.expected} · {item.error || (item.statuses?.[0] === Number(item.configuredStatus) && item.hops[1] === item.expected && item.status < 400 ? "Pass" : "Review")} · HTTP {item.statuses?.join(" → ") || item.status || "failed"} · {item.hops.join(" → ")}</li>)}</ul>
    </section>}
    {!busy && !error && panel === "search-console" && consoleData && <section className={styles.result}>
      <h2>Search Console</h2><p>{consoleData.startDate} to {consoleData.endDate}</p>
      <p>{consoleData.totals ? consoleData.totals.clicks + " clicks · " + consoleData.totals.impressions + " impressions · " + (consoleData.totals.ctr * 100).toFixed(1) + "% CTR · position " + consoleData.totals.position.toFixed(1) : "No data returned."}</p>
      {([["Top pages", consoleData.pages], ["Top queries", consoleData.queries]] as const).map(([label, items]) =>
        <div key={label}><h3>{label}</h3><ul>{items.map((item, i) => <li key={i}>{item.keys?.join(", ")} · {item.clicks} clicks · {item.impressions} impressions</li>)}</ul></div>)}
    </section>}
    </div>
    <section><h2>Website pages</h2>
      <div className={styles.filters}>
        <label>Search<span className={styles.searchInput}><Search size={17} aria-hidden="true" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Path or title" /></span></label>
        <label>Page type<select value={kind} onChange={e => setKind(e.target.value)}>{kinds.map(k => <option key={k}>{k}</option>)}</select></label>
        <label className={styles.checkbox}><input type="checkbox" checked={issuesOnly} onChange={e => setIssuesOnly(e.target.checked)} /> Checks only</label>
      </div>
      <div className={styles.tableWrap}><table><thead><tr><th>Page</th><th>Search title</th><th>Checks</th><th>Actions</th></tr></thead>
        <tbody>{filtered.map(row => <tr key={row.id}>
          <td><b>{row.path}</b><small>{row.pageType || "Page"}</small></td>
          <td>{row.seoTitle || "—"}</td>
          <td>{row.checks.length ? <details><summary><span className={styles.review}>{row.checks.length} to review</span></summary><ul>{row.checks.map(check => <li key={check.label}><b>{check.label}</b> · {check.detail}</li>)}</ul></details> : <span className={styles.clear}>Clear</span>}</td>
          <td><div className={styles.actions}><a href={editUrl(row.id)}>Edit SEO <ArrowRight size={14} aria-hidden="true" /></a><button disabled={busy} onClick={() => run("audit", row.path)}>Inspect</button></div></td>
        </tr>)}</tbody></table></div>
      {!filtered.length && <p>No matching pages.</p>}
    </section>
  </main>;
}
