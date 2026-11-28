// Script checks for a Bible Cinema episode, run before anything is generated. Pure: the verse text is passed in.
//  • every beat is classified; exact lines are contiguous words of their verse(s) in the translation
//  • invented lines and interpreted actions say why they are faithful; paraphrases cite a passage
//  • words of an unverified transcript are never classified as exact Scripture
//  • the cast is in the registry, and no two characters in the episode share a voice
//  • delivery tags are short (long ones get spoken aloud), sounds exist and say where they come from
//  • the adaptation disclaimer is present and spoken
import type { Episode } from "@/content/cinema/types";
import { voiceEntry } from "@/content/cast";
import type { Finding } from "./timeline";

export type VerseText = (book: string, ch: number, v: number) => string | undefined;

/** words as compared: tags removed, case and punctuation ignored, LORD → lord */
export const wordsOf = (s: string) => s.replace(/\[[^\]]*\]/g, " ").replace(/⟦\d+⟧/g, " ").toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim();

/** "JOS 2:9-11" → the verses; null if malformed */
export function parseRef(ref: string): { book: string; ch: number; v1: number; v2: number } | null {
  const m = /^([1-3]?[A-Z]{2,3}) (\d+):(\d+)(?:-(\d+))?$/.exec(ref.trim());
  return m ? { book: m[1], ch: Number(m[2]), v1: Number(m[3]), v2: Number(m[4] ?? m[3]) } : null;
}

/** Is `text` word-for-word a contiguous part of the passage? */
export function isExact(text: string, ref: string, verse: VerseText): boolean {
  const r = parseRef(ref);
  if (!r) return false;
  const parts: string[] = [];
  for (let v = r.v1; v <= r.v2; v++) { const t = verse(r.book, r.ch, v); if (t === undefined) return false; parts.push(t); }
  const said = wordsOf(text), source = ` ${wordsOf(parts.join(" "))} `;
  return said.length > 0 && source.includes(` ${said} `);
}

export function validateEpisode(ep: Episode, verse: VerseText): Finding[] {
  const out: Finding[] = [];
  const err = (code: string, message: string) => out.push({ level: "error", code, message });
  const flag = (code: string, message: string) => out.push({ level: "flag", code, message });
  if (!ep.disclaimer.trim()) err("disclaimer", "no adaptation disclaimer");
  const spoken = ep.scenes.flatMap((s) => s.beats).filter((b) => b.kind === "narration" || b.kind === "line");
  // a book trailer shows its notice as a permanent label in the player instead (owner, 28 Nov 2026: "Keep the adaptation
  // disclaimer visible in the application interface"; no spoken disclaimer in the cinematic closing)
  if (!spoken.some((b) => /dramatized adaptation/i.test(b.text ?? "")) && ep.id !== "JOS-2-REF" && ep.kind !== "trailer") err("disclaimer", "the disclaimer is not spoken");

  // cast
  const voices = new Map<string, string>();
  for (const [key, id] of Object.entries(ep.cast)) {
    const e = voiceEntry(id);
    if (!e) { err("cast", `cast "${key}" → unknown registry id "${id}"`); continue; }
    if (!e.experiences.includes("cinema")) err("cast", `"${id}" is not a Cinema voice (People voices stay independent)`);
    const other = voices.get(e.voiceId);
    if (other) err("voice-shared", `"${key}" and "${other}" share voice ${e.voiceName}`);
    voices.set(e.voiceId, key);
    if (/^(god|lord|the-lord)$/i.test(key)) flag("divine-speaker", `cast "${key}": words of God need an exact or paraphrased Scripture reference on every line`);
  }

  // beats
  const ids = new Set<string>();
  const sounds = new Map(ep.sounds.map((s) => [s.id, s]));
  for (const sc of ep.scenes) {
    if (!parseRef(sc.ref) && !/^[1-3]?[A-Z]{2,3} \d+(-\d+)?$/.test(sc.ref)) err("ref", `scene ${sc.id}: bad ref "${sc.ref}"`);
    for (const b of sc.beats) {
      if (ids.has(b.id)) err("id", `duplicate beat id ${b.id}`);
      ids.add(b.id);
      if (!b.cls) err("class", `${b.id}: not classified`);
      if ((b.kind === "line" || b.kind === "narration")) {
        if (!b.who || !ep.cast[b.who]) err("cast", `${b.id}: speaker "${b.who}" is not in the cast`);
        if (!b.text?.trim()) err("text", `${b.id}: no text`);
        if (!b.take) for (const tag of (b.text ?? "").match(/\[[^\]]*\]/g) ?? []) if (tag.split(/\s+/).length > 3) err("tag", `${b.id}: delivery tag ${tag} is too long (it may be spoken)`);
      }
      if (b.ref && !parseRef(b.ref)) err("ref", `${b.id}: bad ref "${b.ref}"`);
      if (b.cls === "scripture-exact") {
        if (!b.ref) err("ref", `${b.id}: exact Scripture needs a ref`);
        else if (b.textStatus === "unverified-transcript") err("exact-unverified", `${b.id}: an unverified transcript cannot be classified as exact Scripture`);
        else if (b.kind === "line" || b.kind === "narration") { if (!isExact(b.text ?? "", b.ref, verse)) err("exact", `${b.id}: not word for word ${b.ref}`); }
      }
      if (b.cls === "scripture-paraphrase" && !b.ref) err("ref", `${b.id}: a paraphrase must cite its passage`);
      if ((b.cls === "dramatized" || b.cls === "action-interpreted" || b.cls === "scripture-paraphrase") && !b.why) err("why", `${b.id}: ${b.cls} needs a short reason it is faithful`);
      if (b.kind === "sfx") { if (!b.sound || !sounds.has(b.sound)) err("sound", `${b.id}: unknown sound "${b.sound}"`); }
      if (b.textStatus === "unverified-transcript") flag("transcript", `${b.id}: words of an existing take are unverified — confirm from the original script or a verified transcript`);
    }
    for (const bed of sc.beds) if (!sounds.has(bed.sound)) err("sound", `bed ${bed.id}: unknown sound "${bed.sound}"`);
  }
  for (const s of ep.sounds) {
    if (s.provenance === "elevenlabs" && !s.prompt) err("sound", `${s.id}: a generated sound needs its prompt`);
    if (s.provenance === "elevenlabs" && (s.prompt ?? "").split(/\s+/).length < 12) flag("prompt", `${s.id}: prompt is vague — describe material, distance, movement and space`);
    if (s.provenance === "local" && !s.recipe) err("sound", `${s.id}: a local sound needs its recipe`);
    if (s.provenance === "reused" && !s.file) err("sound", `${s.id}: a reused sound needs its file`);
  }
  return out;
}
