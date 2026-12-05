// A natural narrator voice (Fish Audio, made on the server and cached) for introductions and teaching: plan intros,
// whole sessions, and the Study Guide's answers. One narrator for the whole app, so only one voice plays at a time.
import { useEffect, useSyncExternalStore } from "react";
import { Link, useLocation } from "react-router-dom";
import { Headphones, Loader2, Pause, Play, X } from "lucide-react";
import { stopSpeaking as stopSpeech } from "@/lib/speech";
import { toast } from "./Toast";
import { track } from "@/lib/usage";
import { apiFetch, needAccount } from "@/lib/account";
import { bibleOnScreen, closeBible, openBible, register, useBible } from "@/lib/nowPlaying";
export type NarratorRole = "intro" | "session" | "guide" | `person:${string}`;

/** what is playing, for the "now playing" bar: a title, a line under it, and the page it was started on */
export type NowPlaying = { title: string; sub?: string; path: string; /** a small picture: the plan cover, the person… */ art?: string };
type St = { id: string | null; status: "idle" | "loading" | "playing" | "paused"; t: number; d: number; now: NowPlaying | null; /** when it last started */ at: number;
  /** the recording that last failed to play, so its own player can say so (cleared when it is started again) */ failed: string | null };
let st: St = { id: null, status: "idle", t: 0, d: 0, now: null, at: 0, failed: null };
const here = () => location.pathname + location.search;
const subs = new Set<() => void>();
const set = (p: Partial<St>) => { st = { ...st, ...p }; subs.forEach((f) => f()); };
/** narrator buttons on screen, by id: the "now playing" bar shows only when the playing one isn't */
const onScreen = new Map<string, number>();
const mount = (id: string) => { onScreen.set(id, (onScreen.get(id) ?? 0) + 1); set({}); return () => { const n = (onScreen.get(id) ?? 1) - 1; if (n) onScreen.set(id, n); else onScreen.delete(id); set({}); }; };
let audio: HTMLAudioElement | null = null;
const urls = new Map<string, string>();
/** called once, when this recording's audio has really started (narrateRecording's onPlaying) */
let firstPlaying: { id: string; fn: () => void } | null = null;

function player() {
  if (audio) return audio;
  audio = new Audio();
  audio.preload = "auto";
  register(audio); // Scripture Audio and Bible Cinema pause it (not close it), and it pauses them
  audio.addEventListener("timeupdate", () => set({ t: audio!.currentTime, d: audio!.duration || st.d }));
  audio.addEventListener("loadedmetadata", () => set({ d: audio!.duration }));
  audio.addEventListener("play", () => set({ status: "playing", at: Date.now() }));
  audio.addEventListener("playing", () => { if (firstPlaying && firstPlaying.id === st.id) { const f = firstPlaying.fn; firstPlaying = null; f(); } });
  // a recording that can't be loaded (404, offline) or breaks off: stop and say so, instead of a button that does nothing
  audio.addEventListener("error", () => { if (st.id && (st.status === "loading" || st.status === "playing")) failRecording(st.id); });
  audio.addEventListener("pause", () => { if (st.status === "playing") set({ status: "paused" }); });
  audio.addEventListener("ended", () => set({ status: "idle", t: 0 }));
  window.addEventListener("bible:speak", () => { if (st.status === "playing") audio?.pause(); });
  return audio;
}

