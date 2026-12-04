// One sound at a time across the app, and the "now playing" bar's second source: the Reader's Scripture Audio or
// Bible Cinema. (The narrator — plans, people, teaching — keeps its own state in components/Narrate.tsx.)
// Starting any registered player pauses the others; nothing is closed, so a paused one can be resumed from the bar.
// The bar shows whichever was started last and whose own player isn't on the page.
import { useEffect, useSyncExternalStore } from "react";
import { savePosition, setListenMode, type ListenMode } from "./listen";

const players = new Set<HTMLAudioElement>();
/** every player that should never sound together with another */
export function register(el: HTMLAudioElement) {
  if (players.has(el)) return;
  players.add(el);
  el.addEventListener("play", () => players.forEach((o) => { if (o !== el && !o.paused) o.pause(); }));
}

export type BibleMedia = { key: string; mode: ListenMode; title: string; sub: string; art?: string; el: HTMLAudioElement };
export type BibleNow = BibleMedia & { path: string; at: number; playing: boolean; t: number; d: number };
let bible: BibleNow | null = null;
let detach: AbortController | null = null;
const onScreen = new Map<string, number>();
const subs = new Set<() => void>();
let version = 0;
const emit = () => { version++; subs.forEach((f) => f()); };

/** the Reader's player made (or found) its audio: remember it, so it can play on after you leave the page */
export function setBible(m: BibleMedia) {
  register(m.el);
  // the same audio, carried on to the next chapter (handOn) or picked up again: only its details change
  if (bible?.el === m.el) { bible = { ...bible, ...m, path: location.pathname + location.search }; emit(); return; }
  if (bible && !bible.el.paused) bible.el.pause();
  detach?.abort();
  detach = new AbortController();
  const el = m.el, signal = detach.signal;
  bible = { ...m, path: location.pathname + location.search, at: 0, playing: !el.paused, t: el.currentTime, d: el.duration || 0 };
  const upd = (p: Partial<BibleNow>) => { if (bible?.el === el) { bible = { ...bible, ...p }; emit(); } };
  el.addEventListener("play", () => upd({ playing: true, at: Date.now() }), { signal });
  el.addEventListener("pause", () => upd({ playing: false }), { signal });
  el.addEventListener("timeupdate", () => { upd({ t: el.currentTime, d: el.duration || 0 }); if (el.duration && bible?.el === el) savePosition(bible.key, el.currentTime, el.duration); }, { signal });
  el.addEventListener("ended", () => upd({ playing: false, t: 0 }), { signal });
  emit();
}
/**
 * "Next chapter": the same audio goes on to the next recording. Phones (Safari above all) let a player make sound only
 * if it was started by a tap, so a new player for the next chapter would stay silent; this one was started by you.
 * The next chapter's player then picks it up (adoptBible).
 */
export function handOn(el: HTMLAudioElement, key: string, src: string) {
  if (bible?.el !== el) return;
  bible = { ...bible, key, t: 0, d: 0 };
  el.src = src;
  void el.play().catch(() => {});
  emit();
}
/** the audio a Reader player left playing (or paused) for this recording, to carry on with instead of starting over */
export const adoptBible = (key: string) => (bible?.key === key ? bible.el : null);
/** when the player goes away: it carries on (in the bar) if you left the page; switching tabs in the Reader stops it.
 *  Decided a moment later, because by then a player for the same recording may have taken it over (React's
 *  development double-mount does exactly that). */
export function leaveBible(el: HTMLAudioElement | null) {
  if (!el) return;
  setTimeout(() => {
    if (bible?.el !== el) { el.pause(); return; }
    if (onScreen.has(bible.key)) return;
    if (location.pathname === bible.path.split("?")[0]) closeBible();
  }, 0);
}
/** the small copy of a chapter or cover picture */
export const thumbOf = (src?: string | null) => src?.replace(/^\/(chapters|covers)\//, "/$1/thumb/") ?? undefined;
export function closeBible() {
  if (!bible) return;
  bible.el.pause();
  detach?.abort();
  bible = null;
  emit();
}
/** back to the chapter, in the same listening mode */
export const openBible = () => { if (bible) setListenMode(bible.mode); };

/** a Reader player for this recording is on the page (so the bar leaves it to that player) */
export function useBibleOnScreen(key: string) {
  useEffect(() => {
    onScreen.set(key, (onScreen.get(key) ?? 0) + 1); emit();
    return () => { const n = (onScreen.get(key) ?? 1) - 1; if (n) onScreen.set(key, n); else onScreen.delete(key); emit(); };
  }, [key]);
}
export const bibleOnScreen = (key: string) => onScreen.has(key);
export const useBible = () => {
  useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => version, () => version);
  return bible;
};
