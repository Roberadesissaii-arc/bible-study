// Shared listening state for the Reader's players: the chosen mode (Scripture Audio or Bible Cinema), playback
// speed, where each recording was left (resume), continuous play, and lock-screen controls.
import { useSyncExternalStore } from "react";

export type ListenMode = "scripture" | "cinema" | "trailer";
const KEY = { mode: "listen.mode", speed: "listen.speed", pos: "listen.pos.", next: "listen.continuous", autoplay: "listen.autoplay", follow: "listen.follow", music: "listen.music" };
const subs = new Set<() => void>();
const read = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v === null ? d : (JSON.parse(v) as T); } catch { return d; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } subs.forEach((f) => f()); };
const subscribe = (f: () => void) => { subs.add(f); return () => subs.delete(f); };

export const useListenMode = () => useSyncExternalStore(subscribe, () => read<ListenMode>(KEY.mode, "scripture"), () => "scripture" as ListenMode);
export const setListenMode = (m: ListenMode) => write(KEY.mode, m);

export const SPEEDS = [0.75, 1, 1.25, 1.5];
export const useSpeed = () => useSyncExternalStore(subscribe, () => read<number>(KEY.speed, 1), () => 1);
export const nextSpeed = (s: number) => write(KEY.speed, SPEEDS[(SPEEDS.indexOf(s) + 1) % SPEEDS.length] ?? 1);

export const useContinuous = () => useSyncExternalStore(subscribe, () => read<boolean>(KEY.next, false), () => false);
export const setContinuous = (v: boolean) => write(KEY.next, v);
/** Scripture Audio scrolls the text to the verse being heard (on by default) */
export const useFollowAlong = () => useSyncExternalStore(subscribe, () => read<boolean>(KEY.follow, true), () => true);
export const setFollowAlong = (v: boolean) => write(KEY.follow, v);
/** soft background music under Scripture Audio (off by default; lib/bed.ts plays it) */
export const useBackgroundMusic = () => useSyncExternalStore(subscribe, () => read<boolean>(KEY.music, false), () => false);
export const setBackgroundMusic = (v: boolean) => write(KEY.music, v);
export const backgroundMusicOn = () => read<boolean>(KEY.music, false);
/** the Reader's player: the full card (the default) or a compact strip above the text, so more Scripture shows */
export const useListenExpanded = () => useSyncExternalStore(subscribe, () => read<boolean>("listen.expanded", true), () => true);
export const setListenExpanded = (v: boolean) => write("listen.expanded", v);
/** ask the next chapter's player to start on its own (continuous play) */
export const requestAutoplay = (id: string) => { try { sessionStorage.setItem(KEY.autoplay, id); } catch { /* ignore */ } };
export const takeAutoplay = (id: string) => { try { const yes = sessionStorage.getItem(KEY.autoplay) === id; if (yes) sessionStorage.removeItem(KEY.autoplay); return yes; } catch { return false; } };

/** where a recording was left; forgotten near the very start or end */
export const savedPosition = (id: string): number => read<number>(KEY.pos + id, 0);
export function savePosition(id: string, t: number, duration: number) {
  try { if (t < 3 || t > duration - 3) localStorage.removeItem(KEY.pos + id); else localStorage.setItem(KEY.pos + id, JSON.stringify(Math.round(t))); } catch { /* ignore */ }
}

/** lock-screen / headset controls */
export function mediaSession(meta: { title: string; artist: string; artwork?: string }, h: { play: () => void; pause: () => void; back: () => void; forward: () => void; prev?: () => void; next?: () => void }) {
  const ms = typeof navigator !== "undefined" ? navigator.mediaSession : undefined;
  if (!ms || typeof MediaMetadata === "undefined") return;
  ms.metadata = new MediaMetadata({ title: meta.title, artist: meta.artist, album: "Bible Study", artwork: meta.artwork ? [{ src: meta.artwork, sizes: "512x512" }] : [] });
  ms.setActionHandler("play", h.play); ms.setActionHandler("pause", h.pause);
  ms.setActionHandler("seekbackward", h.back); ms.setActionHandler("seekforward", h.forward);
  ms.setActionHandler("previoustrack", h.prev ?? null); ms.setActionHandler("nexttrack", h.next ?? null);
}

export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** keyboard shortcuts on a focused player: Space play/pause, ←/→ 5 s, [ ] previous/next part */
export function playerKeys(e: React.KeyboardEvent, h: { toggle: () => void; seekBy: (d: number) => void; prevPart?: () => void; nextPart?: () => void }) {
  const t = e.target as HTMLElement;
  if (t.closest("input, textarea, [contenteditable], [role=slider]")) return;
  if (e.key === " " || e.key === "k") { if (t.tagName === "BUTTON" && e.key === " ") return; e.preventDefault(); h.toggle(); }
  else if (e.key === "ArrowLeft" || e.key === "j") { e.preventDefault(); h.seekBy(-5); }
  else if (e.key === "ArrowRight" || e.key === "l") { e.preventDefault(); h.seekBy(5); }
  else if (e.key === "[" && h.prevPart) { e.preventDefault(); h.prevPart(); }
  else if (e.key === "]" && h.nextPart) { e.preventDefault(); h.nextPart(); }
}

/** how the progress bar looks in both players: the fine waveform (default) or one block per verse / line */
export type ProgressView = "wave" | "bars";
export const useProgressView = () => useSyncExternalStore(subscribe, () => read<ProgressView>("listen.view", "wave"), () => "wave" as ProgressView);
export const setProgressView = (v: ProgressView) => write("listen.view", v);
