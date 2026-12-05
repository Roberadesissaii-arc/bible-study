// System check (/check, from Profile; admins only): tests the app from the device that opens it — phone or desktop —
// and says what works, what is slow and what is broken, with what to do, and how many devices have added the app to
// their home screen (src/lib/installs.ts). Nothing here changes data or costs anything, except "Send me a test
// notification", which sends one notification to this person's own devices. The page is hidden from everyone but
// admins (public.is_admin()); with the cloud off it opens only on the dev server.
import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Activity, BellRing, Check as CheckIcon, Copy, RefreshCw, Smartphone, TriangleAlert, X } from "lucide-react";
import { supabase, cloudEnabled } from "@/lib/supabase";
import { useAccount } from "@/lib/account";
import { useSync } from "@/lib/sync";
import { unavailableReason } from "@/lib/push";
import { loadListenFor } from "@/lib/listenData";
import { TEACHINGS } from "@/content/teachings";
import { isTeachingOpen } from "@/content/teaching-schedule";
import { toast } from "@/components/Toast";
import { isInstalledApp, loadInstallTotals, type InstallTotals } from "@/lib/installs";

type Status = "pass" | "warn" | "fail" | "run";
interface Result { id: string; group: string; title: string; status: Status; detail: string; ms?: number }
interface Test { id: string; group: string; title: string; run: () => Promise<Omit<Result, "id" | "group" | "title">> }

