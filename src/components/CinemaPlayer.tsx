// Bible Cinema in the Reader: a dramatized episode, never presented as the Bible text. The card always shows the
// adaptation disclaimer; it follows scenes and their source passages (the verses of the current scene are lightly
// marked in the text), never fabricated word-for-word verse sync. Plays only what exists: a published episode, or on
// this computer a local preview for the owner's review. Opening an episode never generates anything.
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Clapperboard, FastForward, ListVideo, Pause, Play, Rewind } from "lucide-react";
import { getCharacter } from "@/content/characters";
import { NameLink } from "./NameLink";
import { ViewSwitch } from "./ViewSwitch";
import { portraitOf, voiceEntry } from "@/content/cast";
import { chapterImage } from "@/content/chapter-images";
import { CREDITS } from "@/content/media-holds";
import type { CinemaManifest, Episode } from "@/content/cinema/types";
import { stopSpeaking } from "@/lib/speech";
import { getBook } from "@/lib/refs";
import { clock, mediaSession, nextSpeed, playerKeys, requestAutoplay, savePosition, savedPosition, takeAutoplay, useContinuous, useProgressView, useSpeed } from "@/lib/listen";
import { SkeletonControls, Wave } from "./DramaPlayer";
import { adoptBible, handOn, leaveBible, setBible, thumbOf, useBibleOnScreen } from "@/lib/nowPlaying";

type Source = { manifest: CinemaManifest; audio: string; label?: string };

/** what can be played for this episode: the published version; on the dev server also a local preview */
async function findSource(ep: Episode): Promise<Source | null> {
  const tries: [string, string, string?][] = [[`/api/cinema/${ep.id}/manifest.json`, `/api/cinema/${ep.id}/episode.mp3`]];
  if (import.meta.env.DEV) {
    tries.push([`/api/cinema/preview/${ep.id}/manifest.json`, `/api/cinema/preview/${ep.id}/episode.mp3`, "Preview of the latest local render — not published"]);
    tries.push([`/api/cinema/preview/${ep.id}-REF/manifest.json`, `/api/cinema/preview/${ep.id}-REF/episode.mp3`, "Preview: the reference remix of the rooftop scene — not published"]);
  }
  for (const [m, a, label] of tries) {
    const r = await fetch(m).catch(() => null);
    const j = r?.ok ? ((await r.json().catch(() => null)) as (CinemaManifest & { available?: boolean }) | null) : null;
    // the version in the address, so a newly published version is never played from the browser's cached copy of the last one
    if (j && j.available !== false && j.scenes?.length) return { manifest: j, audio: j.version ? `${a}?v=${j.version}` : a, label };
  }
  return null;
}

/** verse numbers of a scene's passage, e.g. "JOS 2:8-14" in chapter 2 → 8…14 */
const versesOf = (ref: string, ch: number): [number, number] | null => {
  const m = /:(\d+)(?:-(\d+))?$/.exec(ref);
  return m && ref.includes(` ${ch}:`) ? [Number(m[1]), Number(m[2] ?? m[1])] : null;
};

/** `next`: the next chapter's episode, for "Next chapter" (a Reading setting) */
export function CinemaPanel({ ep, book, ch, root, next }: { ep: Episode; book: string; ch: number; root: RefObject<HTMLElement | null>; next?: { id: string; go: () => void } }) {
  const [src, setSrc] = useState<Source | null | undefined>(undefined);
  useEffect(() => { let on = true; setSrc(undefined); void findSource(ep).then((s) => on && setSrc(s)); return () => { on = false; }; }, [ep]);
  const art = chapterImage(book, ch) ?? `/covers/${book}.webp`;
  if (src === undefined) return <CinemaSkeleton ep={ep} art={art} />;
  if (!src) return <CinemaUnavailable ep={ep} art={art} />;
  return <CinemaPlayer key={src.audio} source={src} ep={ep} art={art} ch={ch} root={root} next={next} />;
}

