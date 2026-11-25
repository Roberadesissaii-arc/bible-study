// Read-aloud using the browser's built-in speech synthesis (no audio files yet).
// One thing speaks at a time; a queue of parts (e.g. verses) lets the Reader follow along.
import { useSyncExternalStore } from "react";

export interface SpeechPart { key: string; text: string }
interface State { id: string | null; part: string | null }
let state: State = { id: null, part: null };
const subs = new Set<() => void>();
const emit = (s: State) => { state = s; subs.forEach((f) => f()); };
let runToken = 0;

export const speechSupported = () => typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";

function pickVoice(): SpeechSynthesisVoice | null {
  const vs = window.speechSynthesis.getVoices();
  return vs.find((v) => /^en(-|_)/i.test(v.lang) && /natural|neural|online/i.test(v.name)) ?? vs.find((v) => /^en(-|_)(US|GB)/i.test(v.lang)) ?? vs.find((v) => /^en/i.test(v.lang)) ?? null;
}

export function stopSpeaking() {
  runToken++;
  if (speechSupported()) window.speechSynthesis.cancel();
  emit({ id: null, part: null });
}

/** Speak parts in order under one id; calling again with the same id stops it. */
export function toggleSpeak(id: string, parts: SpeechPart[], rate = 0.95) {
  if (!speechSupported()) return false;
  if (state.id === id) { stopSpeaking(); return true; }
  stopSpeaking();
  window.dispatchEvent(new Event("bible:speak")); // the narrator voice stops when the reading voice starts
  const token = runToken;
  const voice = pickVoice();
  const clean = parts.filter((p) => p.text.trim());
  if (!clean.length) return false;
  emit({ id, part: clean[0].key });
  clean.forEach((p, i) => {
    const u = new SpeechSynthesisUtterance(p.text.replace(/LORD/g, "Lord"));
    if (voice) u.voice = voice;
    u.lang = voice?.lang ?? "en-US";
    u.rate = rate;
    u.onstart = () => { if (token === runToken) emit({ id, part: p.key }); };
    u.onend = () => { if (token === runToken && i === clean.length - 1) emit({ id: null, part: null }); };
    u.onerror = () => { if (token === runToken && i === clean.length - 1) emit({ id: null, part: null }); };
    window.speechSynthesis.speak(u);
  });
  return true;
}

export function useSpeech() {
  return useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => state, () => state);
}