const ms = (t0: number) => Math.round(performance.now() - t0);
const kb = (n: number) => (n > 1_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${Math.round(n / 1000)} kB`);
const slow = (t: number, limit: number) => (t > limit ? "warn" : "pass") as Status;
async function timed(url: string, init?: RequestInit, limit = 8000) {
  const t0 = performance.now();
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), limit);
  try { const r = await fetch(url, { ...init, signal: ctl.signal, cache: "no-store" }); return { r, t: ms(t0) }; }
  finally { clearTimeout(timer); }
}
const isPhone = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const browserName = () => { const u = navigator.userAgent; return /Edg\//.test(u) ? "Edge" : /OPR\//.test(u) ? "Opera" : /Firefox\//.test(u) ? "Firefox" : /Chrome\//.test(u) ? ((navigator as Navigator & { brave?: unknown }).brave ? "Brave" : "Chrome") : /Safari\//.test(u) ? "Safari" : "Browser"; };

function tests(): Test[] {
  const newest = TEACHINGS.filter((t) => isTeachingOpen(t.id)).sort((a, b) => (b.published ?? "").localeCompare(a.published ?? ""))[0];
  return [
    { id: "device", group: "This device", title: "Device and browser", run: async () => {
      const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
      return { status: navigator.onLine ? "pass" : "fail", detail: `${isPhone() ? "Phone or tablet" : "Computer"} · ${browserName()} · screen ${window.innerWidth}×${window.innerHeight}${standalone ? " · installed app" : ""}${navigator.onLine ? "" : " · OFFLINE"}` };
    } },
    { id: "secure", group: "This device", title: "Secure address", run: async () => (window.isSecureContext
      ? { status: "pass", detail: `${location.protocol}//${location.host}` }
      : { status: "warn", detail: `${location.host} isn't secure, so notifications and installing are off here. On this computer use localhost; phones need the https site.` }) },
    { id: "load", group: "Speed", title: "Page load", run: async () => {
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      const scripts = performance.getEntriesByType("resource").filter((e) => /\.(js|mjs)(\?|$)/.test(e.name)) as PerformanceResourceTiming[];
      const bytes = scripts.reduce((a, e) => a + (e.decodedBodySize || e.transferSize || 0), 0);
      const t = nav ? Math.round(nav.domContentLoadedEventEnd) : 0;
      return { status: t > 6000 ? "fail" : t > 3000 ? "warn" : "pass", ms: t || undefined, detail: `ready in ${(t / 1000).toFixed(1)} s · ${scripts.length} script files, ${kb(bytes)} so far${import.meta.env.DEV ? " (dev server: not bundled, so larger than the published app)" : ""}${t > 3000 ? " · slow: a weak connection or a busy device" : ""}` };
    } },
    { id: "listen", group: "Speed", title: "Listening data (Reader)", run: async () => {
      const t0 = performance.now(); const d = await loadListenFor([{ book: "GEN", ch: 1 }]); const t = ms(t0);
      return { status: d.dramaFor("GEN", 1) ? slow(t, 4000) : "fail", ms: t, detail: d.dramaFor("GEN", 1) ? "Scripture Audio and Bible Cinema lists loaded" : "loaded but empty" };
    } },
    { id: "health", group: "Server", title: "App server", run: async () => {
      const { r, t } = await timed("/api/health");
      if (!r.ok) return { status: "fail", ms: t, detail: `answered ${r.status}` };
      const h = await r.json() as Record<string, boolean>;
      const off = Object.entries(h).filter(([, v]) => !v).map(([k]) => k);
      return { status: off.length ? "warn" : slow(t, 1500), ms: t, detail: off.length ? `missing keys for: ${off.join(", ")}` : "every service has its key" };
    } },
    { id: "account", group: "Account and sync", title: "Account", run: async () => {
      if (!cloudEnabled || !supabase) return { status: "warn", detail: "cloud is off here: everything stays in this browser" };
      // on a first visit the guest account is made a moment after the page opens: wait for it (up to 8 s)
      const t0 = performance.now();
      let u = (await supabase.auth.getSession()).data.session?.user;
      for (let i = 0; i < 16 && !u; i++) { await new Promise((r) => setTimeout(r, 500)); u = (await supabase.auth.getSession()).data.session?.user; }
      const t = ms(t0);
      return u ? { status: "pass", ms: t, detail: u.is_anonymous ? "guest account (anonymous)" : `signed in${u.email ? " as " + u.email : ""}` } : { status: "fail", ms: t, detail: "no sign-in after 8 s: the account service didn’t answer. Reload the page." };
    } },
    { id: "db", group: "Account and sync", title: "Database", run: async () => {
      if (!supabase) return { status: "warn", detail: "cloud is off here" };
      const t0 = performance.now(); const { error } = await supabase.from("user_state").select("name").limit(1); const t = ms(t0);
      return error ? { status: "fail", ms: t, detail: `couldn't read (${error.code ?? error.message})` } : { status: slow(t, 2000), ms: t, detail: "read your saved data" };
    } },
    { id: "bible", group: "Bible", title: "Bible text", run: async () => {
      const { r, t } = await timed("/data/web/JHN.json");
      if (!r.ok) return { status: "fail", ms: t, detail: `John answered ${r.status}` };
      const n = (await r.text()).length;
      return { status: slow(t, 2500), ms: t, detail: `John loaded (${kb(n)})` };
    } },
    { id: "pictures", group: "Bible", title: "Pictures", run: async () => {
      const t0 = performance.now();
      const ok = await new Promise<boolean>((res) => { const i = new Image(); i.onload = () => res(i.naturalWidth > 0); i.onerror = () => res(false); i.src = `/covers/thumb/GEN.webp?check=${Date.now()}`; });
      const t = ms(t0);
      return { status: ok ? slow(t, 3000) : "fail", ms: t, detail: ok ? "a book cover loaded" : "a book cover didn't load" };
    } },
    { id: "codec", group: "Listening", title: "Audio playback", run: async () => {
      const a = document.createElement("audio");
      return a.canPlayType("audio/mpeg") ? { status: "pass", detail: "this browser plays MP3" } : { status: "fail", detail: "this browser can't play MP3 audio" };
    } },
    { id: "scripture", group: "Listening", title: "Scripture Audio", run: async () => {
      const { r, t } = await timed("/api/drama/GEN-1.json");
      if (!r.ok) return { status: "fail", ms: t, detail: `Genesis 1 timings answered ${r.status}` };
      const { r: a, t: t2 } = await timed("/api/drama/GEN-1.mp3", { headers: { Range: "bytes=0-1023" } });
      return a.ok ? { status: slow(t + t2, 4000), ms: t + t2, detail: "Genesis 1 recording reachable" } : { status: "fail", ms: t + t2, detail: `Genesis 1 recording answered ${a.status}` };
    } },
    { id: "cinema", group: "Listening", title: "Bible Cinema", run: async () => {
      const { r, t } = await timed("/api/cinema/GEN-1/manifest.json");
      if (!r.ok) return { status: "fail", ms: t, detail: `Genesis 1 episode answered ${r.status}` };
      const { r: a, t: t2 } = await timed("/api/cinema/GEN-1/episode.mp3", { headers: { Range: "bytes=0-1023" } });
      return a.ok ? { status: slow(t + t2, 4000), ms: t + t2, detail: "Genesis 1 episode reachable" } : { status: "fail", ms: t + t2, detail: `episode audio answered ${a.status}` };
    } },
    { id: "teaching", group: "Listening", title: "Teachings", run: async () => {
      if (!newest) return { status: "warn", detail: "no teachings yet" };
      const { r, t } = await timed(`/api/teaching/${newest.id}.mp3`, { headers: { Range: "bytes=0-1023" } });
      return r.ok ? { status: slow(t, 3000), ms: t, detail: `“${newest.title}” reachable` } : { status: "fail", ms: t, detail: `“${newest.title}” answered ${r.status}` };
    } },
    { id: "push", group: "Notifications", title: "Notifications", run: async () => {
      const why = unavailableReason();
      if (why) return { status: "warn", detail: why };
      const perm = Notification.permission;
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      const worker = reg?.active?.scriptURL.split("/").pop() ?? "none";
      if (perm === "denied") return { status: "fail", detail: `blocked in this browser · worker ${worker}` };
      if (!reg) return { status: "fail", detail: "no service worker yet: reload the page" };
      return sub ? { status: "pass", detail: `on for this device · worker ${worker}` } : { status: "warn", detail: `off — turn it on in Profile · permission ${perm} · worker ${worker}` };
    } },
    { id: "storage", group: "Storage", title: "Saving on this device", run: async () => {
      try { localStorage.setItem("bible-study.check", "1"); localStorage.removeItem("bible-study.check"); }
      catch { return { status: "fail", detail: "this browser blocks saving (private mode?): notes and settings won't be kept" }; }
      const est = await navigator.storage?.estimate?.().catch(() => undefined);
      return { status: "pass", detail: est?.quota ? `works · ${kb(est.usage ?? 0)} used of ${kb(est.quota)}` : "works" };
    } },
  ];
}

