// Settings and account controls at /me, opened by the sliders button on any screen.
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Activity, BarChart3, Bell, ChevronRight, Cloud, CloudOff, FileText, LogIn, LogOut, RefreshCw, Shield, User, UserPlus } from "lucide-react";
import { DeleteAccount } from "@/components/DeleteAccount";
import { ReadingSettings } from "@/components/SettingsDialogs";
import { signOut, useAccount } from "@/lib/account";
import { useSync } from "@/lib/sync";
import { resetAllStores } from "@/lib/store";
import { useMyUsage } from "@/lib/limits";
import { Meter } from "@/components/AccountMenu";
import { toast } from "@/components/Toast";
import { TOPICS, usePush } from "@/lib/push";

const ago = (t: number | null) => { if (!t) return ""; const s = Math.round((Date.now() - t) / 1000); return s < 10 ? "just now" : s < 60 ? `${s} s ago` : `${Math.round(s / 60)} min ago`; };
const minutes = (chars: number) => `${Math.round(chars / 1000)} min`;

function Group({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="rs-group me-group">
      <h2 className="rs-h">{title}</h2>
      <div className="rs-card">{children}</div>
      {note && <p className="rs-note">{note}</p>}
    </section>
  );
}

/** one row of a group: an icon tile, a title and a line, and a chevron */
function Row({ icon, title, sub, to, onClick }: { icon: ReactNode; title: string; sub?: string; to?: string; onClick?: () => void }) {
  const body = <><span className="me-ic" aria-hidden>{icon}</span><span className="rs-tx"><strong>{title}</strong>{sub && <span>{sub}</span>}</span><ChevronRight size={18} className="me-chev" aria-hidden /></>;
  return to ? <Link className="rs-row me-row" to={to}>{body}</Link> : <button type="button" className="rs-row me-row" onClick={onClick}>{body}</button>;
}

