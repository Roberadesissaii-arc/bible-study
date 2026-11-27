// "Study together": share a study with other accounts and work on it live (src/lib/share.ts).
// The button is a face stack: placeholder faces and "Invite your group" before sharing; once shared, the real
// members ("Study team · 3 members · 2 here"), with each name on hover. The panel lists the active members with a
// search, who is here now and what each one can do, and the invite link at the bottom.
import { useEffect, useRef, useState } from "react";
import { Bell, Check, Crown, Link2, LogOut, MousePointer2, PenLine, Plus, RefreshCw, Search, UserMinus, Users, X } from "lucide-react";
import { needAccount, useAccount } from "@/lib/account";
import { cloudEnabled } from "@/lib/supabase";
import { currentInvite, leaveStudy, notifyMember, removeMember, resetInvite, shareStudy, stopSharing, togetherError, useTogether, type Member } from "@/lib/share";
import type { Study } from "@/lib/studio";
import { toast } from "./Toast";

// Resolve palette collisions in ID order so presence and list sorting never change the colors.
function memberHues(members: Pick<Member, "uid">[]) {
  const hues = new Map<string, number>();
  const used = new Set<number>();
  for (const uid of members.map((member) => member.uid).sort()) {
    let hash = 2166136261;
    for (const char of uid) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
    let slot = (hash >>> 0) % 12;
    while (used.size < 12 && used.has(slot)) slot = (slot + 5) % 12;
    used.add(slot);
    hues.set(uid, slot * 30 + 8);
  }
  return hues;
}

// before sharing: three of the app's own illustrated faces stand in for "your group"
const PLACEHOLDERS = [{ name: "Ruth", src: "/people/thumb/ruth.webp" }, { name: "David", src: "/people/thumb/david.webp" }, { name: "Miriam", src: "/people/thumb/miriam.webp" }];

function Avatar({ m, hue, size, dot = false }: { m: Pick<Member, "name" | "photo" | "online">; hue: number; size: number; dot?: boolean }) {
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
  const background = `radial-gradient(ellipse at 29% 75%, hsl(${hue} 84% 73%), transparent 64%), radial-gradient(ellipse at 77% 30%, hsl(${hue + 17} 70% 45%), transparent 68%), hsl(${hue} 62% 14%)`;
  return (
    <span className="st-av" data-name={m.name} style={{ width: size, height: size, background }}>
      {m.photo && m.photo !== failedPhoto && <img src={m.photo} alt="" referrerPolicy="no-referrer" onError={() => setFailedPhoto(m.photo)} />}
      {dot && m.online && <i className="st-on" aria-hidden />}
    </span>
  );
}

export function StudyProfileTile({ study, unread }: { study: Study; unread: boolean }) {
  const account = useAccount();
  const { members } = useTogether(study.shared ? study.id : null);
  const profiles = members.length ? members : [{
    uid: account.uid ?? "local-reader", name: account.name || "You", photo: account.photo, online: false,
  }];
  const hues = memberHues(profiles);
  const visible = profiles.slice(0, 3);
  return <span className="sy-profiles">
    <span className="sy-profile-stack" role="img" aria-label={visible.map((member) => member.name).join(", ")}>
      {visible.map((member) => <Avatar key={member.uid} m={member} hue={hues.get(member.uid)!} size={36} />)}
    </span>
    {unread && <span className="sy-unread" role="img" aria-label="Unread study reminder" title="Unread study reminder" />}
  </span>;
}

