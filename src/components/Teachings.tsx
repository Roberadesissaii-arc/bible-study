// The Teachings view on the Study Plans page: one card per teaching, built on the layout preview the owner chose —
// the painting with a "Teaching" chip, the title and a one-line summary, the passages on one row (two, then "+N more"),
// and a player with the recording's real waveform. Audio only (owner, 30 Nov 2026): no extra buttons or panels. Only one teaching plays at a time. A teaching is labelled as teaching, with who reads it (an AI voice, or the teacher in their own voice).
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { BookOpen, ChevronDown, ChevronRight, Clock, Eye, GraduationCap, Lock, Pause, Play, Podcast } from "lucide-react";
import { PODCAST_EPISODES, PODCAST_SHOWS, TEACHINGS, type PodcastEpisode, type Teaching } from "@/content/teachings";
import { isOpenNow, opensAt, serverNow, useServerNow, whenScheduleKnown } from "@/lib/serverClock";
import { formatRef, getBook, refToPath, type Ref } from "@/lib/refs";
import { clock } from "@/lib/listen";
import { ShelfFilters, testamentOf, type Testament } from "./ShelfFilters";
import { narrateRecording, seekTo, useNarration, useNarrationOnScreen } from "./Narrate";
import { formatViews } from "@/lib/planViews";
import { recordTeachingView, useTeachingViews } from "@/lib/teachingViews";

export function TeachingList() {
  const [testament, setTestament] = useState<Testament>("all");
  const [book, setBook] = useState("all");
  const views = useTeachingViews();
  // the server's clock, not the device's (audit F05)
  const { now } = useServerNow();
  // newest first; the newest of all is marked New. Scheduled teachings (teaching-schedule.ts) that haven't opened are
  // left out, except the next one to open, which shows first as a locked card with its opening time.
  const open = TEACHINGS.filter((t) => isOpenNow(t.id, now)).sort((a, b) => Date.parse(b.published) - Date.parse(a.published));
  const next = TEACHINGS.filter((t) => !isOpenNow(t.id, now)).sort((a, b) => Date.parse(a.published) - Date.parse(b.published))[0];
  const newest = open[0]?.id;
  const fits = (t: Teaching) => (book === "all" || t.refs[0].book === book) && (testament === "all" || testamentOf(t.refs[0].book) === testament);
  const shown = open.filter(fits);
  const teaser = next && fits(next) ? next : null;
  return (
    <>
      <ShelfFilters noun={["teaching", "teachings"]} books={open.map((t) => t.refs[0].book)} testament={testament} setTestament={setTestament} book={book} setBook={setBook} shown={shown.length} />
      {shown.length || teaser ? (
        <section className="tc-list" aria-label="Teachings">
          {teaser && <LockedCard t={teaser} now={now} views={views[teaser.id] ?? 0} />}
          {shown.map((t) => <TeachingCard key={t.id} t={t} isNew={t.id === newest} views={views[t.id] ?? 0} />)}
        </section>
      ) : (
        <div className="empty pl-empty"><h3>No teachings here yet</h3><p>Nothing matches these filters.</p><button className="btn" onClick={() => { setTestament("all"); setBook("all"); }}>Show all teachings</button></div>
      )}
    </>
  );
}