/** Text for the narrator: no markdown, links, tags or references in brackets. */
export function speakable(s: string) {
  return s.replace(/<suggest>[\s\S]*?<\/suggest>/gi, "").replace(/<[^>]+>/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[*_`#>]+/g, "").replace(/\s+/g, " ").trim();
}

export async function narrate(id: string, script: string, role: NarratorRole = "session", persona?: string, mode?: "story" | "says", context?: string, now?: Omit<NowPlaying, "path">) {
  const a = player();
  if (st.id === id && st.status === "playing") { a.pause(); return; }
  if (st.id === id && st.status === "paused") { void a.play(); return; }
  // Anyone can play a clip that has already been made (the Person of the Day, People stories…): the server returns it
  // without an account. Only making a new clip needs one, and the server answers "account_required" for a guest.
  stopSpeech();
  a.pause();
  set({ id, status: "loading", t: 0, d: 0, now: now ? { ...now, path: here() } : null });
  void track("voice_play", { role: role.startsWith("person:") ? (mode === "says" ? "person_says" : "person_story") : role });
  let url = urls.get(id + script.length);
  if (!url) {
    try {
      const r = await apiFetch("/api/voice", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: speakable(script).slice(0, 5000), role, persona, mode, context: context?.slice(0, 900) }) });
      const j = (await r.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!r.ok || !j.url) throw new Error(j.error ?? "failed");
      url = j.url; urls.set(id + script.length, url);
    } catch (e) {
      if (st.id === id) set({ status: "idle" });
      const why = (e as Error).message;
      if (why === "account_required" || why === "sign_in_required") { needAccount("voice"); return; }
      toast(why === "too_fast" ? "That’s a lot of listening in a minute — please wait a moment" : why === "not_configured" ? "The narrator isn’t set up on this computer" : why === "daily_cap" || why === "daily_limit" ? "You’ve reached today’s listening limit — it resets tomorrow" : why === "sign_in_required" ? "Still connecting your account — try again in a moment" : "Couldn’t get the narration just now — try again");
      return;
    }
  }
  if (st.id !== id) return; // something else was chosen meanwhile
  a.src = url;
  try { await a.play(); } catch { set({ status: "paused" }); }
}
export function seekTo(t: number) { if (audio && Number.isFinite(t)) audio.currentTime = Math.max(0, t); }
function failRecording(id: string) {
  if (st.id !== id) return;
  firstPlaying = null;
  audio?.pause();
  set({ id: null, status: "idle", t: 0, now: null, failed: id });
  // its own player shows the message; elsewhere (the "now playing" bar) a toast does
  if (!onScreen.has(id)) toast("Couldn’t play this recording. Check your connection and try again.");
}
/** Play a prepared recording through the same player as the plan intro and guide. `onPlaying` runs once, when the audio
 *  has really started (a view is counted only then, never for a press that didn't play). */
export async function narrateRecording(id: string, src: string, seconds: number, now?: Omit<NowPlaying, "path">, onPlaying?: () => void) {
  const a = player();
  if (st.id === id && st.status === "playing") { a.pause(); return; }
  if (st.id === id && st.status === "loading") return;
  if (st.id !== id || st.status !== "paused") {
    a.pause();
    firstPlaying = onPlaying ? { id, fn: onPlaying } : null;
    a.src = src;
    set({ id, status: "loading", t: 0, d: seconds, now: now ? { ...now, path: here() } : null, failed: st.failed === id ? null : st.failed });
  }
  stopSpeech();
  try {
    await a.play();
  } catch (e) {
    if (st.id !== id) return;
    // the browser refused to start without a tap: leave it ready to play, not failed
    if ((e as Error).name === "NotAllowedError") { set({ status: "paused" }); return; }
    failRecording(id);
  }
}
/** a player for this narration is on the page, so the "now playing" bar leaves it to that player */
export const useNarrationOnScreen = (id: string) => useEffect(() => mount(id), [id]);
/** bar heights for the sound-wave strip (fixed, so it looks the same every time) */
const WAVE = [38, 62, 48, 80, 56, 92, 70, 44, 66, 86, 52, 74, 40, 60, 90, 58, 72, 46, 82, 64, 50, 78, 42, 68, 88, 54, 36, 62];
export function stopNarration(id?: string) {
  if (id !== undefined && st.id !== id) return;
  audio?.pause();
  firstPlaying = null;
  set({ id: null, status: "idle", t: 0, now: null });
}

/** what the shared player is doing now (outside React) */
export const narrationState = () => st;
export const useNarration = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => st, () => st);
const mmss = (s: number) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");

/**
 * The narrator button. `variant`: "hero" (glass, on pictures), "bar" (with progress, in a session), "icon" (small).
 * `script` is built only when pressed.
 */
type NarrateSource = { script: () => string; recording?: never } | { script?: never; recording: { src: string; seconds: number; peaks: number[] } };
type NarrateProps = NarrateSource & { id: string; label?: string; sub?: string; variant?: "hero" | "bar" | "icon" | "strip"; role?: NarratorRole; persona?: string; mode?: "story" | "says"; context?: string; className?: string;
  /** how it shows in the "now playing" bar once you leave the page (default: the label) */
  now?: Omit<NowPlaying, "path"> };

export function NarrateButton({ id, script, recording, label = "Listen", sub, variant = "bar", role = "session", persona, mode, context, className = "", now }: NarrateProps) {
  const s = useNarration();
  useEffect(() => mount(id), [id]);
  const mine = s.id === id, playing = mine && s.status === "playing", loading = mine && s.status === "loading";
  const pct = mine && s.d ? Math.min(100, (s.t / s.d) * 100) : 0;
  const icon = loading ? <Loader2 size={variant === "icon" ? 14 : 16} className="nr-spin" /> : playing ? <Pause size={variant === "icon" ? 14 : 16} /> : mine && s.status === "paused" ? <Play size={variant === "icon" ? 14 : 16} /> : variant === "icon" ? <Headphones size={14} /> : <Play size={16} />;
  const aria = loading ? "Preparing the narration" : playing ? `Pause: ${label}` : recording ? label : `${label} (narrated)`;
  const np = now ?? { title: label, art: role.startsWith("person:") ? `/people/thumb/${role.slice(7)}.webp` : undefined };
  const toggle = () => recording ? void narrateRecording(id, recording.src, recording.seconds, np) : void narrate(id, script(), role, persona, mode, context, np);
  if (variant === "strip") {
    // a soft panel: play button, title and time, and a sound-wave strip that fills as it plays (click it to seek)
    const seek = (e: React.MouseEvent<HTMLSpanElement>) => { if (!mine || !s.d) return; e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(); seekTo(((e.clientX - r.left) / r.width) * s.d); };
    const wave = recording?.peaks ?? WAVE;
    return (
      <div className={`nr-strip${playing ? " on" : ""}${mine && s.status !== "idle" ? " active" : ""} ${className}`}>
        <button type="button" className="nr-strip-play" aria-label={aria} onClick={toggle}>{icon}</button>
        <span className="nr-strip-tx">
          <strong>{loading ? "Preparing the voice…" : label}</strong>
          <small>{mine && s.status !== "idle" && s.d ? `${mmss(s.t)} / ${mmss(s.d)}` : sub ?? "In their own voice"}</small>
        </span>
        <span className="nr-strip-wave" aria-hidden={!recording} onClick={recording ? undefined : seek}>
          {wave.map((h, i) => <i key={i} aria-hidden style={{ height: `${h}%` }} className={i / wave.length < pct / 100 ? "done" : ""} />)}
          {recording && <input type="range" aria-label="Playback position" aria-valuetext={mmss(mine ? s.t : 0)}
            min={0} max={recording.seconds} step={0.1} value={mine ? Math.min(s.t, recording.seconds) : 0}
            disabled={!mine || (s.status !== "playing" && s.status !== "paused")} onChange={(e) => seekTo(Number(e.target.value))} />}
        </span>
      </div>
    );
  }
  if (variant === "icon") return <button type="button" className={`nr-icon${playing ? " on" : ""} ${className}`} aria-label={aria} title={aria} onClick={toggle}>{icon}</button>;
  return (
    <button type="button" className={`nr nr-${variant}${playing ? " on" : ""}${mine && s.status !== "idle" ? " active" : ""} ${className}`} aria-label={aria} onClick={toggle}>
      <span className="nr-play">{icon}</span>
      <span className="nr-tx">
        <strong>{loading ? "Preparing the voice…" : label}</strong>
        <small>{mine && s.status !== "idle" && s.d ? `${mmss(s.t)} / ${mmss(s.d)}` : sub ?? "Narrated"}</small>
      </span>
      {playing && <span className="nr-wave" aria-hidden><i /><i /><i /><i /></span>}
      {mine && s.status !== "idle" && <span className="nr-prog" aria-hidden><i style={{ width: `${pct}%` }} /></span>}
    </button>
  );
}

/**
 * The "now playing" bar, at the bottom centre (above the menu bar on phones). Narration, Scripture Audio and Bible Cinema
 * keep playing when you leave their page; starting one pauses the others without closing them. The bar shows the one
 * started last whose own player isn't on the page, to pause or resume it, go back to it, or stop it.
 */
export function NowPlayingBar() {
  const s = useNarration(), b = useBible();
  useLocation(); // re-check after every page change
  const narr = s.id && s.status !== "idle" && s.now && !onScreen.has(s.id) ? s : null;
  const bib = b && !bibleOnScreen(b.key) ? b : null;
  const pick = narr && (!bib || narr.at >= bib.at) ? "narration" : bib ? "bible" : null;
  if (!pick) return null;
  const n = pick === "narration" ? narr! : null;
  const item = n ? { ...n.now!, t: n.t, d: n.d } : { title: bib!.title, sub: bib!.sub, art: bib!.art, path: bib!.path, t: bib!.t, d: bib!.d };
  const playing = n ? n.status === "playing" : bib!.playing, loading = n?.status === "loading";
  const el = n ? audio : bib!.el;
  const pct = item.d ? Math.min(100, (item.t / item.d) * 100) : 0;
  const toggle = () => { if (!el) return; if (playing) el.pause(); else void el.play().catch(() => {}); };
  return (
    <div className="np-bar" role="region" aria-label="Now playing">
      <Link to={item.path} className="np-tx" title="Go back to where it’s playing" onClick={n ? undefined : openBible}>
        <span className="np-art" aria-hidden>{item.art ? <img src={item.art} alt="" /> : <Headphones size={18} />}</span>
        <span className="np-text">
          <strong>{item.title}</strong>
          {item.sub && <small>{item.sub}</small>}
          <span className="np-row"><span className="np-prog" aria-hidden><i style={{ width: `${pct}%` }} /></span><span className="np-time">{mmss(item.t)} / {mmss(item.d)}</span></span>
        </span>
      </Link>
      <button type="button" className="np-play" onClick={toggle} disabled={loading} aria-label={loading ? "Loading" : playing ? `Pause ${item.title}` : `Play ${item.title}`}>
        {loading ? <Loader2 size={18} className="nr-spin" /> : playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
      </button>
      <button type="button" className="np-close" onClick={() => (n ? stopNarration() : closeBible())} aria-label="Stop and close"><X size={16} strokeWidth={2.2} /></button>
    </div>
  );
}