const ICON: Record<Status, ReactNode> = { pass: <CheckIcon size={15} />, warn: <TriangleAlert size={14} />, fail: <X size={15} />, run: <RefreshCw size={14} className="nr-spin" /> };

/** Admins only: the page itself, once is_admin() says yes (the dev server with the cloud off counts as the owner). */
export default function Check() {
  const acc = useAccount();
  const [allowed, setAllowed] = useState<boolean | null>(() => (!supabase ? import.meta.env.DEV : null));
  useEffect(() => {
    if (!supabase || acc.status === "loading") return;
    if (acc.status !== "signed-in") { setAllowed(false); return; }
    let live = true;
    void supabase.rpc("is_admin").then(({ data }) => { if (live) setAllowed(!!data); });
    return () => { live = false; };
  }, [acc.status, acc.uid]);
  if (allowed === false) return <div className="page"><div className="empty" style={{ maxWidth: 520, margin: "40px auto" }}><h3>Admins only</h3><p>System check is for the site’s owner. Sign in with an admin account.</p><Link className="btn primary" to="/me" style={{ marginTop: 12 }}>Profile</Link></div></div>;
  if (allowed === null) return <div className="page"><p className="muted">Loading…</p></div>;
  return <CheckPage />;
}

const PLATFORM: [string, string][] = [["ios", "iPhone and iPad"], ["android", "Android"], ["desktop", "Computers"], ["other", "Other"]];

/** how many devices have added the app to their home screen (admin_app_installs) */
function Installs() {
  const [t, setT] = useState<InstallTotals | { error: string } | null>(null);
  useEffect(() => { void loadInstallTotals().then(setT); }, []);
  const here = isInstalledApp() ? "This device is using the installed app." : "This device is in the browser, not the installed app.";
  const err = t && "error" in t ? t.error : null;
  const tot = t && !("error" in t) ? t : null;
  return (
    <section className="rs-group me-group">
      <h2 className="rs-h">ADDED TO THE HOME SCREEN</h2>
      <div className="rs-card">
        <div className="ck-inst" aria-busy={!t}>
          {[["Devices", tot?.devices], ["People", tot?.people], ["New this week", tot?.new_7d], ["Opened this week", tot?.active_7d]].map(([label, n]) => (
            <div key={label as string} className="ck-stat"><b>{t ? (n ?? "—") : <span className="ck-skel" aria-hidden />}</b><span>{label}</span></div>
          ))}
        </div>
        <div className="rs-row ck-row">
          <span className="ck-dot ck-inst-ic" aria-hidden><Smartphone size={15} /></span>
          <span className="rs-tx">
            <strong>{tot ? PLATFORM.filter(([k]) => tot.platforms?.[k]).map(([k, name]) => `${name} ${tot.platforms[k]}`).join(" · ") || "No installs counted yet" : err ? "Can’t count installs here" : "Counting…"}</strong>
            <span>{err === "cloud_off" ? "The cloud is off on this server, so installs aren’t counted. " : err === "not_applied" ? "The database doesn’t have the install count yet (20261210000000_app_installs.sql). " : err ? `The database answered: ${err}. ` : ""}A device counts once it opens the app from its home screen, or installs it from the browser’s menu. {here}</span>
          </span>
        </div>
      </div>
    </section>
  );
}

