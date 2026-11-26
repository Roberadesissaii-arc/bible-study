// Where every asset of an episode comes from, and the cache key of anything that would be generated.
// A key covers exactly what changes the audio: provider, model, voice, the text as sent (after pronunciation
// respelling), settings, pronunciation version, seed, neighbouring context and asset version. Change one, and only
// that asset is made again; change a gain, a time or a reverb, and nothing is.
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { hash, ff } from "./audio";
import { cutFrom, renderRecipe } from "./procedural";
import { voiceEntry } from "../../src/content/cast";
import { PRONOUNCE, forVoice } from "../../src/content/pronounce";
import type { Beat, Episode, Sound } from "../../src/content/cinema/types";
import { chapterVerses } from "../../src/lib/corpus";
import type { BookData } from "../../src/lib/corpus";

export const PRONOUNCE_VERSION = hash(JSON.stringify(PRONOUNCE)).slice(0, 8);
const GEN = ".data/cinema/assets";

export interface KeyInput { provider: string; model: string; voiceId?: string; text?: string; prompt?: string; settings?: unknown; pronunciation?: string; seed?: number; context?: string; version?: number }
export const assetKey = (k: KeyInput) => hash(JSON.stringify([k.provider, k.model, k.voiceId ?? "", k.text ?? "", k.prompt ?? "", k.settings ?? null, k.pronunciation ?? "", k.seed ?? null, k.context ?? "", k.version ?? 1]));

/** the generation request a beat would make (nothing is sent here) */
export function lineRequest(ep: Episode, b: Beat) {
  const v = voiceEntry(ep.cast[b.who!]);
  const text = forVoice(b.text ?? "");
  const key = assetKey({ provider: "elevenlabs", model: v?.models[0] ?? "eleven_v4", voiceId: v?.voiceId, text, settings: v?.settings ?? { stability: 0.35, similarity_boost: 0.8 }, pronunciation: PRONOUNCE_VERSION });
  return { key, voice: v, text, file: join(GEN, `${key}.mp3`) };
}
export function soundRequest(s: Sound) {
  const key = assetKey({ provider: "elevenlabs", model: s.model ?? "eleven_text_to_sound_v3", prompt: s.prompt, settings: { seconds: s.seconds ?? null, loop: !!s.loop } });
  return { key, file: join(GEN, `${key}.mp3`) };
}

/** a free stand-in of the right length (proves timing before anything is paid for) */
function placeholder(kind: "speech" | "sfx" | "music" | "bed", seconds: number): string {
  const f = join(".data/cinema/placeholder", `${kind}-${seconds.toFixed(2)}.wav`);
  if (existsSync(f)) return f;
  mkdirSync(join(".data/cinema/placeholder"), { recursive: true });
  const src = kind === "speech" ? `aevalsrc='0.3*sin(2*PI*180*t)*(0.6+0.4*sin(2*PI*4*t))':s=48000:d=${seconds}`
    : kind === "music" ? `aevalsrc='0.15*(sin(2*PI*146.8*t)+sin(2*PI*220*t))':s=48000:d=${seconds}`
    : `anoisesrc=d=${seconds}:c=pink:r=48000:a=${kind === "bed" ? 0.1 : 0.3}`;
  ff(["-f", "lavfi", "-i", src, "-ac", "2", "-c:a", "pcm_f32le", f]);
  return f;
}

export type Resolved = { file: string; provenance: Sound["provenance"] | "placeholder"; note?: string };
/** Find the file for every asset the timeline uses. Generated assets that don't exist yet are missing (or stand-ins). */
export function resolveAssets(ep: Episode, opts: { placeholders?: boolean; guess?: (asset: string) => number } = {}): { files: Map<string, Resolved>; missing: string[] } {
  const files = new Map<string, Resolved>(), missing: string[] = [];
  const sounds = new Map(ep.sounds.map((s) => [s.id, s]));
  for (const sc of ep.scenes) for (const b of sc.beats) {
    if (b.kind !== "line" && b.kind !== "narration") continue;
    if (b.take) { if (existsSync(b.take)) files.set(b.id, { file: b.take, provenance: "reused", note: "approved take" }); else missing.push(`${b.id} (take ${b.take})`); continue; }
    const r = lineRequest(ep, b);
    if (existsSync(r.file)) files.set(b.id, { file: r.file, provenance: "elevenlabs" });
    else if (opts.placeholders) files.set(b.id, { file: placeholder("speech", Math.max(0.6, (opts.guess?.(b.id) ?? 2))), provenance: "placeholder" });
    else missing.push(`${b.id} (to be recorded)`);
  }
  const used = new Set(ep.scenes.flatMap((sc) => [...sc.beats.filter((b) => b.kind === "sfx").map((b) => b.sound!), ...sc.beds.map((x) => x.sound)]));
  for (const id of used) {
    const s = sounds.get(id);
    if (!s) { missing.push(`${id} (unknown sound)`); continue; }
    if (s.provenance === "reused" || s.provenance === "licensed") { if (s.file && existsSync(s.file)) files.set(id, { file: s.file, provenance: s.provenance }); else missing.push(`${id} (file ${s.file})`); continue; }
    if (s.provenance === "local") {
      const cut = /^cut:([^:]+):/.exec(s.recipe ?? "");
      if (cut) { const src = sounds.get(cut[1])?.file; if (src && existsSync(src)) files.set(id, { file: cutFrom(src, 0, s.seconds ?? 12), provenance: "local", note: `cut from ${cut[1]}` }); else missing.push(`${id} (source for cut)`); }
      else files.set(id, { file: renderRecipe(s.recipe!, s.seconds ?? 10), provenance: "local", note: `recipe ${s.recipe}` });
      continue;
    }
    const r = soundRequest(s);
    if (existsSync(r.file)) files.set(id, { file: r.file, provenance: "elevenlabs" });
    else if (opts.placeholders) files.set(id, { file: placeholder(s.layer === "music" ? "music" : s.loop ? "bed" : "sfx", s.seconds ?? 5), provenance: "placeholder" });
    else missing.push(`${id} (to be generated)`);
  }
  return { files, missing };
}

/** Verse text for the validators, read from the bundled WEB files. */
export function verseReader(ed = "web") {
  const books = new Map<string, Map<string, string>>();
  return (book: string, ch: number, v: number) => {
    if (!books.has(book)) {
      const f = join("public", "data", ed, `${book}.json`);
      const m = new Map<string, string>();
      if (existsSync(f)) for (const c of (JSON.parse(readFileSync(f, "utf8")) as BookData).chapters) for (const x of chapterVerses(c)) m.set(`${x.ch}:${x.v}`, `${m.get(`${x.ch}:${x.v}`) ?? ""} ${x.text}`.trim());
      books.set(book, m);
    }
    return books.get(book)!.get(`${ch}:${v}`);
  };
}
