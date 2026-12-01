// The Teachings view on the Study Plans page: one card per teaching, built on the layout preview the owner chose —
// the painting with a "Teaching" chip, the title and a one-line summary, the passages on one row (two, then "+N more"),
// and a player with the recording's real waveform. Audio only (owner, 30 Nov 2026): no extra buttons or panels. Only one teaching plays at a time. A teaching is labelled as teaching, with who reads it (an AI voice, or the teacher in their own voice).
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Clock, GraduationCap, Pause, Play } from "lucide-react";
import { TEACHINGS, type Teaching } from "@/content/teachings";
import { formatRef, refToPath } from "@/lib/refs";
import { clock } from "@/lib/listen";
import { ShelfFilters, testamentOf, type Testament } from "./ShelfFilters";
import { stopSpeaking } from "@/lib/speech";

export function TeachingList() {
  const [playing, setPlaying] = useState<string | null>(null);
  const [testament, setTestament] = useState<Testament>("all");
  const [book, setBook] = useState("all");
  // newest first; the newest of all is marked New
  const sorted = [...TEACHINGS].sort((a, b) => Date.parse(b.published) - Date.parse(a.published));
  const newest = sorted[0]?.id;
  const shown = sorted.filter((t) => (book === "all" || t.refs[0].book === book) && (testament === "all" || testamentOf(t.refs[0].book) === testament));
  return (
    <>
      <ShelfFilters noun={["teaching", "teachings"]} books={TEACHINGS.map((t) => t.refs[0].book)} testament={testament} setTestament={setTestament} book={book} setBook={setBook} shown={shown.length} />
      {shown.length ? (
        <section className="tc-list" aria-label="Teachings">
          {shown.map((t) => <TeachingCard key={t.id} t={t} isNew={t.id === newest} active={playing === t.id} onPlay={() => setPlaying(t.id)} onStop={() => setPlaying((p) => (p === t.id ? null : p))} />)}
        </section>
      ) : (
        <div className="empty pl-empty"><h3>No teachings here yet</h3><p>Nothing matches these filters.</p><button className="btn" onClick={() => { setTestament("all"); setBook("all"); }}>Show all teachings</button></div>
      )}
    </>
  );
}

function TeachingCard({ t, isNew, active, onPlay, onStop }: { t: Teaching; isNew: boolean; active: boolean; onPlay: () => void; onStop: () => void }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  // another card started: this one stops
  useEffect(() => { if (!active) audio.current?.pause(); }, [active]);
  useEffect(() => () => audio.current?.pause(), []);
  const get = () => {
    if (!audio.current) {
      // the browser keeps a teaching for a day, so a re-made recording (a new length) gets a new address
      const a = new Audio(`/api/teaching/${t.id}.mp3?v=${t.seconds}`);
      a.preload = "auto";
      a.addEventListener("timeupdate", () => setAt(a.currentTime));
      a.addEventListener("play", () => setPlaying(true));
      a.addEventListener("pause", () => setPlaying(false));
      a.addEventListener("ended", () => { setPlaying(false); setAt(0); a.currentTime = 0; onStop(); });
      audio.current = a;
    }
    return audio.current;
  };
  const toggle = () => { const a = get(); if (a.paused) { stopSpeaking(); onPlay(); void a.play(); } else a.pause(); };
  const seek = (frac: number) => { const a = get(); a.currentTime = Math.max(0, Math.min(t.seconds - 0.1, frac * t.seconds)); setAt(a.currentTime); if (a.paused) { onPlay(); void a.play(); } };
  const frac = Math.min(1, at / t.seconds);
  const peaks = t.peaks ?? Array.from({ length: 60 }, () => 0.5);
  const shown = t.refs.slice(0, 2), more = t.refs.slice(2);
  return (
    <article className={`tc-card${playing ? " is-playing" : ""}`} aria-labelledby={`tc-${t.id}`}>
      <div className="tc-art">
        {t.image && <img src={t.image} srcSet={`${t.image.replace("/teachings/", "/teachings/thumb/")} 800w, ${t.image} 1280w`} sizes="(max-width: 640px) 100vw, (max-width: 1023px) 50vw, (max-width: 1279px) 33vw, 320px" alt="" decoding="async" />}
        <span className="tc-kind"><GraduationCap size={12} /> Teaching</span>
        {isNew && <span className="tc-new">New</span>}
      </div>
      <div className="tc-body">
        <h3 id={`tc-${t.id}`}>{t.title}</h3>
        <p className="tc-blurb" title={t.blurb}>{t.blurb}</p>
        {/* the passages on one row: at most two, then "+N more" */}
        <div className="tc-chips">
          {shown.map((r) => <Link key={formatRef(r)} className="tc-chip link" to={refToPath(r)} title={`Read ${formatRef(r)}`}><BookOpen size={12} /> {formatRef(r)}</Link>)}
          {more.length > 0 && <span className="tc-chip" title={more.map((r) => formatRef(r)).join(", ")}>+{more.length} more</span>}
        </div>
        <div className="tc-player">
          <button className="tc-play" onClick={toggle} aria-label={playing ? `Pause ${t.title}` : `Play ${t.title}`}>{playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" style={{ marginLeft: 2 }} />}</button>
          <div className="tc-wave" role="slider" tabIndex={0} aria-label="Position" aria-valuemin={0} aria-valuemax={Math.round(t.seconds)} aria-valuenow={Math.round(at)} aria-valuetext={`${clock(at)} of ${clock(t.seconds)}`}
            onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); seek((e.clientX - r.left) / r.width); }}
            onKeyDown={(e) => { if (e.key === "ArrowRight") { e.preventDefault(); seek((at + 10) / t.seconds); } if (e.key === "ArrowLeft") { e.preventDefault(); seek((at - 10) / t.seconds); } }}>
            {peaks.map((p, i) => <i key={i} className={(i + 0.5) / peaks.length <= frac ? "on" : ""} style={{ height: `${Math.round(p * 100)}%` }} />)}
          </div>
          <span className="tc-time"><Clock size={11} aria-hidden /> {at > 0 ? clock(at) : clock(t.seconds)}</span>
        </div>
        <p className="tc-notice">{t.notice}</p>
      </div>

    </article>
  );
}