/** While the episode is looked up: the player's own layout with shimmering placeholders, so nothing jumps when it
 *  arrives. The title and synopsis are text-shaped bars drawn from the episode's own wording, so they take its lines. */
function CinemaSkeleton({ ep, art }: { ep: Episode; art: string }) {
  const [first, ...rest] = ep.title.split(" ");
  return (
    <section className="drama cinema is-loading" aria-busy="true" aria-label="Loading Bible Cinema">
      <img className="drama-art own" src={art} alt="" aria-hidden />
      <div className="drama-shade" aria-hidden />
      <div className="drama-glow" aria-hidden />
      <div className="drama-head" aria-hidden>
        <span className="drama-kicker"><Clapperboard size={14} /> {ep.kind === "trailer" ? "The Big Picture" : "Bible Cinema"} · Loading…</span>
        <h2><span className="sk-text">{first} <span className="serif">{rest.join(" ")}</span></span></h2>
        <p><span className="sk-text">{ep.synopsis}</span></p>
      </div>
      <SkeletonControls />
      <div className="drama-foot cinema-foot" aria-hidden>
        <span className="cinema-foot-left">
          <span className="cinema-cast"><i className="cinema-actor sk" style={{ width: 92 }} /><i className="cinema-actor sk sk-2" style={{ width: 84 }} /><i className="cinema-actor sk" style={{ width: 104 }} /></span>
          <span className="cinema-scenes"><i className="drama-next sk" style={{ width: 82 }} /></span>
        </span>
        <ViewSwitch />
      </div>
    </section>
  );
}

function CinemaUnavailable({ ep, art }: { ep: Episode; art: string }) {
  const [first, ...rest] = ep.title.split(" ");
  return (
    <section className="drama cinema is-unavailable" aria-label={`Bible Cinema: ${ep.title} — not available yet`}>
      <img className="drama-art own" src={art} alt="" aria-hidden />
      <div className="drama-shade" aria-hidden />
      <div className="drama-glow" aria-hidden />
      <div className="drama-head">
        <span className="drama-kicker"><Clapperboard size={14} /> Bible Cinema · in production</span>
        <h2>{first} <span className="serif">{rest.join(" ")}</span></h2>
        <p>{ep.synopsis}</p>
      </div>
      <p className="cinema-state">Not available to listen to yet. The script is in review; the episode will appear here once it has been produced and approved.</p>
    </section>
  );
}

export function NotProduced({ bookName, ch }: { bookName: string; ch: number }) {
  return (
    <section className="drama cinema is-unavailable is-empty" aria-label="Bible Cinema — not produced">
      <div className="drama-glow" aria-hidden />
      <div className="drama-head">
        <span className="drama-kicker"><Clapperboard size={14} /> Bible Cinema</span>
        <h2>Not <span className="serif">produced yet</span></h2>
        <p>Bible Cinema dramatizes the stories of Scripture one episode at a time. There is no episode for {bookName} {ch} yet — Scripture Audio reads this chapter word for word.</p>
      </div>
    </section>
  );
}