export function StudyTeam({ study }: { study: Study }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<null | "share" | "reset" | "leave" | "stop" | "remove" | "notify">(null);
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirm, setConfirm] = useState<null | "stop" | "leave">(null);
  const [q, setQ] = useState("");
  const acc = useAccount();
  const t = useTogether(study.id);
  const box = useRef<HTMLDivElement>(null);
  const shared = study.shared;
  const owner = shared?.role === "owner";
  const signedIn = acc.status === "signed-in";

  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("pointerdown", off); window.addEventListener("keydown", esc);
    return () => { window.removeEventListener("pointerdown", off); window.removeEventListener("keydown", esc); };
  }, [open]);
  useEffect(() => {
    if (!open || !owner) return;
    let on = true;
    void currentInvite(study.id).then((u) => on && setLink(u)).catch(() => {});
    return () => { on = false; };
  }, [open, owner, study.id]);
  useEffect(() => { setLink(null); setConfirm(null); setCopied(false); setQ(""); }, [study.id]);

  const run = async (what: NonNullable<typeof busy>, fn: () => Promise<void>) => {
    setBusy(what);
    try { await fn(); } catch (e) { toast(togetherError((e as Error).message)); } finally { setBusy(null); }
  };
  const copy = async (url: string) => {
    try { await navigator.clipboard.writeText(url); setCopied(true); window.setTimeout(() => setCopied(false), 1800); toast("Invite link copied"); }
    catch { toast("Couldn’t copy — select the link and copy it yourself"); }
  };
  const share = () => {
    if (!signedIn) { setOpen(false); needAccount("together"); return; }
    void run("share", async () => { const url = await shareStudy(study.id); setLink(url); await copy(url); });
  };

  const members = shared ? t.members : [];
  const hues = memberHues(members);
  const online = members.filter((m) => m.online);
  const found = q.trim() ? members.filter((m) => m.name.toLowerCase().includes(q.trim().toLowerCase())) : members;
  const stack = members.slice(0, 3), more = members.length - stack.length;
  const label = shared ? `Study team: ${members.length} ${members.length === 1 ? "member" : "members"}, ${online.length} here now` : "Study together: invite your group";

  return (
    <div className="st-team" ref={box}>
      <button className={`st-team-btn${shared ? " live" : ""} ${t.status}`} onClick={() => setOpen(!open)} title={label} aria-expanded={open} aria-haspopup="dialog" aria-label={label}>
        <span className="st-stack" aria-hidden>
          {shared
            ? <>{!stack.length && <Users size={18} />}{stack.map((m) => <Avatar key={m.uid} m={m} hue={hues.get(m.uid)!} size={28} />)}{more > 0 && <span className="st-av st-more" style={{ width: 28, height: 28 }}>+{more}</span>}</>
            : <>{PLACEHOLDERS.map((p) => <span key={p.name} className="st-av ph" style={{ width: 28, height: 28 }}><img src={p.src} alt="" /></span>)}<span className="st-av st-more" style={{ width: 28, height: 28 }}><Plus size={13} /></span></>}
        </span>
      </button>

      {open && (
        <div className={`st-team-pop${shared ? " st-connected" : ""}`} role="dialog" aria-label="Study together">
          {!shared ? (
            <>
              <div className="st-head"><b>Study together</b><span className="st-count">Up to 12</span></div>
              <p className="st-lead">Share <em>{study.name}</em> with your group. Everyone sees the same canvas and can add passages, connect cards and write notes — and you see each other’s changes and cursors live.</p>
              <div className="st-live" aria-hidden>
                <div className="st-live-card a"><small>Hebrews 11:1</small><span /><span /></div>
                <div className="st-live-card b"><small>Note</small><span /><span className="typing" /></div>
                <svg className="st-live-link" viewBox="0 0 220 90" preserveAspectRatio="none"><path d="M70 30 C 120 30, 110 64, 150 62" /></svg>
                <span className="st-cursor c1" style={{ left: "58%", top: "62%" }}><MousePointer2 size={15} /><em>A friend</em></span>
              </div>
              {!cloudEnabled ? <p className="tiny">Study together needs the cloud, which isn’t set up on this site.</p> : (
                <>
                  <button className="btn primary st-share" onClick={share} disabled={busy === "share"}>
                    <Link2 size={15} /> {busy === "share" ? "Sharing…" : signedIn ? "Share and copy invite link" : "Sign in to share"}
                  </button>
                  <p className="tiny st-fine">Anyone with the link and an account can join and edit. The text of note cards on this canvas is shared with them; each person keeps their own view.</p>
                </>
              )}
            </>
          ) : (
            <>
              <header className="st-head">
                <b>Study team</b><span className="st-count">{members.length} {members.length === 1 ? "member" : "members"}</span>
                <button className="st-plus" type="button" aria-label="Close study team" onClick={() => { setOpen(false); box.current?.querySelector("button")?.focus(); }}><X size={15} /></button>
              </header>
              <p className="st-lead"><em>{study.name}</em> · {online.length} here now</p>
              {members.length > 3 && (
                <label className="st-search"><Search size={15} aria-hidden /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search members…" aria-label="Search members" /></label>
              )}
              <div className="st-roster-board"><ul className="st-members" aria-label="People in this study">
                {found.map((m) => (
                  <li key={m.uid} className={owner && !m.me ? "can-remove" : undefined}>
                    <Avatar m={m} hue={hues.get(m.uid)!} size={40} dot />
                    <span className="st-who"><b>{m.name}{m.me && <em> · you</em>}</b><small className={m.online ? "on" : ""}>{m.online ? "Here now" : "Away"}</small></span>
                    <span className={`st-role ${m.role}`}>{m.role === "owner" ? <><Crown size={12} aria-hidden /> Owner</> : <><PenLine size={12} aria-hidden /> Can edit</>}</span>
                    {owner && !m.me && <div className="st-member-actions">
                      <button className="st-notify" aria-label={`Notify ${m.name}`} title={`Notify ${m.name}`} disabled={!!busy} onClick={() => void run("notify", async () => { await notifyMember(study.id, m.uid); toast(`Notification sent to ${m.name}`); })}><Bell size={13} /> Notify</button>
                      <button className="st-remove" aria-label={`Remove ${m.name}`} title={`Remove ${m.name}`} disabled={busy === "remove"} onClick={() => void run("remove", async () => { await removeMember(study.id, m.uid); toast(`Removed ${m.name}`); })}><UserMinus size={14} /></button>
                    </div>}
                  </li>
                ))}
                {members.length <= 1 && <li className="st-empty">No one has joined yet — send the invite link below.</li>}
                {members.length > 1 && !found.length && <li className="st-empty">No one by that name.</li>}
              </ul></div>

              {owner ? (
                <>
                  <button className="btn primary st-share" disabled={!link} onClick={() => link && void copy(link)}>{copied ? <><Check size={15} /> Copied</> : <><Link2 size={15} /> Copy invite link</>}</button>
                  {link && <small className="st-url st-invite-url" title={link}>{link.replace(/^https?:\/\//, "")}</small>}
                </>
              ) : (
                <div className="st-tile">
                  <span className="st-tile-ic" aria-hidden><PenLine size={17} /></span>
                  <span className="st-tile-tx"><b>{study.name}</b><small>{members.length} {members.length === 1 ? "member" : "members"} · changes save for everyone</small></span>
                  <span className="st-stack sm" aria-hidden>{members.slice(0, 3).map((m) => <Avatar key={m.uid} m={m} hue={hues.get(m.uid)!} size={24} />)}</span>
                </div>
              )}
              <div className="st-status tiny" aria-live="polite">{t.status === "saving" ? "Saving…" : t.status === "error" ? "Couldn’t save — retrying" : t.status === "offline" ? "Offline — changes will save when you’re back" : "All changes saved"}</div>

              {confirm ? (
                <div className="st-confirm">
                  <p>{confirm === "stop" ? "Stop sharing? Everyone else loses access. You keep the study." : "Leave this study? It disappears from your Studio until you’re invited again."}</p>
                  <div><button className="btn sm" onClick={() => setConfirm(null)}><X size={13} /> Cancel</button>
                    <button className="btn sm danger" disabled={!!busy} onClick={() => void run(confirm, async () => {
                      if (confirm === "stop") { await stopSharing(study.id); toast(`Stopped sharing “${study.name}”`); }
                      else { await leaveStudy(study.id); toast(`Left “${study.name}”`); }
                      setConfirm(null); setOpen(false);
                    })}>{confirm === "stop" ? "Stop sharing" : "Leave"}</button></div>
                </div>
              ) : (
                <div className="st-actions">
                  {owner && <button className="btn sm" disabled={busy === "reset"} title="Make a new link; the old one stops working" onClick={() => void run("reset", async () => { const u = await resetInvite(study.id); setLink(u); await copy(u); })}><RefreshCw size={13} /> New link</button>}
                  {owner ? <button className="btn sm danger" onClick={() => setConfirm("stop")}>Stop sharing</button>
                    : <button className="btn sm danger" onClick={() => setConfirm("leave")}><LogOut size={13} /> Leave</button>}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
