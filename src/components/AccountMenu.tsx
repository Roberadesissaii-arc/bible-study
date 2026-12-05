// The account button at the bottom of the sidebar (and of the mobile drawer): who you are (guest or account), whether
// your data is saved to the cloud, today's use of the AI guide, voices and pictures against your plan, and creating an
// account or signing in.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Activity, BarChart3, ChevronUp, Cloud, CloudOff, LogOut, RefreshCw, User } from "lucide-react";
import { signOut, useAccount } from "@/lib/account";
import { useSync } from "@/lib/sync";
import { resetAllStores } from "@/lib/store";
import { useMyUsage } from "@/lib/limits";
import { toast } from "./Toast";

const ago = (t: number | null) => { if (!t) return ""; const s = Math.round((Date.now() - t) / 1000); return s < 10 ? "just now" : s < 60 ? `${s} s ago` : `${Math.round(s / 60)} min ago`; };
const minutes = (chars: number) => `${Math.round(chars / 1000)} min`;

export function Meter({ label, used, limit, unit }: { label: string; used: number; limit: number; unit?: (n: number) => string }) {
  const pct = limit ? Math.min(100, (used / limit) * 100) : 100, f = unit ?? String;
  return (
    <div className={`acct-meter${pct >= 100 ? " full" : pct >= 80 ? " near" : ""}`}>
      <div className="acct-meter-row"><span>{label}</span><b>{f(used)} / {f(limit)}</b></div>
      <div className="acct-meter-bar"><i style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

export function AccountMenu({ where, onDone }: { where: "rail" | "drawer"; onDone?: () => void }) {
  const acc = useAccount(), sync = useSync();
  const [open, setOpen] = useState(false);
  const usage = useMyUsage(open);
  const wrap = useRef<HTMLDivElement>(null), btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); setOpen(false); btn.current?.focus(); } };
    document.addEventListener("mousedown", down); document.addEventListener("keydown", key, true);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key, true); };
  }, [open]);
  if (acc.status === "local") return null; // the cloud is not configured: the app works on this device only, as before

  const signedIn = acc.status === "signed-in";
  const who = signedIn ? (acc.name || acc.email || "Your account") : "Guest";
  const initial = (acc.name || acc.email || "?").charAt(0).toUpperCase();
  const dot = sync.status === "error" ? "err" : sync.status === "offline" ? "off" : sync.status === "synced" ? "ok" : "busy";
  const line = sync.status === "synced" ? `Saved to the cloud · ${ago(sync.at)}` : sync.status === "syncing" ? "Saving…" : sync.status === "offline" ? "Offline — saved on this device, will sync when you’re back" : sync.status === "error" ? "Couldn’t reach the cloud — saved on this device" : "Connecting…";
  const done = () => { setOpen(false); onDone?.(); };
  const out = async () => { done(); resetAllStores(); await signOut(); toast("Signed out — this device now starts fresh as a guest"); };
  const ask = (what: "signup" | "signin") => { done(); window.dispatchEvent(new CustomEvent("bible:need-account", { detail: what === "signup" ? "menu" : "signin" })); };
  const avatar = signedIn ? <span className="acct-initial">{initial}</span> : <User size={18} strokeWidth={1.9} />;

  const panel = (
    <div className={`popover acct-pop acct-pop-${where}`} role="menu" aria-label="Account">
      <div className="acct-head">
        <span className="acct-av">{signedIn ? <span className="acct-initial big">{initial}</span> : <User size={20} />}</span>
        <span className="acct-who">
          <strong>{who}</strong>
          <small>{signedIn ? `${acc.name && acc.email ? acc.email + " · " : ""}${usage?.plan_name ?? "Free"} plan` : "Saved to this browser’s guest account"}</small>
        </span>
      </div>
      <div className={`acct-sync ${dot}`}>{sync.status === "offline" || sync.status === "error" ? <CloudOff size={15} /> : sync.status === "synced" ? <Cloud size={15} /> : <RefreshCw size={15} className="nr-spin" />}<span>{line}</span></div>
      {signedIn ? (
        <>
          {usage && (
            <div className="acct-usage" aria-label="Today’s use">
              <span className="acct-label">Today</span>
              <Meter label="Study Guide messages" used={usage.used.guide} limit={usage.limits.guide} />
              <Meter label="Listening" used={usage.used.voice_chars} limit={usage.limits.voice_chars} unit={minutes} />
              <Meter label="Pictures" used={usage.used.pictures} limit={usage.limits.pictures} />
              <p className="tiny">{usage.local ? "Counted on this computer (the dev server), which doesn’t limit use. Resets at midnight (UTC)." : "Resets at midnight (UTC)."}</p>
            </div>
          )}
          {usage?.role === "admin" && <Link role="menuitem" className="menu-item" to="/admin" onClick={done}><span><BarChart3 size={14} style={{ verticalAlign: -2 }} /> Usage dashboard</span></Link>}
          {usage?.role === "admin" && <Link role="menuitem" className="menu-item" to="/check" onClick={done}><span><Activity size={14} style={{ verticalAlign: -2 }} /> System check</span></Link>}
          <button role="menuitem" className="menu-item" onClick={out}><span><LogOut size={14} style={{ verticalAlign: -2 }} /> Sign out</span></button>
        </>
      ) : (
        <>
          <button role="menuitem" className="btn primary acct-cta" onClick={() => ask("signup")}>Create a free account</button>
          <button role="menuitem" className="btn acct-cta" onClick={() => ask("signin")}>Sign in</button>
          <p className="tiny acct-note">An account lets you use the Study Guide, voices and pictures, and keeps your bookmarks, notes and studies on every device. Nothing you have now is lost.</p>
        </>
      )}
    </div>
  );

  return (
    <div ref={wrap} className={`acct acct-${where}`}>
      {open && panel}
      {where === "rail" ? (
        <button ref={btn} className={`rail-btn acct-btn${signedIn ? " in" : ""}`} aria-label={signedIn ? `Account: ${who}` : "Account: guest"} aria-haspopup="true" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {avatar}<i className={`acct-dot ${dot}`} aria-hidden />
          {!open && <span className="tip" aria-hidden>{signedIn ? who : "Account"}</span>}
        </button>
      ) : (
        <button ref={btn} className="nav acct-row" aria-haspopup="true" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          <span className={`acct-row-av${signedIn ? " in" : ""}`}>{avatar}<i className={`acct-dot ${dot}`} aria-hidden /></span>
          <span className="acct-row-text"><b>{who}</b><small>{signedIn ? `${usage?.plan_name ?? "Free"} plan` : "Create an account or sign in"}</small></span>
          <ChevronUp size={16} className={`acct-row-chev${open ? " open" : ""}`} aria-hidden />
        </button>
      )}
    </div>
  );
}
