// Acoustic presets: the space a scene happens in, and how distance changes a sound. The engine makes each preset's
// reverb from a locally synthesised impulse response (no recordings, no credits), so every remix is reproducible.
import type { Distance } from "@/content/cinema/types";

export interface Preset {
  id: string;
  /** reverb tail length (s) and how much of it is heard on a close source (0–1) */
  decay: number;
  wet: number;
  predelay: number; // ms
  /** high-frequency damping of the tail (Hz cut-off) */
  damp: number;
  /** a discrete slap echo off walls (ms, 0 = none) */
  slap: number;
  note: string;
}

export const PRESETS: Record<string, Preset> = {
  "dry": { id: "dry", decay: 0.3, wet: 0.03, predelay: 0, damp: 9000, slap: 0, note: "Title and disclaimer" },
  "open-plain-night": { id: "open-plain-night", decay: 0.7, wet: 0.08, predelay: 12, damp: 6000, slap: 0, note: "Open camp, almost no reflections" },
  "city-street-stone": { id: "city-street-stone", decay: 0.6, wet: 0.14, predelay: 8, damp: 7000, slap: 45, note: "Narrow street between stone walls" },
  "palace-hall": { id: "palace-hall", decay: 2.2, wet: 0.2, predelay: 30, damp: 4500, slap: 0, note: "Large stone hall" },
  "small-house": { id: "small-house", decay: 0.35, wet: 0.1, predelay: 4, damp: 6500, slap: 0, note: "Small room, dense early reflections" },
  "rooftop-night": { id: "rooftop-night", decay: 0.5, wet: 0.06, predelay: 10, damp: 6000, slap: 0, note: "Open roof, intimate voices, wide air" },
  "wall-exterior": { id: "wall-exterior", decay: 0.8, wet: 0.1, predelay: 10, damp: 5500, slap: 120, note: "Outside the city wall: slap echo off the stone" },
  "mountain": { id: "mountain", decay: 1.6, wet: 0.08, predelay: 40, damp: 4000, slap: 0, note: "Hills: long, sparse distant reflections" },
  "heavenly": { id: "heavenly", decay: 3.2, wet: 0.18, predelay: 70, damp: 3800, slap: 0, note: "The heavenly council: a vast, soft, long tail (Job 1; for the LORD's voice)" },
  "camp-morning": { id: "camp-morning", decay: 0.6, wet: 0.07, predelay: 10, damp: 8000, slap: 0, note: "Open camp in daylight" },
};

/** Distance → level, high-cut and extra room. Applied after per-line loudness matching. */
export const DISTANCE: Record<Distance, { gain: number; lowpass: number; wetMul: number }> = {
  intimate: { gain: 0, lowpass: 20000, wetMul: 0.6 },
  close: { gain: -0.5, lowpass: 20000, wetMul: 0.8 },
  near: { gain: -2, lowpass: 15000, wetMul: 1 },
  mid: { gain: -4.5, lowpass: 9000, wetMul: 1.6 },
  far: { gain: -8, lowpass: 5500, wetMul: 2.4 },
  distant: { gain: -13, lowpass: 3200, wetMul: 3.2 },
};

/** Performance level after loudness matching, so a whisper stays a whisper and a shout stays a shout (dB). */
export function performanceGain(b: { delivery?: { intensity?: number; whisper?: boolean; shout?: boolean }; text?: string }): number {
  const d = b.delivery ?? {};
  const tag = (b.text ?? "").toLowerCase();
  const whisper = d.whisper || /\[[^\]]*whisper/.test(tag);
  const shout = d.shout || /\[[^\]]*(shout|loud|barking)/.test(tag);
  const intensity = d.intensity ?? (whisper ? 0.25 : shout ? 0.9 : 0.55);
  // 0.55 (ordinary speech) → 0 dB; a whisper about −5 dB; a shout about +2.5 dB
  return Math.round((intensity - 0.55) * 14 * 10) / 10;
}