function CinemaPlayer({ source, ep, art, ch, root, next }: { source: Source; ep: Episode; art: string; ch: number; root: RefObject<HTMLElement | null>; next?: { id: string; go: () => void } }) {
  const trailer = ep.kind === "trailer", bookName = getBook(ep.refs[0]?.split(" ")[0] ?? "")?.name ?? "";
  const m = source.manifest;
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [castOpen, setCastOpen] = useState(false);
  const view = useProgressView();
  const [list, setList] = useState(false);
  const [resumeAt, setResumeAt] = useState(() => savedPosition(`cinema:${m.id}`));
  const speed = useSpeed();
  const audio = useRef<HTMLAudioElement | null>(null);
  // plays on after you leave the page (the "now playing" bar shows it); a player for the same episode picks it up again
  const key = `cinema:${m.id}`, off = useRef<AbortController | null>(null);
  useBibleOnScreen(key);
  useEffect(() => { if (adoptBible(key)) get(); return () => { off.current?.abort(); leaveBible(audio.current); audio.current = null; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (audio.current) audio.current.playbackRate = speed; }, [speed]);
  // "Next chapter" (a Reading setting): when the episode ends, the next chapter's episode plays on, if it is published
  const continuous = useContinuous(), live = useRef({ next, continuous });
  live.current = { next, continuous };
  function playOn(a: HTMLAudioElement) {
    const { next: n, continuous: c } = live.current;
    if (!n || !c) return;
    void fetch(`/api/cinema/${n.id}/manifest.json`).then((r) => (r.ok ? r.json() : null)).then((j: { available?: boolean; scenes?: unknown[]; version?: number } | null) => {
      if (!j || j.available === false || !j.scenes?.length) return;
      // the same audio carries on to the next episode, so phones let it keep sounding (a new player would need a tap)
      if (audio.current === a) { off.current?.abort(); audio.current = null; }
      handOn(a, `cinema:${n.id}`, `/api/cinema/${n.id}/episode.mp3${j.version ? `?v=${j.version}` : ""}`);
      requestAutoplay(`cinema:${n.id}`); n.go();
    }).catch(() => {});
  }

  const sceneIx = useMemo(() => Math.max(0, m.scenes.findLastIndex((s) => s.t <= at + 0.05)), [m, at]);
  const scene = m.scenes[sceneIx];
  const started = at > 0.2 || playing;

  // lightly mark the verses the current scene comes from (a source range, not the words being heard)
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    el.querySelectorAll(".cinema-range").forEach((x) => x.classList.remove("cinema-range"));
    const r = started && scene ? versesOf(scene.ref, ch) : null;
    if (r) for (let v = r[0]; v <= r[1]; v++) el.querySelectorAll(`[data-v="${v}"]`).forEach((x) => x.classList.add("cinema-range"));
    return () => el.querySelectorAll(".cinema-range").forEach((x) => x.classList.remove("cinema-range"));
  }, [scene, started, ch, root]);

  function get() {
    if (!audio.current) {
      const kept = adoptBible(key);
      const a = kept ?? new Audio(source.audio);
      a.preload = "auto"; a.playbackRate = speed;
      off.current = new AbortController();
      const signal = off.current.signal;
      a.addEventListener("timeupdate", () => { setAt(a.currentTime); if (a.duration) savePosition(key, a.currentTime, a.duration); }, { signal });
      a.addEventListener("play", () => { setPlaying(true); setResumeAt(0); }, { signal });
      a.addEventListener("pause", () => setPlaying(false), { signal });
      a.addEventListener("ended", () => { setPlaying(false); setAt(0); a.currentTime = 0; savePosition(key, 0, 1); playOn(a); }, { signal });
      a.addEventListener("waiting", () => setLoading(true), { signal });
      a.addEventListener("playing", () => { setLoading(false); setError(false); }, { signal });
      a.addEventListener("error", () => { setLoading(false); setError(true); }, { signal });
      audio.current = a;
      if (kept) { setAt(a.currentTime); setPlaying(!a.paused); setResumeAt(0); }
      setBible({ key, mode: trailer ? "trailer" : "cinema", title: m.title, sub: `${trailer ? bookName : `${bookName} ${ch}`} · ${trailer ? "The Big Picture" : "Bible Cinema"}`, art: thumbOf(art), el: a });
      mediaSession({ title: m.title, artist: "Bible Cinema · dramatized adaptation", artwork: art }, {
        play: () => void a.play(), pause: () => a.pause(), back: () => { a.currentTime = Math.max(0, a.currentTime - 10); }, forward: () => { a.currentTime += 10; },
        prev: () => sceneBy(-1), next: () => sceneBy(1),
      });
    }
    return audio.current;
  }
  const play = (a: HTMLAudioElement) => { stopSpeaking(); setLoading(a.readyState < 3); void a.play().catch(() => setLoading(false)); };
  const toggle = () => { const a = get(); if (a.paused) { if (resumeAt && a.currentTime < 1) a.currentTime = resumeAt; play(a); } else a.pause(); };
  // the previous chapter's episode ended with "Next chapter" on: start this one by itself
  // (read a moment after mounting: React's development double-mount would otherwise use up the signal and then pause)
  useEffect(() => { const t = window.setTimeout(() => { if (takeAutoplay(`cinema:${m.id}`)) play(get()); }, 0); return () => window.clearTimeout(t); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const seek = (t: number) => { const a = get(); a.currentTime = Math.max(0, Math.min(m.duration - 0.1, t)); setAt(a.currentTime); if (a.paused) play(a); };
  function sceneBy(d: number) { const s = m.scenes[Math.max(0, Math.min(m.scenes.length - 1, sceneIx + d))]; if (s) seek(s.t); }
  const [first, ...rest] = m.title.split(" ");
  const segs = m.segments ?? [];
  const lineIx = segs.length ? segs.findLastIndex((x) => x.t <= at + 0.05) : -1;
  const line = lineIx >= 0 ? segs[lineIx] : null;

  return (
    <section className={`drama cinema${playing ? " is-playing" : ""}`} aria-label={`Bible Cinema: ${m.title}`}
      onKeyDown={(e) => playerKeys(e, { toggle, seekBy: (d) => seek(at + d), prevPart: () => sceneBy(-1), nextPart: () => sceneBy(1) })}>
      <img className="drama-art own" src={art} alt="" aria-hidden />
      <div className="drama-shade" aria-hidden />
      <div className="drama-glow" aria-hidden />
      <div className="drama-head">
        <span className="drama-kicker" title={m.disclaimer}><Clapperboard size={14} /> {trailer ? "The Big Picture · A dramatized introduction inspired by Scripture" : <>Bible Cinema · Dramatized · {m.refs.join(", ").replace(/^([A-Z0-9]+) /, "")}</>}</span>
        {/* in the compact strip the kicker is hidden, so the episode keeps a visible "Dramatized" label (the disclaimer stays for screen readers) */}
        <h2><span className="compact-tag" aria-hidden>{trailer ? "Big Picture" : "Dramatized"}</span>{first} <span className="serif">{rest.join(" ")}</span></h2>
        <p>{m.synopsis}</p>
        {/* a trailer has no spoken notice: the label above stays visible, with where to go next */}
        {trailer ? <p className="cinema-next">Experience {bookName} in Scripture Audio and Bible Cinema.</p> : <p className="sr-only">{m.disclaimer}</p>}
        {source.label && <p className="cinema-preview">{source.label}</p>}
        {CREDITS[ep.id] && <p className="cinema-credit">{CREDITS[ep.id]}</p>}
      </div>

      <div className="drama-main">
        <button className="drama-play" onClick={toggle} aria-label={playing ? "Pause" : resumeAt ? `Resume the episode at ${clock(resumeAt)}` : "Play the episode"}>
          {loading ? <span className="drama-spin" aria-hidden /> : playing ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" style={{ marginLeft: 3 }} />}
        </button>
        <div className="drama-now" aria-live="polite">
          <b className={error || (started && scene) ? undefined : "now-idle"}>{error ? "Couldn’t load this episode" : started && scene ? scene.title : `${clock(m.duration)} · ${m.scenes.length} ${m.scenes.length === 1 ? "scene" : "scenes"}`}</b>
          <span>{error ? "Check your connection and try again" : started && scene ? `Scene ${sceneIx + 1} of ${m.scenes.length}${line ? ` · ${who(line.who)}` : ` · ${scene.ref}`}` : resumeAt ? `Resume at ${clock(resumeAt)}` : trailer ? "A dramatized introduction" : "A dramatized audio adaptation"}</span>
        </div>
        <div className="drama-eq" aria-hidden><i /><i /><i /><i /><i /></div>
        <div className="drama-skip">
          <button onClick={() => seek(at - 10)} aria-label="Back 10 seconds"><Rewind size={16} /></button>
          <button onClick={() => seek(at + 10)} aria-label="Forward 10 seconds"><FastForward size={16} /></button>
          <button className="drama-speed" onClick={() => nextSpeed(speed)} aria-label={`Playback speed ${speed} times. Change speed`} title="Playback speed">{speed}×</button>
        </div>
      </div>

      {view === "bars" && segs.length ? <LineBars m={m} at={at} playing={started} current={lineIx} onSeek={seek} />
        : <Wave track={m} at={at} started={started} onSeek={seek} describe={(t) => { const x = segs[segs.findLastIndex((y) => y.t <= t + 0.05)]; return x ? <>{" · "}{who(x.who)}</> : null; }} />}

      <div className="drama-foot cinema-foot">
        <span className="cinema-foot-left">
          <CastChips cast={m.cast.filter((c) => c.key !== "narrator").map((c) => ({ key: c.key, name: voiceEntry(ep.cast[c.key] ?? "")?.name ?? c.name, img: portraitOf(ep.cast[c.key] ?? "") ?? (c.personId ? `/people/thumb/${c.personId}.webp` : undefined), personId: voiceEntry(ep.cast[c.key] ?? "")?.personId ?? c.personId, bio: voiceEntry(ep.cast[c.key] ?? "")?.bio }))} open={castOpen} setOpen={setCastOpen} />
          {m.scenes.length > 1 && (
            <span className="cinema-scenes">
              <button className="drama-next" onClick={() => setList(!list)} aria-expanded={list}><ListVideo size={14} /> Scenes</button>
              {list && (
                <span className="cinema-scene-list" role="menu">
                  {m.scenes.map((s, i) => (
                    <button key={s.id} role="menuitem" className={i === sceneIx && started ? "on" : ""} onClick={() => { seek(s.t); setList(false); }}>
                      <b>{i + 1}. {s.title}</b><small>{s.ref} · {clock(s.t)}</small>
                    </button>
                  ))}
                </span>
              )}
            </span>
          )}
        </span>
        <ViewSwitch />
      </div>
    </section>
  );
}

type Actor = { key: string; name: string; img?: string; personId?: string; bio?: string };
const Face = ({ a }: { a: Actor }) => (a.img ? <img src={a.img} alt="" /> : <i aria-hidden>{a.name.replace(/^(The|Second) /i, "").charAt(0).toUpperCase()}</i>);

/** A character chip: with a People page it behaves like a name in the Bible text (hover card, click opens the page);
 *  otherwise hover shows the same card with their portrait and a line about them. */
function ActorChip({ a, className }: { a: Actor; className: string }) {
  if (a.personId && getCharacter(a.personId)) return <NameLink id={a.personId} className={className} label={`${a.name} — open profile`}><Face a={a} />{a.name}</NameLink>;
  return <CastHover a={a} className={className} />;
}
function CastHover({ a, className }: { a: Actor; className: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number; up: boolean } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  // the card is placed on the screen, so it closes when the page scrolls under it
  useEffect(() => {
    if (!pos) return;
    const off = () => setPos(null);
    window.addEventListener("scroll", off, true);
    return () => window.removeEventListener("scroll", off, true);
  }, [pos]);
  const open = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      const W = 280, H = 260, up = r.bottom + H + 12 > window.innerHeight && r.top > H;
      setPos({ left: Math.max(12, Math.min(window.innerWidth - W - 12, r.left + r.width / 2 - W / 2)), top: up ? r.top - 10 : r.bottom + 10, up });
    }, 160);
  };
  const close = () => { window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setPos(null), 180); };
  return (
    <>
      <span ref={ref} className={className} tabIndex={0} onMouseEnter={open} onMouseLeave={close} onFocus={open} onBlur={close} aria-describedby={pos ? `cc-${a.key}` : undefined}><Face a={a} />{a.name}</span>
      {pos && createPortal(
        <div id={`cc-${a.key}`} role="tooltip" className={`name-card-pop cast-card-pop${pos.up ? " up" : ""}`} style={{ left: pos.left, top: pos.top }} onMouseEnter={() => window.clearTimeout(timer.current)} onMouseLeave={close}>
          <div className="ncp-art">{a.img && <img src={a.img.replace("/thumb/", "/")} alt="" />}<span className="ncp-era">Bible Cinema</span><span className="ncp-name"><strong>{a.name}</strong></span></div>
          {a.bio && <div className="ncp-body"><p className="ncp-bio">{a.bio}</p></div>}
        </div>,
        document.body,
      )}
    </>
  );
}

