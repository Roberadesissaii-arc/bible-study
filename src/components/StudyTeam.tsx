// "Study together": the place where shared, live studies will live — a preview only (not functional yet).
// Shows who is in this study (you), open seats to invite, and a preview of what live collaboration will look like:
// other people's cursors with their names, and who is typing — like a shared document.
import { useEffect, useRef, useState } from "react";
import { Link2, MousePointer2, Plus, Sparkles, Users } from "lucide-react";
import { useAccount } from "@/lib/account";

export function StudyTeam({ studyName }: { studyName: string }) {
  const [open, setOpen] = useState(false);
  const acc = useAccount();
  const me = (acc.name || acc.email || "You").charAt(0).toUpperCase();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("pointerdown", off); window.addEventListener("keydown", esc);
    return () => { window.removeEventListener("pointerdown", off); window.removeEventListener("keydown", esc); };
  }, [open]);

  return (
    <div className="st-team" ref={box}>
      <button className="st-team-btn" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="dialog" aria-label="Study together (coming soon)">
        <span className="st-faces" aria-hidden>
          <i className="me">{me}</i>
          <i className="seat"><Plus size={11} /></i>
          <i className="seat"><Plus size={11} /></i>
        </span>
        <Users size={15} /><span className="bt">Study together</span>
      </button>
      {open && (
        <div className="st-team-pop" role="dialog" aria-label="Study together">
          <div className="st-team-head">
            <b>Study together</b><span className="st-soon"><Sparkles size={12} /> Coming soon</span>
          </div>
          <p>Invite your group to <em>{studyName}</em>. Everyone sees the same canvas, and you can watch each other add passages, connect cards and write notes — live.</p>

          {/* a preview of live collaboration (illustration, not real people) */}
          <div className="st-live" aria-hidden>
            <div className="st-live-card a"><small>Hebrews 11:1</small><span /><span /></div>
            <div className="st-live-card b"><small>Note</small><span /><span className="typing" /></div>
            <svg className="st-live-link" viewBox="0 0 220 90" preserveAspectRatio="none"><path d="M70 30 C 120 30, 110 64, 150 62" /></svg>
            <span className="st-cursor c1" style={{ left: "58%", top: "62%" }}><MousePointer2 size={15} /><em>Miriam · typing…</em></span>
            <span className="st-cursor c2" style={{ left: "22%", top: "18%" }}><MousePointer2 size={15} /><em>John</em></span>
          </div>
          <div className="st-legend"><span><i className="c1" /> Miriam is writing a note</span><span><i className="c2" /> John is reading Hebrews 11:1</span></div>

          <div className="st-invite">
            <span className="st-link"><Link2 size={14} /> Invite link</span>
            <button className="btn sm" disabled title="Coming soon">Copy</button>
          </div>
          <p className="tiny">Shared studies need an account. Until then, studies stay on this device — export one to share it.</p>
        </div>
      )}
    </div>
  );
}
