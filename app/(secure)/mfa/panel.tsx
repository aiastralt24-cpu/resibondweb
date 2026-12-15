"use client";

import { useEffect, useState } from "react";
import styles from "./panel.module.css";

type Area = "cms" | "portal";
type State = "loading" | "signin" | "enroll" | "verify" | "verified" | "unavailable";
export function MfaPanel({ area, manage = false }: { area: Area; manage?: boolean }) {
  const [state, setState] = useState<State>("loading");
  const [admin, setAdmin] = useState(false);
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(null);
  const [codes, setCodes] = useState<string[]>([]);
  const [code, setCode] = useState("");
  const [target, setTarget] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const destination = area === "cms" ? "/cms" : "/admin/enquiries";

  useEffect(() => {
    let cancelled = false;
    fetch("/api/mfa?area=" + area, { cache: "no-store" }).then(async res => {
      const data = await res.json();
      if (cancelled) return;
      if (!res.ok) { setState(res.status === 401 ? "signin" : "unavailable"); setMessage(data.error); return; }
      setState(data.state); setAdmin(data.isAdmin);
    }).catch(() => { if (!cancelled) setState("unavailable"); });
    return () => { cancelled = true; };
  }, [area]);

  async function action(kind: string) {
    setBusy(true); setMessage("");
    try {
      const res = await fetch("/api/mfa", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ area, action: kind, code, target }) });
      const data = await res.json();
      if (!res.ok) { setMessage(data.error || "Request failed."); return; }
      if (kind === "begin") setSetup({ secret: data.secret, qr: data.qr });
      else if (kind === "reset") { setMessage("Authenticator reset. The account can enroll again at its next sign-in."); setTarget(""); }
      else { setCodes(data.codes || []); setSetup(null); setState("verified"); setCode(""); }
    } catch { setMessage("Request failed. Try again."); }
    finally { setBusy(false); }
  }
  async function signInAgain() {
    setBusy(true);
    try {
      await fetch(area === "cms" ? "/api/cms/users/logout" : "/api/admin/logout", { method: "POST" });
      window.location.assign(area === "cms" ? "/cms/login" : "/admin/login");
    } finally { setBusy(false); }
  }

  return <main id="main-content" className={styles.wrap}>
    <section className={styles.card}>
      <p className={styles.kicker}>Resibond account security</p>
      <h1>{manage ? "Authenticator recovery" : "Account verification"}</h1>
      <p>{area === "cms" ? "Website CMS" : "Lead portal"}</p>
      {state === "loading" && <p>Checking your session…</p>}
      {state === "signin" && <><p>Sign in again to continue.</p><button disabled={busy} onClick={signInAgain}>Sign in again</button></>}
      {state === "unavailable" && <p>Authenticator service is unavailable. Contact your administrator.</p>}
      {state === "enroll" && !manage && <>
        <p>Set up an authenticator app to continue. Scan the QR code or enter the setup key manually.</p>
        {!setup && <button disabled={busy} onClick={() => action("begin")}>Set up authenticator</button>}
        {setup && <><img className={styles.qr} src={setup.qr} alt="Authenticator setup QR code" /><p>Setup key <code>{setup.secret}</code></p></>}
      </>}
      {!manage && ((state === "enroll" && setup) || state === "verify") && <form onSubmit={event => { event.preventDefault(); void action(state === "enroll" ? "confirm" : "verify"); }}>
        <label>{state === "enroll" ? "Authenticator code" : "Authenticator or recovery code"}
          <input value={code} onChange={event => setCode(event.target.value)} autoComplete="one-time-code" required maxLength={100} />
        </label><button disabled={busy} type="submit">Verify code</button>
      </form>}
      {state === "verified" && !manage && <>
        {codes.length > 0 && <><h2>Save your recovery codes</h2><p>Each code works once. Store them somewhere safe. They will not be shown again.</p>
          <ul className={styles.codes}>{codes.map(c => <li key={c}><code>{c}</code></li>)}</ul></>}
        <a className={styles.link} href={destination}>Continue to {area === "cms" ? "CMS" : "lead portal"}</a>
        {admin && <p><a href={"/mfa/manage?area=" + area}>Manage account recovery</a></p>}
      </>}
      {manage && state === "verified" && admin && <form onSubmit={event => { event.preventDefault(); void action("reset"); }}>
        <p>Reset another account’s authenticator after verifying their identity. This revokes its MFA sessions. Your own account cannot be reset here.</p>
        <label>Account ID<input value={target} onChange={event => setTarget(event.target.value)} required /></label>
        <button disabled={busy} type="submit">Reset authenticator</button>
      </form>}
      {manage && state !== "loading" && <p><a href={"/mfa?area=" + area}>Return to verification</a></p>}
      {message && <p role="status">{message}</p>}
    </section>
  </main>;
}