/** a switch row, as in Reading settings */
function Switch({ icon, title, hint, checked, disabled, onChange }: { icon?: ReactNode; title: string; hint: string; checked: boolean; disabled?: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className={`rs-row${icon ? " me-row" : ""}`}>
      {icon && <span className="me-ic" aria-hidden>{icon}</span>}
      <span className="rs-tx"><strong>{title}</strong><span>{hint}</span></span>
      <input className="switch rs-switch" type="checkbox" role="switch" aria-label={title} checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

/** phone notifications for new teachings, podcasts and updates (src/lib/push.ts) */
function Notifications() {
  const push = usePush();
  const on = push.status === "on";
  const run = (f: () => Promise<unknown>) => f().catch((e: Error) => toast(e.message || "Couldn’t change notifications"));
  const note = push.status === "unavailable" ? push.reason
    : push.status === "blocked" ? "Notifications are blocked for this site. Click the lock icon at the left of the address bar (or open your phone’s settings for this app), allow Notifications, then come back."
    : push.status === "working" ? push.step
    : push.status === "off" && push.step ? push.step
    : "We only send a note when something new is published.";
  // where they can't work, say so plainly instead of showing a switch that can't move
  if (push.status === "unavailable" || push.status === "blocked") return (
    <Group title="NOTIFICATIONS" note={note}>
      <div className="rs-row me-row">
        <span className="me-ic" aria-hidden><Bell size={18} /></span>
        <span className="rs-tx"><strong>Notifications</strong><span>{push.status === "blocked" ? "Blocked in this browser" : "Not available on this address"}</span></span>
      </div>
    </Group>
  );
  return (
    <Group title="NOTIFICATIONS" note={note}>
      <Switch icon={<Bell size={18} />} title="Notifications" hint={on ? "On for this device" : push.status === "working" ? "Working…" : "Off"} checked={on} disabled={push.status === "working"}
        onChange={(v) => run(() => (v ? push.enable() : push.disable()))} />
      {on && TOPICS.map((t) => (
        <Switch key={t.id} title={t.title} hint={t.hint} checked={push.topics.includes(t.id)} onChange={(v) => run(() => push.setTopic(t.id, v))} />
      ))}
    </Group>
  );
}

export default function Profile() {
  const acc = useAccount(), sync = useSync();
  const signedIn = acc.status === "signed-in", local = acc.status === "local";
  const usage = useMyUsage(signedIn);
  const who = signedIn ? (acc.name || acc.email || "Your account") : local ? "This device" : "Guest";
  const initial = (acc.name || acc.email || "?").charAt(0).toUpperCase();
  const line = local ? "Everything you save stays in this browser"
    : signedIn ? `${acc.name && acc.email ? acc.email + " · " : ""}${usage?.plan_name ?? "Free"} plan`
    : "Saved to this browser’s guest account";
  const syncLine = sync.status === "synced" ? `Saved to the cloud · ${ago(sync.at)}` : sync.status === "syncing" ? "Saving…" : sync.status === "offline" ? "Offline — saved on this device" : sync.status === "error" ? "Couldn’t reach the cloud — saved on this device" : "Connecting…";
  const ask = (what: "signup" | "signin") => window.dispatchEvent(new CustomEvent("bible:need-account", { detail: what === "signup" ? "menu" : "signin" }));
  const out = async () => { resetAllStores(); await signOut(); toast("Signed out — this device now starts fresh as a guest"); };

  return (
    <div className="page me-page">
      <header className="page-title me-page-title"><div><h1>Settings</h1></div></header>

      <div className="me-layout">
        <section className="me-hero" aria-label="Profile">
          <span className="me-av" aria-hidden>{signedIn && acc.photo?.startsWith("https://") ? <img src={acc.photo} alt="" /> : signedIn ? initial : <User size={30} strokeWidth={1.8} />}</span>
          <span className="me-who"><strong>{who}</strong><small>{line}</small></span>
          {!local && (
            <span className={`me-sync ${sync.status}`}>
              {sync.status === "offline" || sync.status === "error" ? <CloudOff size={14} /> : sync.status === "synced" ? <Cloud size={14} /> : <RefreshCw size={14} className="nr-spin" />}
              {syncLine}
            </span>
          )}
          {!local && !signedIn && (
            <span className="me-cta">
              <button className="btn primary" onClick={() => ask("signup")}><UserPlus size={16} /> Create a free account</button>
              <button className="btn me-ghost" onClick={() => ask("signin")}><LogIn size={16} /> Sign in</button>
            </span>
          )}
          {!local && !signedIn && <p className="me-note">An account lets you use the Study Guide, voices and pictures, and keeps your notes and studies on every device. Nothing you have now is lost.</p>}
        </section>

        <section aria-labelledby="reading-settings" className="me-reading">
          <div className="me-reading-head">
            <h2 id="reading-settings">Reading settings</h2>
            <p>Saved on this device</p>
          </div>
          <ReadingSettings />
        </section>

        <div className="me-sidebar">
          {signedIn && (
            <Group title="TODAY" note={usage?.local ? "Counted on this computer (the dev server), which doesn’t limit use. Resets at midnight (UTC)." : "Resets at midnight (UTC)."}>
              {usage ? (
                <div className="me-usage">
                  <Meter label="Study Guide messages" used={usage.used.guide} limit={usage.limits.guide} />
                  <Meter label="Listening" used={usage.used.voice_chars} limit={usage.limits.voice_chars} unit={minutes} />
                  <Meter label="Pictures" used={usage.used.pictures} limit={usage.limits.pictures} />
                </div>
              ) : (
                // still loading: the three meters' shape as a shimmering placeholder, so nothing jumps in
                <div className="me-usage" aria-busy="true" aria-label="Loading today’s use">
                  {[0, 1, 2].map((i) => <div key={i} className="acct-meter me-skel" aria-hidden><div className="acct-meter-row"><span /><b /></div><div className="acct-meter-bar" /></div>)}
                </div>
              )}
            </Group>
          )}

          {signedIn && usage?.role === "admin" && (
            <Group title="ADMIN" note="Only you see these: you're the site's admin.">
              <Row icon={<Activity size={18} />} title="System check" sub="Test the app on this device, and see how many have installed it" to="/check" />
              <Row icon={<BarChart3 size={18} />} title="Usage dashboard" sub="Who uses what: accounts, the Study Guide, listening, pictures, plans" to="/admin" />
            </Group>
          )}

          <Notifications />

          {!local && (
            <Group title="ACCOUNT">
              {signedIn && <Row icon={<LogOut size={18} />} title="Sign out" sub="This device starts fresh as a guest" onClick={() => void out()} />}
              <DeleteAccount guest={!signedIn} />
            </Group>
          )}

          <Group title="LEGAL">
            <Row icon={<Shield size={18} />} title="Privacy Policy" sub="How Bible Ever handles your data" to="/privacy" />
            <Row icon={<FileText size={18} />} title="Terms of Use" sub="Rules for using Bible Ever" to="/terms" />
          </Group>
        </div>
      </div>
    </div>
  );
}
