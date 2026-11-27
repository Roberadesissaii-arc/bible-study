// Huddle's sounds: short effects made once with ElevenLabs (scripts/huddle-sounds.ts) and served from
// public/sounds/huddle/<name>.mp3. Only the sounds listed in src/content/huddle-sounds.json are played, so before they
// are made the game is simply silent (and never asks for a file that isn't there). Mute is remembered on this device.
import { useSyncExternalStore } from "react";
import made from "@/content/huddle-sounds.json";

export type Sfx = "lobby" | "countdown" | "tick" | "timeup" | "reveal" | "correct" | "wrong" | "board" | "podium";
const READY = new Set<string>(made as string[]);
const LOOPS = new Set<Sfx>(["lobby", "countdown"]);
// set from each file's measured loudness (ffmpeg ebur128, 27 Nov 2026) so the effects land near −22 LUFS and the music
// beds (−31 and −29 LUFS as made, which can't be raised here) sit underneath them; quiet files play at full volume
const VOLUME: Record<Sfx, number> = { lobby: 1, countdown: 1, tick: 0.9, timeup: 1, reveal: 0.43, correct: 0.37, wrong: 1, board: 0.59, podium: 0.4 };
const KEY = "bible-study.huddle.muted";

const cache = new Map<Sfx, HTMLAudioElement>();
let bed: { name: Sfx; el: HTMLAudioElement } | null = null;
let muted = (() => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } })();
const subs = new Set<() => void>();

function audio(name: Sfx): HTMLAudioElement | null {
  if (!READY.has(name) || typeof Audio === "undefined") return null;
  let a = cache.get(name);
  if (!a) { a = new Audio(`/sounds/huddle/${name}.mp3`); a.preload = "auto"; a.loop = LOOPS.has(name); a.volume = VOLUME[name]; cache.set(name, a); }
  return a;
}
const start = (a: HTMLAudioElement) => { try { a.currentTime = 0; } catch { /* not loaded yet */ } void a.play().catch(() => { /* blocked until the page is touched */ }); };

/** a one-off effect */
export function sfx(name: Sfx) { if (muted) return; const a = audio(name); if (a) start(a); }
/** the looping bed under a screen (lobby music, the question countdown); null stops it */
export function bedTo(name: Sfx | null) {
  if ((bed?.name ?? null) === name) return;
  bed?.el.pause();
  const a = name ? audio(name) : null;
  bed = name && a ? { name, el: a } : null;
  if (bed && !muted) start(bed.el);
}
export function setMuted(m: boolean) {
  muted = m;
  try { localStorage.setItem(KEY, m ? "1" : "0"); } catch { /* fine */ }
  if (m) bed?.el.pause(); else if (bed) void bed.el.play().catch(() => {});
  subs.forEach((f) => f());
}
export const soundsReady = () => READY.size > 0;
export function useMuted(): boolean {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => muted, () => muted);
}