// A teaching plays through the app's shared player (the one plan introductions and people's stories use), so it keeps
// playing when you leave the page and shows in the "now playing" bar at the bottom; starting it pauses anything else.
// A podcast episode uses the same card (the layout preview the owner chose): "Episode N" in place of "Teaching", and no
// view count yet (counts exist for teachings only).
function TeachingCard({ t, isNew, views }: { t: Teaching | PodcastEpisode; isNew: boolean; views?: number }) {
  const ep = t.kind === "podcast";
  const id = `${ep ? "podcast" : "teaching"}-${t.id}`;
  const s = useNarration();
  useNarrationOnScreen(id); // while this card is on the page, the bar leaves it to the card
  const mine = s.id === id && s.status !== "idle";
  const playing = mine && s.status === "playing";
  const at = mine ? s.t : 0;
  // the browser keeps a teaching for a day, so a re-made recording (a new length) gets a new address
  const sub = ep ? `Podcast · ${PODCAST_SHOWS.find((x) => x.id === t.showId)?.title ?? "Episode"} · Episode ${t.episode}` : `Teaching · ${t.speakers.map((p) => p.name).join(", ")}`;
  // why it can't play, when it can't: not open yet (by the server's clock), or the recording didn't load
  const [notYet, setNotYet] = useState<string | null>(null);
  const failed = s.failed === id;
  const start = async () => {
    // a scheduled teaching: wait for the server's clock before deciding, never the device's
    if (!ep && opensAt(t.id)) {
      await whenScheduleKnown();
      if (!isOpenNow(t.id)) { const o = opensLabel(Date.parse(opensAt(t.id)!), serverNow()); setNotYet(`Not open yet. It opens ${o.when} at ${o.time}.`); return; }
    }
    setNotYet(null);
    // a view counts only once the audio has really started
    return narrateRecording(id, `/api/${ep ? "podcast" : "teaching"}/${t.id}.mp3?v=${t.seconds}`, t.seconds, { title: t.title, sub, art: t.image ? thumbOf(t.image) : undefined }, ep ? undefined : () => void recordTeachingView(t.id));
  };
  const toggle = () => { void start(); };
  // a seek before it has started is kept and applied once it plays
  const pending = useRef<number | null>(null);
  const seek = (f: number) => {
    const time = Math.max(0, Math.min(t.seconds - 0.1, f * t.seconds));
    if (mine && s.status !== "loading") { seekTo(time); if (!playing) void start(); return; }
    pending.current = time;
    if (!mine) void start().then(() => { if (pending.current !== null) { seekTo(pending.current); pending.current = null; } });
  };
  const frac = Math.min(1, at / t.seconds);
  // as in the Reader's player: the time under the pointer while hovering, and drag to move
  const [hover, setHover] = useState<number | null>(null);
  const [drag, setDrag] = useState(false);
  const fracAt = (e: React.PointerEvent<HTMLDivElement>) => { const r = e.currentTarget.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); };
  const tip = hover ?? (drag ? frac : null);
  const peaks = t.peaks ?? Array.from({ length: 60 }, () => 0.5);
  const shown = t.refs.slice(0, 2), more = t.refs.slice(2);
  return (
    <article className={`tc-card${playing ? " is-playing" : ""}`} aria-labelledby={`tc-${t.id}`}>
      <div className="tc-art">
        {t.image && <img src={t.image} srcSet={`${thumbOf(t.image)} 800w, ${t.image} 1280w`} sizes="(max-width: 640px) 100vw, (max-width: 1023px) 50vw, (max-width: 1279px) 33vw, 320px" alt="" decoding="async" />}
        <span className="tc-kind">{ep ? <><Podcast size={12} /> Episode {t.episode}</> : <><GraduationCap size={12} /> Teaching</>}</span>
        {isNew && <span className="tc-new">New</span>}
        {/* how many people have played it (each person once), as plan cards show how often they were opened */}
        {views !== undefined && <span className="tc-views" title={`Played by ${views} ${views === 1 ? "person" : "people"}`} aria-label={`${views} ${views === 1 ? "view" : "views"}`}><Eye size={12} aria-hidden /> {formatViews(views)}</span>}
      </div>
      <div className="tc-body">
        <h3 id={`tc-${t.id}`}>{t.title}</h3>
        <p className="tc-blurb" title={t.blurb}>{t.blurb}</p>
        {/* the passages on one row: at most two, then "+N more" */}
        <div className="tc-chips">
          {shown.map((r) => <Link key={formatRef(r)} className="tc-chip link" to={refToPath(r)} title={`Read ${formatRef(r)}`}><BookOpen size={12} /> {formatRef(r)}</Link>)}
          {more.length > 0 && <MorePassages refs={t.refs} more={more.length} />}
        </div>
        <div className="tc-player">
          <button className="tc-play" onClick={toggle} aria-label={playing ? `Pause ${t.title}` : `Play ${t.title}`}>{playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" style={{ marginLeft: 2 }} />}</button>
          <div className="tc-wave" role="slider" tabIndex={0} aria-label="Position" aria-valuemin={0} aria-valuemax={Math.round(t.seconds)} aria-valuenow={Math.round(at)} aria-valuetext={`${clock(at)} of ${clock(t.seconds)}`}
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setDrag(true); seek(fracAt(e)); }}
            onPointerMove={(e) => { const f = fracAt(e); setHover(f); if (drag) seek(f); }}
            onPointerUp={() => setDrag(false)} onPointerCancel={() => setDrag(false)} onPointerLeave={() => setHover(null)}
            onKeyDown={(e) => { if (e.key === "ArrowRight") { e.preventDefault(); seek((at + 10) / t.seconds); } if (e.key === "ArrowLeft") { e.preventDefault(); seek((at - 10) / t.seconds); } }}>
            {peaks.map((p, i) => <i key={i} className={(i + 0.5) / peaks.length <= frac ? "on" : hover !== null && (i + 0.5) / peaks.length <= hover ? "near" : ""} style={{ height: `${Math.round(p * 100)}%` }} />)}
            <span className="tc-head" style={{ left: `${frac * 100}%`, opacity: playing || at > 0 ? 1 : 0 }} aria-hidden />
            {tip !== null && <span className="tc-tip" style={{ left: `${tip * 100}%` }} aria-hidden><b>{clock(tip * t.seconds)}</b> / {clock(t.seconds)}</span>}
          </div>
          <span className="tc-time"><Clock size={11} aria-hidden /> {at > 0 ? clock(at) : clock(t.seconds)}</span>
        </div>
        {(notYet || failed) && <p className="tc-error" role="alert">{notYet ?? "Couldn’t play this teaching. Check your connection and try again."}</p>}
        <p className="tc-notice">{t.notice}</p>
      </div>

    </article>
  );
}

