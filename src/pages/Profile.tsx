// Profile (the phone's bottom bar opens it): who you are and your account, today's use, and Reading settings. Only
// things about you; the study places are shortcuts on Home. Grouped lists like the iPhone's Settings.
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { BarChart3, ChevronRight, Cloud, CloudOff, LogIn, LogOut, RefreshCw, SlidersHorizontal, User, UserPlus } from "lucide-react";
import { signOut, useAccount } from "@/lib/account";
import { useSync } from "@/lib/sync";
import { resetAllStores } from "@/lib/store";
import { useMyUsage } from "@/lib/limits";
import { useUi } from "@/ui";
import { Meter } from "@/components/AccountMenu";
import { toast } from "@/components/Toast";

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

export default function Profile() {
  const acc = useAccount(), sync = useSync(), ui = useUi();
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
      <header className="page-title"><div><h1>Your <span className="serif">profile</span></h1></div></header>

      <section className="me-hero" aria-label="Account">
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

      <Group title="SETTINGS">
        <Row icon={<SlidersHorizontal size={18} />} title="Reading settings" sub="Text size, line length, listening, edition" onClick={ui.openSettings} />
      </Group>

      {signedIn && (
        <Group title="ACCOUNT">
          {usage?.role === "admin" && <Row icon={<BarChart3 size={18} />} title="Usage dashboard" to="/admin" />}
          <Row icon={<LogOut size={18} />} title="Sign out" sub="This device starts fresh as a guest" onClick={() => void out()} />
        </Group>
      )}
    </div>
  );
}