/** the first two characters (one on a phone), then "+N more" that opens everyone */
function CastChips({ cast, open, setOpen }: { cast: Actor[]; open: boolean; setOpen: (v: boolean) => void }) {
  const [phone] = useState(() => window.matchMedia?.("(max-width: 600px)").matches === true);
  const first = phone ? 1 : 2;
  const shown = cast.slice(0, first), rest = cast.length - shown.length;
  return (
    <span className="cinema-cast" aria-label="Characters">
      {shown.map((a) => <ActorChip key={a.key} a={a} className="cinema-actor" />)}
      {rest > 0 && (
        <span className="cinema-more-wrap">
          <button className="cinema-actor cinema-more" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`Show all ${cast.length} characters`}>
            <span className="cinema-more-faces" aria-hidden>{cast.slice(first, first + 3).map((a) => <Face key={a.key} a={a} />)}</span>+{rest} more
          </button>
          {open && (
            <span className="cinema-cast-list" role="list">
              {cast.map((a) => <ActorChip key={a.key} a={a} className="cinema-cast-row" />)}
            </span>
          )}
        </span>
      )}
    </span>
  );
}

const who = (name: string) => (/narrator/i.test(name) ? "Narrator" : name);
/** One bar per spoken line (like Scripture Audio's verse bars): it lights up as the episode plays; hover to see the
 *  scene, who speaks and what is said; click to play from that line. */
