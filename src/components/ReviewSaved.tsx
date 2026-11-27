// Practice & Review → "Review saved verses", in the Notes & Saves style.
//   nothing saved yet → a start page: a dark hero with the three steps, and an example memory card (marked Example)
//   saved verses      → a dark flashcard (reference first, the words hidden until you reveal them) beside your queue
// The queue puts verses never reviewed first, then the ones reviewed longest ago. "I knew it" records the review.
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Bookmark, BookOpen, Brain, Check, Eye, EyeOff, ListChecks, RotateCcw, SkipForward } from "lucide-react";
import { PassageText } from "./PassageText";
import { toast } from "./Toast";
import { R, formatRef, getBook, refToPath } from "@/lib/refs";
import { libraryStore, markReviewed, practiceStore, useStore } from "@/lib/store";

const DAY = 864e5;
const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };
function when(at: number) {
  const t = startOfToday();
  if (at >= t) return "today";
  if (at >= t - DAY) return "yesterday";
  const days = Math.round((t - at) / DAY);
  return days < 7 ? `${days} days ago` : new Date(at).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function ReviewStart() {
  return (
    <section className="nb-start rv-start" aria-labelledby="rv-start-h">
      <div className="nb-hero">
        <img className="nb-hero-art" src="/covers/PSA.webp" alt="" aria-hidden />
        <div className="nb-hero-shade" aria-hidden />
        <span className="nb-kicker"><Brain size={13} /> Memory review</span>
        <h2 id="rv-start-h">Hide the word in your <span className="serif">heart</span></h2>
        <p>Bookmark the verses you want to learn. Here they come back one at a time: say them from the reference, then check yourself against the text.</p>
        <ol className="nb-steps">
          <li><i><Bookmark size={15} /></i><span><b>Bookmark a verse</b> — select it in the Reader and choose Bookmark</span></li>
          <li><i><Brain size={15} /></i><span><b>Recall it</b> from the reference alone, out loud if you can</span></li>
          <li><i><Eye size={15} /></i><span><b>Reveal and check</b> — the ones you know come round less often</span></li>
        </ol>
        <div className="nb-actions">
          <Link className="btn primary" to="/read/john/3">Start in John 3 <ArrowRight size={16} /></Link>
          <Link className="btn nb-ghost" to="/read"><BookOpen size={16} /> Open the Reader</Link>
        </div>
      </div>

      {/* an example memory card, built from the real text of John 3:16 */}
      <div className="nb-example" aria-label="Example memory card">
        <span className="nb-example-tag">Example</span>
        <article className="rv-sample">
          <div className="rv-sample-head"><span className="chip accent">John 3:16</span><span className="tiny">Reviewed 3× · yesterday</span></div>
          <blockquote className="scripture rv-sample-text"><PassageText refValue={R("John 3:16")} max={1} /></blockquote>
          <div className="rv-sample-foot"><span className="rv-pill"><Check size={13} /> I knew it</span><span className="rv-pill ghost"><RotateCcw size={13} /> Again</span></div>
        </article>
        <div className="nb-margin" aria-hidden>
          <svg viewBox="0 0 90 60"><path d="M84 8 C 60 6, 30 18, 10 46" /><path d="M10 46 l 2 -11 M10 46 l 10 -5" /></svg>
          <span>say it first!</span>
        </div>
      </div>
    </section>
  );
}

export function ReviewSaved() {
  const bookmarks = useStore(libraryStore, (s) => s.bookmarks);
  const reviewed = useStore(practiceStore, (s) => s.reviewed);
  // never reviewed first, then the ones reviewed longest ago
  const queue = useMemo(() => [...bookmarks].sort((a, b) => (reviewed[a.id]?.at ?? 0) - (reviewed[b.id]?.at ?? 0)), [bookmarks, reviewed]);
  const [curId, setCurId] = useState<string | null>(null);
  const [shown, setShown] = useState(false);
  const cur = queue.find((b) => b.id === curId) ?? queue[0];
  useEffect(() => { setShown(false); }, [cur?.id]);
  if (!cur) return <ReviewStart />;

  const pos = queue.findIndex((b) => b.id === cur.id);
  const next = () => { const n = queue[(pos + 1) % queue.length]; setCurId(n?.id ?? null); };
  const r = reviewed[cur.id];
  const today = queue.filter((b) => (reviewed[b.id]?.at ?? 0) >= startOfToday()).length;
  const fresh = queue.filter((b) => !reviewed[b.id]).length;
  const ring = 2 * Math.PI * 22;
  const verses = Math.min(4, Math.max(1, (cur.ref.v2 ?? cur.ref.v1 ?? 1) - (cur.ref.v1 ?? 1) + 1));

  return (
    <section className="nb-start rv-wrap" aria-label="Review saved verses">
      <div className="nb-hero rv-card">
        <div className="nb-hero-shade" aria-hidden />
        <div className="rv-top">
          <span className="nb-kicker"><Brain size={13} /> Saved verse {pos + 1} of {queue.length}</span>
          <span className="rv-meta">{r ? `Reviewed ${r.count}× · ${when(r.at)}` : "New"}</span>
        </div>
        <h2 className="rv-ref" data-testid="rv-ref">{formatRef(cur.ref)}</h2>
        <p className="rv-hint">{shown ? "How close were you?" : <>Say it from memory, then <span className="serif">reveal</span> it to check.</>}</p>
        <div className={`rv-reveal${shown ? " on" : ""}`} aria-live="polite">
          {shown
            ? <blockquote className="scripture"><PassageText refValue={cur.ref} /></blockquote>
            : <div className="rv-lines" aria-label="The verse is hidden">{Array.from({ length: verses * 2 }, (_, i) => <i key={i} style={{ width: `${i % 2 ? 62 + ((i * 13) % 25) : 92}%` }} />)}</div>}
        </div>
        <div className="nb-actions rv-actions">
          <button className="btn primary" onClick={() => setShown((s) => !s)}>{shown ? <><EyeOff size={16} /> Hide</> : <><Eye size={16} /> Reveal</>}</button>
          <button className="btn nb-ghost" disabled={!shown} title={shown ? undefined : "Reveal it first"} onClick={() => { markReviewed(cur.id); toast(`${formatRef(cur.ref)} reviewed`); next(); }}><Check size={16} /> I knew it</button>
          <button className="btn nb-ghost" onClick={next}><SkipForward size={16} /> Skip</button>
          <Link className="btn nb-ghost rv-open" to={refToPath(cur.ref)}><BookOpen size={16} /> Open in Reader</Link>
        </div>
      </div>

      <div className="nb-example rv-side">
        <div className="rv-side-head">
          <div>
            <span className="rv-eyebrow"><ListChecks size={13} /> Memory queue</span>
            <h3>Your <span className="serif">queue</span></h3>
          </div>
          <span className="rv-ring" role="img" aria-label={`${today} of ${queue.length} reviewed today`}>
            <svg viewBox="0 0 52 52" aria-hidden><circle cx="26" cy="26" r="22" className="bg" /><circle cx="26" cy="26" r="22" className="fg" style={{ strokeDasharray: ring, strokeDashoffset: ring * (1 - today / queue.length) }} /></svg>
            <b>{today}<small>/{queue.length}</small></b>
          </span>
        </div>
        <div className="rv-stats">
          <span><b>{fresh}</b> New</span>
          <span><b>{today}</b> Done today</span>
          <span><b>{queue.length}</b> Saved</span>
        </div>
        <ul className="rv-queue" aria-label="Saved verses to review">
          {queue.map((b) => {
            const rv = reviewed[b.id], on = b.id === cur.id;
            return (
              <li key={b.id}>
                <button className={on ? "on" : ""} aria-current={on ? "true" : undefined} onClick={() => setCurId(b.id)}>
                  <img className="rv-q-cover" src={`/covers/thumb/${b.ref.book}.webp`} alt="" aria-hidden loading="lazy" />
                  <span className="rv-q-tx">
                    <span className="rv-q-ref">{formatRef(b.ref)}</span>
                    <small>{on ? "Up now" : getBook(b.ref.book)?.name ?? ""} · saved {when(b.createdAt)}</small>
                  </span>
                  <span className={`rv-q-st${rv ? "" : " new"}`}>{rv ? <><Check size={12} /> {rv.count}× · {when(rv.at)}</> : "New"}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {queue.length < 4 && (
          <div className="rv-tip">
            <span className="rv-tip-ic"><Bookmark size={15} /></span>
            <span>Bookmark more verses in the Reader and they join your queue here.</span>
            <Link to="/read" className="rv-tip-go">Open the Reader <ArrowRight size={13} /></Link>
          </div>
        )}
        <Link className="rv-more" to="/notes?tab=bookmarks"><Bookmark size={14} /> All bookmarks in Notes &amp; Saves <ArrowRight size={14} /></Link>
      </div>
    </section>
  );
}
