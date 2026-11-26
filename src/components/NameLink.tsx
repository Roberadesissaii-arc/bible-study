import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { ArrowRight, Quote } from "lucide-react";
import { getCharacter, portrait } from "@/content/characters";
import { eraOf } from "@/content/eras";
import { getProfile } from "@/content/profiles";
import { getBook } from "@/lib/refs";

/** A person’s name in the Bible text: hover or focus shows a small profile; click opens their page. */
export function NameLink({ id, children, className = "name-link", label }: { id: string; children: ReactNode; className?: string; label?: string }) {
  const c = getCharacter(id);
  const ref = useRef<HTMLAnchorElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number; up: boolean } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  if (!c) return <>{children}</>;
  const open = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      const W = 300, H = 300;
      const up = r.bottom + H + 12 > window.innerHeight && r.top > H;
      setPos({ left: Math.max(12, Math.min(window.innerWidth - W - 12, r.left + r.width / 2 - W / 2)), top: up ? r.top - 10 : r.bottom + 10, up });
    }, 160);
  };
  const close = () => { window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setPos(null), 180); };
  const p = getProfile(id);
  return (
    <>
      <Link ref={ref} to={`/library/people/${id}`} className={className} aria-label={label} aria-describedby={pos ? `nc-${id}` : undefined}
        onMouseEnter={open} onMouseLeave={close} onFocus={open} onBlur={close} onClick={(e) => e.stopPropagation()}>{children}</Link>
      {pos && createPortal(
        <div id={`nc-${id}`} role="tooltip" className={`name-card-pop${pos.up ? " up" : ""}`} style={{ left: pos.left, top: pos.top }}
          onMouseEnter={() => window.clearTimeout(timer.current)} onMouseLeave={close}>
          <div className="ncp-art">
            <img src={portrait(id)} alt="" />
            <span className="ncp-era">{eraOf(c).title}</span>
            <span className="ncp-name"><strong>{c.name}</strong><em>{c.title}</em></span>
          </div>
          <div className="ncp-body">
            {p?.meaning && <p className="ncp-mean"><b>Name</b> {p.meaning}</p>}
            <p className="ncp-bio">{c.bio}</p>
            <div className="ncp-foot">
              <span className="tiny">{getBook(c.book)?.name}{c.speaks.length ? <> · <Quote size={11} /> speaks {c.speaks.length}×</> : null}</span>
              <Link to={`/library/people/${id}`} className="ncp-go" onClick={() => setPos(null)}>Profile <ArrowRight size={13} /></Link>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