/** "+N more": hovering (or tapping, or Enter) opens a list of every passage in the teaching, each one opening the Reader.
 *  The card clips its content, so the list is drawn over the page, under the chip (or above it near the bottom). */
function MorePassages({ refs, more }: { refs: Ref[]; more: number }) {
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const [pos, setPos] = useState<{ left: number; top: number; up: boolean; maxH: number } | null>(null);
  const [end, setEnd] = useState(true);   // the list is scrolled to its end (no fade at the bottom)
  const W = 264;
  const place = () => {
    const r = btn.current?.getBoundingClientRect();
    if (!r) return;
    // on phones the bottom menu bar floats over the page: the list stays above it
    const bar = document.querySelector(".tabbar")?.getBoundingClientRect();
    const floor = bar && bar.height > 0 ? bar.top : window.innerHeight;
    const below = floor - r.bottom - 16, above = r.top - 16;
    const need = Math.min(320, 44 + refs.length * 44);   // the whole list, up to its cap
    const up = below < need && above > below;
    setPos({ left: Math.max(12, Math.min(window.innerWidth - W - 12, r.left)), top: up ? window.innerHeight - r.top + 8 : r.bottom + 8, up, maxH: Math.min(320, up ? above : below) });
  };
  const open = (delay = 0) => { window.clearTimeout(timer.current); timer.current = window.setTimeout(place, delay); };
  const close = (delay = 0) => { window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setPos(null), delay); };
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (!pos) return;
    const onDown = (e: PointerEvent) => { if (!pop.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) setPos(null); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setPos(null); btn.current?.focus(); } };
    const onScroll = (e: Event) => { if (!pop.current?.contains(e.target as Node)) setPos(null); };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); window.removeEventListener("scroll", onScroll, true); window.removeEventListener("resize", onScroll); };
  }, [pos]);
  return (
    <>
      <button ref={btn} type="button" className={`tc-chip tc-more${pos ? " on" : ""}`} aria-haspopup="menu" aria-expanded={!!pos}
        onPointerEnter={(e) => { if (e.pointerType === "mouse") open(120); }} onPointerLeave={(e) => { if (e.pointerType === "mouse") close(200); }}
        onClick={() => (pos ? close() : open())}>
        +{more} more <ChevronDown size={12} aria-hidden />
      </button>
      {pos && createPortal(
        <div ref={pop} role="menu" className={`tc-more-pop${pos.up ? " up" : ""}`} style={pos.up ? { left: pos.left, bottom: pos.top, width: W } : { left: pos.left, top: pos.top, width: W }}
          onPointerEnter={() => window.clearTimeout(timer.current)} onPointerLeave={(e) => { if (e.pointerType === "mouse") close(200); }}>
          <div className="tc-more-head">{refs.length} passages</div>
          <div className={`tc-more-list${end ? "" : " more-below"}`} style={{ maxHeight: pos.maxH - 40 }}
            ref={(el) => { if (el) setEnd(el.scrollHeight - el.scrollTop - el.clientHeight < 4); }}
            onScroll={(e) => { const el = e.currentTarget; setEnd(el.scrollHeight - el.scrollTop - el.clientHeight < 4); }}>
            {refs.map((r) => (
              <Link key={formatRef(r)} role="menuitem" className="tc-more-item" to={refToPath(r)} onClick={() => setPos(null)}>
                <img src={`/covers/thumb/${r.book}.webp`} alt="" loading="lazy" />
                <span><b>{formatRef(r)}</b><em>{getBook(r.book)?.name}</em></span>
                <ChevronRight size={14} aria-hidden />
              </Link>
            ))}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}


const DAY = 86_400_000;
/** "today at 6:00 AM", "tomorrow at 6:00 AM", "on Monday at 6:00 AM" or "on 14 Dec at 6:00 AM", in the reader's own time */
function opensLabel(at: number, now: number) {
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const days = Math.round((day(new Date(at)) - day(new Date(now))) / DAY);
  const time = new Date(at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  const when = days <= 0 ? "today" : days === 1 ? "tomorrow"
    : days < 7 ? `on ${new Date(at).toLocaleDateString(undefined, { weekday: "long" })}`
    : `on ${new Date(at).toLocaleDateString(undefined, { day: "numeric", month: "short" })}`;
  return { when, time };
}
/** "in 6 h 55 min", "in 12 min", "in 2 days" */
function untilLabel(ms: number) {
  const min = Math.max(1, Math.ceil(ms / 60_000));
  if (min < 60) return `in ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 48) return `in ${h} h${min % 60 ? ` ${min % 60} min` : ""}`;
  return `in ${Math.round(ms / DAY)} days`;
}

/** The next scheduled teaching, shown before it opens: its picture dimmed behind a lock, its title and passages, and when
 *  it opens instead of the player. It can't be played until then (the server refuses its audio too). */
function LockedCard({ t, now, views }: { t: Teaching; now: number; views: number }) {
  const at = Date.parse(opensAt(t.id) ?? t.published);
  const { when, time } = opensLabel(at, now);
  const shown = t.refs.slice(0, 2), more = t.refs.slice(2);
  const title = `Opens ${when}`;
  return (
    <article className="tc-card is-locked" aria-labelledby={`tc-${t.id}`}>
      <div className="tc-art">
        {t.image && <img src={thumbOf(t.image)} alt="" decoding="async" />}
        <span className="tc-kind"><GraduationCap size={12} /> Teaching</span>
        <span className="tc-soon"><Clock size={12} aria-hidden /> {title}</span>
        <span className="tc-lock" aria-hidden><Lock size={22} /></span>
        <span className="tc-views" title={`Played by ${views} ${views === 1 ? "person" : "people"}`} aria-label={`${views} ${views === 1 ? "view" : "views"}`}><Eye size={12} aria-hidden /> {formatViews(views)}</span>
      </div>
      <div className="tc-body">
        <h3 id={`tc-${t.id}`}>{t.title}</h3>
        <p className="tc-blurb" title={t.blurb}>{t.blurb}</p>
        <div className="tc-chips">
          {shown.map((r) => <Link key={formatRef(r)} className="tc-chip link" to={refToPath(r)} title={`Read ${formatRef(r)}`}><BookOpen size={12} /> {formatRef(r)}</Link>)}
          {more.length > 0 && <MorePassages refs={t.refs} more={more.length} />}
        </div>
        {/* the player as it will be, locked: the pink button with a lock, the waveform greyed out, the length */}
        <div className="tc-player tc-locked" role="img" aria-label={`Locked. ${title} at ${time}, ${untilLabel(at - now)}.`} title={`${title} at ${time} · ${untilLabel(at - now)}`}>
          <span className="tc-play is-locked" aria-hidden><Lock size={16} /></span>
          <span className="tc-wave is-locked" aria-hidden>{(t.peaks ?? Array.from({ length: 60 }, () => 0.5)).map((p, i) => <i key={i} style={{ height: `${Math.round(p * 100)}%` }} />)}</span>
          <span className="tc-time" aria-hidden><Clock size={11} /> {clock(t.seconds)}</span>
        </div>
        <p className="tc-notice">{t.notice}</p>
      </div>
    </article>
  );
}

/** the small copy of a picture: every picture folder keeps one under thumb/ */
const thumbOf = (image: string) => image.replace(/\/([^/]+)$/, "/thumb/$1");

/** The Podcasts view: every episode, newest first, on the same cards and filters as the teachings. */
export function PodcastList() {
  const [testament, setTestament] = useState<Testament>("all");
  const [book, setBook] = useState("all");
  const sorted = [...PODCAST_EPISODES].sort((a, b) => Date.parse(b.published) - Date.parse(a.published));
  const newest = sorted[0]?.id;
  const shown = sorted.filter((t) => (book === "all" || t.refs[0].book === book) && (testament === "all" || testamentOf(t.refs[0].book) === testament));
  return (
    <>
      <ShelfFilters noun={["episode", "episodes"]} books={sorted.map((t) => t.refs[0].book)} testament={testament} setTestament={setTestament} book={book} setBook={setBook} shown={shown.length} />
      {shown.length ? (
        <section className="tc-list" aria-label="Podcast episodes">
          {shown.map((t) => <TeachingCard key={t.id} t={t} isNew={t.id === newest} />)}
        </section>
      ) : (
        <div className="empty pl-empty"><h3>No episodes here yet</h3><p>Nothing matches these filters.</p><button className="btn" onClick={() => { setTestament("all"); setBook("all"); }}>Show all episodes</button></div>
      )}
    </>
  );
}
