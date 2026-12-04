// The narrated-chapter player in the Bible Reader (Scripture Audio): the chapter read word for word by one narrator
// who performs it. Shows the part and verse being heard, lights up that verse in the text, can follow along by
// scrolling, seeks on the real waveform, changes speed, resumes where it was left, plays on into the next recorded
// chapter, and answers the keyboard (Space, ←/→, [ ]) and lock-screen controls. Only appears once the chapter is made.
import { useEffect, useMemo, useRef, useState, type RefObject, type ReactNode } from "react";
import { FastForward, Headphones, Pause, Play, Rewind, SkipForward } from "lucide-react";
import type { Drama } from "@/content/dramas";
import { stopSpeaking } from "@/lib/speech";
import { chapterImage, withThumb } from "@/content/chapter-images";
import { clock, mediaSession, nextSpeed, playerKeys, requestAutoplay, savePosition, savedPosition, takeAutoplay, useBackgroundMusic, backgroundMusicOn, useContinuous, useFollowAlong, useProgressView, useSpeed } from "@/lib/listen";
import { ViewSwitch } from "./ViewSwitch";
import { startBed, stopBed } from "@/lib/bed";
import { adoptBible, handOn, leaveBible, setBible, thumbOf, useBibleOnScreen } from "@/lib/nowPlaying";
import { getBook } from "@/lib/refs";

/** what the waveform needs: Scripture Audio tracks and Cinema manifests both have this shape */
export interface Track { duration: number; scenes: { id: string; title: string; t: number }[]; verses?: { v: number; t: number }[]; peaks?: number[] }
/** the next chapter, for continuous play (offered as autoplay only when it is recorded too) */
export interface NextChapter { label: string; dramaId?: string; go: () => void }

