import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowUpRight, Bell, X } from "lucide-react";
import { openNotifiedStudy, togetherError } from "@/lib/share";
import { supabase } from "@/lib/supabase";
import { toast } from "./Toast";

interface Notice { study_id: string; reminder_id: string; shared_studies: { name: string; study_members: { display_name: string | null; role: string }[] } }

export function useStudyNotifications(uid: string | null) {
  const navigate = useNavigate();
  const [recipient, setRecipient] = useState<string | null>(null);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const db = supabase;
    if (!db || !uid) return;
    let revision = 0;
    let mounted = true;
    const refresh = async () => {
      const request = ++revision;
      const { data, error } = await db.from("study_members")
        .select("study_id, reminder_id, shared_studies(data->>name,study_members(display_name,role))").eq("user_id", uid).not("reminder_id", "is", null)
        .order("study_id").overrideTypes<Notice[], { merge: false }>();
      if (mounted && request === revision && !error) { setRecipient(uid); setNotices(data ?? []); }
    };
    const channel = db.channel(`study-notices-${uid}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "study_members", filter: `user_id=eq.${uid}` }, refresh)
      .subscribe((status) => { if (status === "SUBSCRIBED") void refresh(); });
    void refresh();
    window.addEventListener("online", refresh);
    window.addEventListener("focus", refresh);
    return () => { mounted = false; window.removeEventListener("online", refresh); window.removeEventListener("focus", refresh); void db.removeChannel(channel); };
  }, [uid]);

  const act = async (notice: Notice, open: boolean) => {
    if (!supabase) return;
    setBusy(true);
    try {
      if (open) { await openNotifiedStudy(notice.study_id); navigate("/studio", { state: { openShared: true } }); }
      const { error } = await supabase.rpc("dismiss_study_notification", { p_study: notice.study_id, p_notice: notice.reminder_id });
      if (error) throw new Error(error.message);
      setNotices((items) => items.filter((n) => n.reminder_id !== notice.reminder_id));
    } catch (e) { toast(togetherError((e as Error).message)); }
    finally { setBusy(false); }
  };
  return { notices: uid && recipient === uid ? notices : [], act, busy };
}

export type StudyInbox = ReturnType<typeof useStudyNotifications>;

export function StudyNotifications({ inbox }: { inbox: StudyInbox }) {
  const { notices, act, busy } = inbox;
  const [expired, setExpired] = useState<string[]>([]);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;
  const next = notices.find((notice) => !expired.includes(notice.reminder_id));
  const id = next?.reminder_id;
  useEffect(() => {
    if (!id || paused || busy) return;
    const timer = window.setTimeout(() => setExpired((ids) => [...ids, id]), 6000);
    return () => window.clearTimeout(timer);
  }, [id, paused, busy]);
  if (!next) return null;
  return <section className="st-notices st-floating" aria-label="Study team notifications" aria-live="polite"
    onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
    onFocus={() => setFocused(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false); }}>
    <div className="st-notice" key={next.reminder_id}>
      <Bell size={18} aria-hidden /><div className="st-notice-copy"><strong>{next.shared_studies.name}</strong><span>{next.shared_studies.study_members.find((member) => member.role === "owner")?.display_name || "Your study owner"} invited you back.</span></div>
      <button className="btn sm dark" disabled={busy} onClick={() => { setHovered(false); setFocused(false); void act(next, true); }}>Open study <ArrowUpRight size={14} aria-hidden /></button>
      <button className="icon-btn sm" disabled={busy} aria-label="Dismiss notification" onClick={() => { setHovered(false); setFocused(false); void act(next, false); }}><X size={15} /></button>
    </div>
  </section>;
}