function CheckPage() {
  const acc = useAccount(), sync = useSync();
  const list = useMemo(tests, []);
  // every row is drawn from the first frame (as "checking…"), so results fill in without the page jumping (CLS)
  const [results, setResults] = useState<Result[]>(() => list.map((t) => ({ id: t.id, group: t.group, title: t.title, status: "run" as Status, detail: "checking…" })));
  const [running, setRunning] = useState(false);
  const [pushMsg, setPushMsg] = useState<string | null>(null);

  const runAll = useCallback(async () => {
    setRunning(true);
    setResults(list.map((t) => ({ id: t.id, group: t.group, title: t.title, status: "run", detail: "checking…" })));
    await Promise.all(list.map(async (t) => {
      let r: Omit<Result, "id" | "group" | "title">;
      try { r = await t.run(); } catch (e) { r = { status: "fail", detail: (e as Error).name === "AbortError" ? "no answer within 8 s" : (e as Error).message || "failed" }; }
      setResults((all) => all.map((x) => (x.id === t.id ? { ...x, ...r } : x)));
    }));
    setRunning(false);
  }, [list]);
  useEffect(() => { void runAll(); }, [runAll]);

  const sendTest = async () => {
    setPushMsg("Sending…");
    try {
      const { data } = await supabase!.auth.getSession();
      const r = await fetch("/api/push/test", { method: "POST", headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}` } });
      const j = await r.json().catch(() => ({})) as { devices?: number; sent?: number; error?: string };
      setPushMsg(r.ok ? (j.sent ? `Sent to ${j.sent} device${j.sent === 1 ? "" : "s"}. A notification should appear now — at the top on a phone, in the corner on a computer.` : "No devices have notifications on for your account yet. Turn them on in Profile first.")
        : j.error === "not_configured" ? "The server has no notification keys yet (VAPID_PRIVATE_KEY)." : j.error === "too_fast" ? "Wait a minute before sending another test." : `The server answered ${r.status}${j.error ? " (" + j.error + ")" : ""}.`);
    } catch { setPushMsg("Couldn't reach the server."); }
  };

  const counts = { pass: 0, warn: 0, fail: 0, run: 0 } as Record<Status, number>;
  for (const r of results) counts[r.status]++;
  const groups = [...new Set(list.map((t) => t.group))];
  const report = () => [`Bible Study system check · ${new Date().toISOString()}`, `${location.host} · ${navigator.userAgent}`, `account ${acc.status} · sync ${sync.status}`,
    ...results.map((r) => `${r.status.toUpperCase().padEnd(4)} ${r.group} / ${r.title}${r.ms != null ? ` (${r.ms} ms)` : ""}: ${r.detail}`)].join("\n");
  const copy = async () => { try { await navigator.clipboard.writeText(report()); toast("Report copied — paste it into the chat"); } catch { toast("Couldn't copy here"); } };
  const pushOn = results.find((r) => r.id === "push")?.status === "pass";

  return (
    <div className="page me-page ck-page">
      <header className="page-title"><div><h1>System <span className="serif">check</span></h1><p className="sub">Tests the app from this {isPhone() ? "phone" : "computer"}: what works, what is slow, what is broken.</p></div></header>

      <section className={`ck-sum${counts.fail ? " has-fail" : ""}`} aria-live="polite">
        <span className="ck-sum-ic" aria-hidden><Activity size={22} /></span>
        <span className="ck-sum-tx">
          <strong>{running ? "Checking…" : counts.fail ? `${counts.fail} problem${counts.fail === 1 ? "" : "s"} found` : counts.warn ? "Working, with notes" : "Everything works"}</strong>
          <small>{counts.pass} passed · {counts.warn} to note · {counts.fail} failed</small>
        </span>
        <span className="ck-sum-act">
          <button className="btn" onClick={() => void runAll()} disabled={running}><RefreshCw size={15} /> Run again</button>
          <button className="btn" onClick={() => void copy()} disabled={running}><Copy size={15} /> Copy report</button>
        </span>
      </section>

      <Installs />

      {groups.map((g) => (
        <section key={g} className="rs-group me-group">
          <h2 className="rs-h">{g.toUpperCase()}</h2>
          <div className="rs-card">
            {results.filter((r) => r.group === g).map((r) => (
              <div key={r.id} className={`rs-row ck-row is-${r.status}`}>
                <span className="ck-dot" aria-label={r.status === "run" ? "checking" : r.status === "pass" ? "passed" : r.status === "warn" ? "note" : "failed"}>{ICON[r.status]}</span>
                <span className="rs-tx"><strong>{r.title}</strong><span>{r.detail}</span></span>
                {r.ms != null && <span className="ck-ms">{r.ms < 1000 ? `${r.ms} ms` : `${(r.ms / 1000).toFixed(1)} s`}</span>}
              </div>
            ))}
            {g === "Notifications" && (
              <div className="rs-row ck-row ck-push">
                <span className="ck-dot" aria-hidden><BellRing size={15} /></span>
                <span className="rs-tx"><strong>Send me a test notification</strong><span>{pushMsg ?? (pushOn ? "Sends one to every device where your account has notifications on." : <>Turn notifications on in <Link to="/me">Profile</Link> first.</>)}</span></span>
                <button className="btn" onClick={() => void sendTest()} disabled={!pushOn}>Send</button>
              </div>
            )}
          </div>
        </section>
      ))}
    </div>
  );
}