/** `fallback` shows while a chapter's narration isn't recorded yet (its .json isn't in storage), e.g. the device voice card */
export function DramaPlayer({ drama, root, next, fallback }: { drama: Drama; root: RefObject<HTMLElement | null>; next?: NextChapter; fallback?: ReactNode }) {
  const [track, setTrack] = useState<Track | null>(null);
  const [missing, setMissing] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  const follow = useFollowAlong(); // a Reading setting
  const [loading, setLoading] = useState(false);
  const [resumeAt, setResumeAt] = useState(() => savedPosition(drama.id));
  const speed = useSpeed(), continuous = useContinuous(), view = useProgressView();
  const audio = useRef<HTMLAudioElement | null>(null);
  const live = useRef({ next, continuous });
  live.current = { next, continuous };

  useEffect(() => {
    let on = true;
    setMissing(false);
    fetch(`/api/drama/${drama.id}.json`).then((r) => (r.ok ? r.json() : null)).then((t) => { if (!on) return; setTrack(t); setMissing(!t); }).catch(() => { if (on) setMissing(true); });
    return () => { on = false; };
  }, [drama.id]);
  // leaving the chapter: it plays on (shown in the "now playing" bar) only if it was playing and you left the page;
  // switching to Bible Cinema stops it. A player for the same chapter picks up the same audio when you come back.
  const off = useRef<AbortController | null>(null);
  useBibleOnScreen(drama.id);
  useEffect(() => { if (adoptBible(drama.id)) get(); return () => { off.current?.abort(); leaveBible(audio.current); audio.current = null; stopBed(); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // background music (a Reading setting): under the narration while it plays, faded out when it stops
  const music = useBackgroundMusic(), freshBed = useRef(true);
  useEffect(() => { if (playing && music) { startBed(freshBed.current); freshBed.current = false; } else stopBed(); }, [playing, music]);
  useEffect(() => { if (audio.current) audio.current.playbackRate = speed; }, [speed]);

  const scene = useMemo(() => (track ? [...track.scenes].reverse().find((s) => s.t <= at + 0.05) ?? track.scenes[0] : null), [track, at]);
  const verse = useMemo(() => (track?.verses ? [...track.verses].reverse().find((v) => v.t <= at + 0.05) ?? null : null), [track, at]);
  const started = at > 0.2 || playing;

  // light up the verse being heard, and keep it in view when following along
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    el.querySelectorAll(".drama-verse").forEach((x) => x.classList.remove("drama-verse"));
    if (!verse || !started) return;
    const nodes = el.querySelectorAll<HTMLElement>(`[data-v="${verse.v}"]`);
    nodes.forEach((x) => x.classList.add("drama-verse"));
    if (follow && playing) nodes[0]?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [verse, started, follow, playing, root]);
  useEffect(() => () => { root.current?.querySelectorAll(".drama-verse").forEach((x) => x.classList.remove("drama-verse")); }, [root]);

  function get() {
    if (!audio.current) {
      const kept = adoptBible(drama.id);
      const a = kept ?? new Audio(`/api/drama/${drama.id}.mp3`);
      a.preload = "auto";
      a.playbackRate = speed;
      off.current = new AbortController();
      const signal = off.current.signal;
      a.addEventListener("timeupdate", () => { setAt(a.currentTime); if (a.duration) savePosition(drama.id, a.currentTime, a.duration); }, { signal });
      a.addEventListener("play", () => { setPlaying(true); setResumeAt(0); }, { signal });
      a.addEventListener("pause", () => setPlaying(false), { signal });
      a.addEventListener("ended", () => {
        setPlaying(false); setAt(0); a.currentTime = 0; savePosition(drama.id, 0, 1);
        const { next: n, continuous: c } = live.current;
        // the same audio carries on, so phones let it keep sounding (a new player would need a tap)
        if (n?.dramaId && c) { off.current?.abort(); audio.current = null; handOn(a, n.dramaId, `/api/drama/${n.dramaId}.mp3`); requestAutoplay(n.dramaId); n.go(); }
      }, { signal });
      a.addEventListener("waiting", () => setLoading(true), { signal });
      a.addEventListener("playing", () => setLoading(false), { signal });
      audio.current = a;
      if (kept) { setAt(a.currentTime); setPlaying(!a.paused); setResumeAt(0); }
      setBible({ key: drama.id, mode: "scripture", title: drama.title, sub: `${getBook(drama.book)?.name ?? drama.book} ${drama.ch} · Scripture Audio`, art: thumbOf(chapterImage(drama.book, drama.ch) ?? `/covers/${drama.book}.webp`), el: a });
      mediaSession({ title: drama.title, artist: `${drama.narrator.name} · World English Bible`, artwork: chapterImage(drama.book, drama.ch) ?? `/covers/${drama.book}.webp` }, {
        play: () => void a.play(), pause: () => a.pause(), back: () => { a.currentTime = Math.max(0, a.currentTime - 10); }, forward: () => { a.currentTime += 10; },
        next: live.current.next ? () => live.current.next?.go() : undefined,
      });
    }
    return audio.current;
  }
  const play = (a: HTMLAudioElement) => {
    stopSpeaking(); setLoading(a.readyState < 3); void a.play().catch(() => { setLoading(false); stopBed(); });
    // started here, inside the click, because phones only allow sound to start from a tap
    if (backgroundMusicOn()) { startBed(freshBed.current); freshBed.current = false; }
  };
  // continuous play: the previous chapter asked this one to start on its own
  useEffect(() => { if (track && takeAutoplay(drama.id)) play(get()); }, [track]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!track) return missing ? <>{fallback}</> : <DramaSkeleton drama={drama} next={next} />; // not made yet: the ordinary listening card instead

  const toggle = () => { const a = get(); if (a.paused) { if (resumeAt && a.currentTime < 1) a.currentTime = resumeAt; play(a); } else a.pause(); };
  const seek = (t: number) => { const a = get(); a.currentTime = Math.max(0, Math.min(track.duration - 0.1, t)); setAt(a.currentTime); if (a.paused) play(a); };
  const sceneIx = scene ? track.scenes.indexOf(scene) : 0;
  const partBy = (d: number) => { const s = track.scenes[Math.max(0, Math.min(track.scenes.length - 1, sceneIx + d))]; if (s) seek(s.t); };
  const [first, ...rest] = drama.title.split(" ");

  return (
    <section className={`drama${playing ? " is-playing" : ""}`} aria-label={`Narrated chapter: ${drama.title}`}
      onKeyDown={(e) => playerKeys(e, { toggle, seekBy: (d) => seek(at + d), prevPart: () => partBy(-1), nextPart: () => partBy(1) })}>
      <img className={`drama-art${chapterImage(drama.book, drama.ch) ? " own" : ""}`} {...withThumb(chapterImage(drama.book, drama.ch) ?? `/covers/${drama.book}.webp`)} alt="" aria-hidden />
      <div className="drama-shade" aria-hidden />
      <div className="drama-glow" aria-hidden />
      <div className="drama-head">
        <span className="drama-kicker"><Headphones size={14} /> Narrated chapter</span>
        <h2>{first} <span className="serif">{rest.join(" ")}</span></h2>
        <p>{drama.blurb}</p>
      </div>

      <div className="drama-main">
        <button className="drama-play" onClick={toggle} aria-label={playing ? "Pause" : resumeAt ? `Resume the narration at ${clock(resumeAt)}` : "Play the narration"}>
          {loading ? <span className="drama-spin" aria-hidden /> : playing ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" style={{ marginLeft: 3 }} />}
        </button>
        <div className="drama-now" aria-live="polite">
          <b className={started && scene ? undefined : "now-idle"}>{started && scene ? scene.title : `${clock(track.duration)} · ${track.scenes.length} parts`}</b>
          <span>{started && verse ? `Part ${sceneIx + 1} of ${track.scenes.length} · verse ${verse.v}` : resumeAt ? `Resume at ${clock(resumeAt)}` : `Every word, read by ${drama.narrator.name}`}</span>
        </div>
        <div className="drama-eq" aria-hidden><i /><i /><i /><i /><i /></div>
        <div className="drama-skip">
          <button onClick={() => seek(at - 10)} aria-label="Back 10 seconds"><Rewind size={16} /></button>
          <button onClick={() => seek(at + 10)} aria-label="Forward 10 seconds"><FastForward size={16} /></button>
          <button className="drama-speed" onClick={() => nextSpeed(speed)} aria-label={`Playback speed ${speed} times. Change speed`} title="Playback speed">{speed}×</button>
        </div>
      </div>

      {view === "bars" && track.verses?.length ? <VerseBars track={track} at={at} started={started} onSeek={seek} />
        : <Wave track={track} at={at} started={started} onSeek={seek} describe={(t) => { const v = track.verses ? [...track.verses].reverse().find((x) => x.t <= t + 0.05) : null; return v ? ` · verse ${v.v}` : null; }} />}

      <div className="drama-foot">
        <span className="drama-cast">Read by {drama.narrator.name} · World English Bible, word for word</span>
        <span className="drama-opts">
          <ViewSwitch />
          {next && !next.dramaId && <button className="drama-next" onClick={next.go}><SkipForward size={13} /> {next.label}</button>}
        </span>
      </div>
    </section>
  );
}

/** While a chapter's recording is looked up: the player's own layout with shimmering placeholders, so nothing jumps
 *  when it arrives (the title and blurb are text-shaped bars of the chapter's own wording). */
function DramaSkeleton({ drama, next }: { drama: Drama; next?: NextChapter }) {
  const [first, ...rest] = drama.title.split(" ");
  const art = chapterImage(drama.book, drama.ch);
  return (
    <section className="drama is-loading" aria-busy="true" aria-label="Loading Scripture Audio">
      <img className={`drama-art${art ? " own" : ""}`} src={art ?? `/covers/${drama.book}.webp`} alt="" aria-hidden />
      <div className="drama-shade" aria-hidden />
      <div className="drama-glow" aria-hidden />
      <div className="drama-head" aria-hidden>
        <span className="drama-kicker"><Headphones size={14} /> Narrated chapter · Loading…</span>
        <h2><span className="sk-text">{first} <span className="serif">{rest.join(" ")}</span></span></h2>
        <p><span className="sk-text">{drama.blurb}</span></p>
      </div>
      <SkeletonControls />
      <div className="drama-foot" aria-hidden>
        <span className="drama-cast">Read by {drama.narrator.name} · World English Bible, word for word</span>
        <span className="drama-opts">
          <ViewSwitch />
          {next && !next.dramaId && <span className="drama-next"><SkipForward size={13} /> {next.label}</span>}
        </span>
      </div>
    </section>
  );
}
const SK_WAVE = Array.from({ length: 120 }, (_, i) => 0.3 + 0.3 * Math.abs(Math.sin(i * 0.7)) + 0.15 * Math.abs(Math.sin(i * 0.23)));
/** the middle of a loading player (both Scripture Audio and Bible Cinema): play button, what's playing, the controls
 *  and a dim waveform with its time row */
export function SkeletonControls() {
  return (
    <>
      <div className="drama-main" aria-hidden>
        <span className="drama-play sk" />
        <div className="drama-now"><b><i className="sk sk-line" style={{ width: "34%" }} /></b><span><i className="sk sk-line" style={{ width: "52%" }} /></span></div>
        <div className="drama-skip"><i className="sk sk-round" /><i className="sk sk-round" /><i className="sk sk-round sk-speed" /></div>
      </div>
      <div className="dw" aria-hidden>
        <div className="dw-wave sk-wave"><div className="dw-bars">{SK_WAVE.map((p, i) => <i key={i} style={{ height: `${p * 100}%` }} />)}</div></div>
        <div className="drama-times"><i className="sk sk-line" style={{ width: 30 }} /><i className="sk sk-line" style={{ width: 36 }} /></div>
      </div>
      {/* the scene chips' row, so the card keeps its height when the real one arrives (CLS, F15) */}
      <div className="drama-foot sk-foot" aria-hidden><i className="sk sk-chip" /><i className="sk sk-chip" /><i className="sk sk-chip" /></div>
    </>
  );
}

/** The progress bar: the recording's real waveform, filling as it plays; part markers you can hover;
 *  click or drag anywhere to move; the time under the pointer is shown while hovering. */
export function Wave({ track, at, started, onSeek, describe }: { track: Track; at: number; started: boolean; onSeek: (t: number) => void; describe?: (t: number) => React.ReactNode }) {
  const [hover, setHover] = useState<number | null>(null);
  const [drag, setDrag] = useState(false);
  // as many bars as fit the width (about one per 3 px), so the bars never overflow and the fill stays under the playhead
  const box = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(160);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setFit(Math.max(40, Math.floor(el.clientWidth / 3.2))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const source = track.peaks?.length ? track.peaks : Array.from({ length: 120 }, (_, i) => 0.35 + 0.25 * Math.abs(Math.sin(i * 0.7)));
  const peaks = useMemo(() => {
    if (source.length <= fit) return source;
    return Array.from({ length: fit }, (_, b) => { const a = Math.floor((b * source.length) / fit), z = Math.max(a + 1, Math.floor(((b + 1) * source.length) / fit)); return Math.max(...source.slice(a, z)); });
  }, [source, fit]);
  const frac = Math.min(1, at / track.duration);
  const timeAt = (e: React.PointerEvent<HTMLDivElement>) => { const r = e.currentTarget.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * track.duration; };
  const part = (t: number) => [...track.scenes].reverse().find((s) => s.t <= t + 0.05) ?? track.scenes[0];
  const shown = hover ?? (drag ? at : null);
  return (
    <div className="dw">
      <div ref={box} className="dw-wave" role="slider" tabIndex={0} aria-label="Position" aria-valuemin={0} aria-valuemax={Math.round(track.duration)} aria-valuenow={Math.round(at)} aria-valuetext={`${clock(at)} of ${clock(track.duration)}`}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setDrag(true); onSeek(timeAt(e)); }}
        onPointerMove={(e) => { const t = timeAt(e); setHover(t); if (drag) onSeek(t); }}
        onPointerUp={() => setDrag(false)} onPointerLeave={() => { setHover(null); }}
        onKeyDown={(e) => { if (e.key === "ArrowRight") { e.preventDefault(); onSeek(at + 5); } if (e.key === "ArrowLeft") { e.preventDefault(); onSeek(at - 5); } }}>
        <div className="dw-bars" aria-hidden>
          {peaks.map((p, i) => <i key={i} className={(i + 0.5) / peaks.length <= frac ? "on" : ""} style={{ height: `${Math.max(10, p * 100)}%` }} />)}
        </div>
        {track.scenes.slice(1).map((s) => <span key={s.id} className="dw-mark" style={{ left: `${(s.t / track.duration) * 100}%` }} />)}
        <span className="dw-head" style={{ left: `${frac * 100}%`, opacity: started || at > 0 ? 1 : 0 }} />
        {shown !== null && (
          <span className="dw-tip" style={{ left: `${(shown / track.duration) * 100}%` }}><b>{clock(shown)}</b> {part(shown)?.title}{describe?.(shown)}</span>
        )}
      </div>
      <div className="drama-times"><span>{clock(at)}</span><span>−{clock(Math.max(0, track.duration - at))}</span></div>
    </div>
  );
}

/** One bar per verse (height by how long it takes to read): lights up as it plays; hover shows the verse and its part;
 *  click plays from that verse. The other style of the progress bar (see ViewSwitch). */
function VerseBars({ track, at, started, onSeek }: { track: Track; at: number; started: boolean; onSeek: (t: number) => void }) {
  const [hover, setHover] = useState<number | null>(null);
  const vs = track.verses!;
  const len = (i: number) => (vs[i + 1]?.t ?? track.duration) - vs[i].t;
  const longest = Math.max(1, ...vs.map((_, i) => len(i)));
  const cur = vs.findLastIndex((x) => x.t <= at + 0.05);
  const part = (t: number) => [...track.scenes].reverse().find((s) => s.t <= t + 0.05) ?? track.scenes[0];
  return (
    <div className="dw">
      <div className="dw-wave dw-verses" role="group" aria-label="Verses" onPointerLeave={() => setHover(null)}>
        <div className={`dw-bars${vs.length > 80 ? " dense" : ""}`}>
          {vs.map((x, i) => (
            <i key={x.v} className={started && i <= cur ? "on" : ""} style={{ height: `${Math.max(18, Math.sqrt(len(i) / longest) * 100)}%` }}
              onPointerEnter={() => setHover(i)} onClick={() => onSeek(x.t)} role="button" tabIndex={-1} aria-label={`Play from verse ${x.v}`} />
          ))}
        </div>
        {hover !== null && <span className="dw-tip" style={{ left: `${((hover + 0.5) / vs.length) * 100}%` }}><b>Verse {vs[hover].v}</b> {part(vs[hover].t)?.title}</span>}
      </div>
      <div className="drama-times"><span>{started && cur >= 0 ? `Verse ${vs[cur].v}` : clock(at)}</span><span>−{clock(Math.max(0, track.duration - at))}</span></div>
    </div>
  );
}
