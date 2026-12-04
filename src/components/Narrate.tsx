// A natural narrator voice (Fish Audio, made on the server and cached) for introductions and teaching: plan intros,
// whole sessions, and the Study Guide's answers. One narrator for the whole app, so only one voice plays at a time.
import { useSyncExternalStore } from "react";
import { Headphones, Loader2, Pause, Play } from "lucide-react";
import { stopSpeaking as stopSpeech } from "@/lib/speech";
import { toast } from "./Toast";
import { track } from "@/lib/usage";
import { apiFetch, needAccount } from "@/lib/account";
export type NarratorRole = "intro" | "session" | "guide" | `person:${string}`;

type St = { id: string | null; status: "idle" | "loading" | "playing" | "paused"; t: number; d: number };
let st: St = { id: null, status: "idle", t: 0, d: 0 };
const subs = new Set<() => void>();
const set = (p: Partial<St>) => { st = { ...st, ...p }; subs.forEach((f) => f()); };
let audio: HTMLAudioElement | null = null;
const urls = new Map<string, string>();

function player() {
  if (audio) return audio;
  audio = new Audio();
  audio.preload = "auto";
  audio.addEventListener("timeupdate", () => set({ t: audio!.currentTime, d: audio!.duration || st.d }));
  audio.addEventListener("loadedmetadata", () => set({ d: audio!.duration }));
  audio.addEventListener("play", () => set({ status: "playing" }));
  audio.addEventListener("pause", () => { if (st.status === "playing") set({ status: "paused" }); });
  audio.addEventListener("ended", () => set({ status: "idle", t: 0 }));
  window.addEventListener("bible:speak", () => { if (st.status === "playing") audio?.pause(); });
  return audio;
}

/** Text for the narrator: no markdown, links, tags or references in brackets. */
export function speakable(s: string) {
  return s.replace(/<suggest>[\s\S]*?<\/suggest>/gi, "").replace(/<[^>]+>/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[*_`#>]+/g, "").replace(/\s+/g, " ").trim();
}

export async function narrate(id: string, script: string, role: NarratorRole = "session", persona?: string, mode?: "story" | "says", context?: string) {
  const a = player();
  if (st.id === id && st.status === "playing") { a.pause(); return; }
  if (st.id === id && st.status === "paused") { void a.play(); return; }
  // Anyone can play a clip that has already been made (the Person of the Day, People stories…): the server returns it
  // without an account. Only making a new clip needs one, and the server answers "account_required" for a guest.
  stopSpeech();
  a.pause();
  set({ id, status: "loading", t: 0, d: 0 });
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
/** Play a prepared recording through the same player as the plan intro and guide. */
async function narrateRecording(id: string, src: string, seconds: number) {
  const a = player();
  if (st.id === id && st.status === "playing") { a.pause(); return; }
  if (st.id === id && st.status === "loading") return;
  if (st.id !== id || st.status !== "paused") {
    a.pause();
    a.src = src;
    set({ id, status: "loading", t: 0, d: seconds });
  }
  stopSpeech();
  try {
    await a.play();
  } catch {
    if (st.id !== id) return;
    stopNarration(id);
    toast("Couldn’t play this teaching. Try again.");
  }
}
/** bar heights for the sound-wave strip (fixed, so it looks the same every time) */
const WAVE = [38, 62, 48, 80, 56, 92, 70, 44, 66, 86, 52, 74, 40, 60, 90, 58, 72, 46, 82, 64, 50, 78, 42, 68, 88, 54, 36, 62];
export function stopNarration(id?: string) {
  if (id !== undefined && st.id !== id) return;
  audio?.pause();
  set({ id: null, status: "idle", t: 0 });
}

const useNarration = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => st, () => st);
const mmss = (s: number) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");

/**
 * The narrator button. `variant`: "hero" (glass, on pictures), "bar" (with progress, in a session), "icon" (small).
 * `script` is built only when pressed.
 */
type NarrateSource = { script: () => string; recording?: never } | { script?: never; recording: { src: string; seconds: number; peaks: number[] } };
type NarrateProps = NarrateSource & { id: string; label?: string; sub?: string; variant?: "hero" | "bar" | "icon" | "strip"; role?: NarratorRole; persona?: string; mode?: "story" | "says"; context?: string; className?: string };

export function NarrateButton({ id, script, recording, label = "Listen", sub, variant = "bar", role = "session", persona, mode, context, className = "" }: NarrateProps) {
  const s = useNarration();
  const mine = s.id === id, playing = mine && s.status === "playing", loading = mine && s.status === "loading";
  const pct = mine && s.d ? Math.min(100, (s.t / s.d) * 100) : 0;
  const icon = loading ? <Loader2 size={variant === "icon" ? 14 : 16} className="nr-spin" /> : playing ? <Pause size={variant === "icon" ? 14 : 16} /> : mine && s.status === "paused" ? <Play size={variant === "icon" ? 14 : 16} /> : variant === "icon" ? <Headphones size={14} /> : <Play size={16} />;
  const aria = loading ? "Preparing the narration" : playing ? `Pause: ${label}` : recording ? label : `${label} (narrated)`;
  const toggle = () => recording ? void narrateRecording(id, recording.src, recording.seconds) : void narrate(id, script(), role, persona, mode, context);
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
          {recording && <input type="range" aria-label="Teaching playback position" aria-valuetext={mmss(mine ? s.t : 0)}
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