function LineBars({ m, at, playing, current, onSeek }: { m: CinemaManifest; at: number; playing: boolean; current: number; onSeek: (t: number) => void }) {
  const [hover, setHover] = useState<number | null>(null);
  const segs = m.segments!;
  const longest = Math.max(1, ...segs.map((x) => x.end - x.t));
  const sceneOf = (id: string) => m.scenes.findIndex((s) => s.id === id);
  const h = hover !== null ? segs[hover] : null;
  return (
    <div className="dw">
      <div className="dw-wave dw-verses cinema-lines" role="group" aria-label="Lines of the episode" onPointerLeave={() => setHover(null)}>
        <div className={`dw-bars${segs.length > 80 ? " dense" : ""}`}>
          {segs.map((x, i) => (
            <i key={i} className={`${current >= 0 && i <= current && (playing || at > 0) ? "on" : ""}${i === current && playing ? " now" : ""}`}
              style={{ height: `${Math.max(18, Math.sqrt((x.end - x.t) / longest) * 100)}%` }}
              onPointerEnter={() => setHover(i)} onClick={() => onSeek(x.t)} role="button" tabIndex={-1}
              aria-label={`Play from ${who(x.who)}${x.text ? `: ${x.text}` : ""}`} />
          ))}
        </div>
        {h && hover !== null && (
          <span className="dw-tip cinema-tip" style={{ left: `${Math.min(78, Math.max(22, ((hover + 0.5) / segs.length) * 100))}%` }}>
            <span><b>{who(h.who)}</b> · Scene {sceneOf(h.scene) + 1} · {clock(h.t)}</span>
            {h.text && <small>“{h.text}”</small>}
          </span>
        )}
      </div>
      <div className="drama-times"><span>{clock(at)}</span><span>{current >= 0 && (playing || at > 0) ? `Line ${current + 1} of ${segs.length}` : `${segs.length} lines`} · −{clock(Math.max(0, m.duration - at))}</span></div>
    </div>
  );
}
