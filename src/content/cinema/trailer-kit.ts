// The Big Picture — shared parts of every book trailer, in the standard the owner approved with Daniel v2
// ("Faith Before Kings", 28 Nov 2026):
//   opening — the collection signature (first 6 s of sig-bc), “The book of [Book].”, a pause, the book’s own hook
//   closing — “The book of [Book].”, the trailer’s title, the book’s closing statement,
//             “Listen now… in Scripture Audio and Bible Cinema.”, “Experience the story. Discover the Word.”,
//             the collection signature (from 6 s of sig-bc)
// The tagline and “Listen now…” are the same recordings in every trailer (same text, direction and voice = cached).
import type { Beat, Bed, Scene, Sound } from "./types";

type Extra = Partial<Beat>;
/** the trailer voice's own line (not Scripture): the passage it reflects goes in `why` */
export const V = (id: string, text: string, why: string, extra: Extra = {}): Beat => ({ id, kind: "narration", who: "narrator", text, cls: "dramatized", why, ...extra });
/** a character speaking Scripture word for word */
export const L = (id: string, who: string, ref: string, text: string, extra: Extra = {}): Beat => ({ id, kind: "line", who, text, cls: "scripture-exact", ref, distance: "near", ...extra });
/** the LORD, word for word: his own voice in the heavenly space, with the divine treatment */
export const G = (id: string, ref: string, text: string, extra: Extra = {}): Beat => L(id, "lord", ref, text, { distance: "close", space: "heavenly", voiceFx: "divine", gain: 4, ...extra });
/** a sound effect beat (staging) */
export const S = (id: string, sound: string, why: string, extra: Extra = {}): Beat => ({ id, kind: "sfx", sound, cls: "action-interpreted", why, distance: "mid", ...extra });
export const hush = (id: string, seconds: number, why: string): Beat => ({ id, kind: "silence", seconds, cls: "dramatized", why });
export const env = (id: string, sound: string, gain = -24, extra: Partial<Bed> = {}): Bed => ({ id, layer: "environment", sound, gain, lead: 0.5, fadeIn: 1.0, fadeOut: 1.0, duck: true, loop: true, ...extra });
export const mus = (id: string, sound: string, gain = -14, extra: Partial<Bed> = {}): Bed => ({ id, layer: "music", sound, gain, fadeIn: 1.5, fadeOut: 1.5, duck: true, ...extra });
export const sc = (id: string, title: string, ref: string, purpose: string, preset: string, beds: Bed[], beats: Beat[]): Scene => ({ id, title, ref, purpose, preset, beds, beats });
export const fx = (id: string, prompt: string): Sound => ({ id, layer: "sfx", provenance: "elevenlabs", model: "eleven_text_to_sound_v3", prompt, cls: "action-interpreted" });
export const bedSound = (id: string, prompt: string): Sound => ({ id, layer: "environment", provenance: "elevenlabs", model: "eleven_text_to_sound_v3", seconds: 15, loop: true, prompt: `${prompt} Seamless loop. No music, no clear words.`, cls: "atmosphere" });
export const local = (id: string, layer: Sound["layer"], recipe: string, seconds: number, note: string, loop = false): Sound => ({ id, layer, provenance: "local", recipe, seconds, loop, cls: "atmosphere", note });
/** a book's own motif score: one melody that develops across the trailer; `arc` says what each part of it carries */
export const motif = (id: string, seconds: number, book: string, arc: string): Sound => ({ id, layer: "music", provenance: "elevenlabs", model: "music_v2_5", seconds, cls: "atmosphere",
  prompt: `Original cinematic trailer score for the book of ${book}, instrumental only, built on ONE recurring melody that develops: ${arc} Ancient Near Eastern colour (ney, oud, frame drum, low strings), no vocals, no pop drums, not imitating any existing film score.` });

/** free local sounds every trailer may use */
export const KIT_LOCAL: Sound[] = [
  local("loc-kt-wind", "environment", "wind", 30, "Wind over open land.", true),
  local("loc-kt-insects", "environment", "insects", 20, "Night insects.", true),
  local("loc-kt-room", "environment", "room-tone", 20, "A quiet room.", true),
  local("loc-kt-steps", "sfx", "roof-steps", 3.2, "Footsteps."),
  local("loc-kt-away", "sfx", "steps-away", 3.5, "Footsteps walking away."),
  local("loc-kt-cloth", "sfx", "cloth", 1.4, "Fabric moving."),
];

/** the standard opening scene: the signature, the book's name, a pause, then the book's own hook (`beats`) */
export function opening(book: string, title: string, ref: string, purpose: string, preset: string, beds: Bed[], beats: Beat[]): Scene {
  return sc("s1", title, ref, purpose, preset, [{ id: "b1-sig", layer: "music", sound: "sig-bc", gain: -6, to: "1.2", tail: 2.0, fadeIn: 0.1, fadeOut: 1.0, duck: true }, ...beds], [
    hush("1.1", 2.2, "The collection’s signature plays alone before the book’s name (sound design)."),
    V("1.2", `[deep, slow] The book of ${book}.`, "The book’s name: the collection’s standard opening.", { gap: 1.6 }),
    ...beats,
  ]);
}
/** the standard closing scene */
export function closing(id: string, book: string, ref: string, title: string, statement: string, statementWhy: string): Scene {
  return sc(id, title, ref, "The book’s name, its message, and the collection’s signature.", "dry", [{ id: `b${id.slice(1)}-sig`, layer: "music", sound: "sig-bc", gain: -7, from: `${id.slice(1)}.5`, lead: 0.6, skip: 6, tail: 3.4, fadeIn: 0.3, fadeOut: 2.4, duck: true }], [
    V(`${id.slice(1)}.1`, `[deep, slow] The book of ${book}.`, "The book’s name again: the collection’s standard closing.", { gap: 0.5 }),
    V(`${id.slice(1)}.2`, `[dignified] ${title}.`, "The trailer’s title.", { gap: 0.9 }),
    V(`${id.slice(1)}.3`, `[full, certain] ${statement}`, statementWhy, { gap: 0.8 }),
    V(`${id.slice(1)}.4`, "[low, warm] Listen now… in Scripture Audio and Bible Cinema.", "Points to the book’s chapters in this app (part of every trailer’s closing).", { gap: 0.9 }),
    V(`${id.slice(1)}.5`, "[warm, resolute] Experience the story. Discover the Word.", "The collection’s permanent closing phrase (one recording, reused by every trailer).", { gap: 0 }),
  ]);
}
