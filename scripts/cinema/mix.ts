// The deterministic multitrack mixer. From a timeline (src/lib/cinema/timeline.ts) and the source files it renders
// five buses — dialogue, narrator, environment (+ distant human activity), effects, music — then masters the sum.
//  • Every source is first loudness-matched to a common reference (−20 LUFS), then given its intentional gain:
//    performance level, distance, and the bed/effect gains written in the script. Whispers stay whispers.
//  • Placement is explicit: each clip is delayed to its calculated start. Nothing starts "together" by accident.
//  • Reverb is convolution with the scene's locally made impulse response; distance adds high-cut and room.
//  • Ducking is an automation curve calculated from the timeline's speech (precise and repeatable), not a compressor.
//  • Master: gain to −16 LUFS, a true-peak limiter, MP3 256 kbps; the ENCODED file is measured, and the ceiling is
//    lowered and re-encoded if its true peak is above −1.5 dBTP. Stems keep the master gain so they add up.
// Everything is a remix of existing audio: changing a gain, a time, a reverb or a fade regenerates nothing.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { duration, ff, filterFile, hash, loudness } from "./audio";
import { presetIR } from "./procedural";
import type { Clip, Timeline } from "../../src/lib/cinema/timeline";

const R = 48000, REF = -20;
export const BUSES = ["dialogue", "narrator", "environment", "sfx", "music"] as const;
export type Bus = (typeof BUSES)[number];
export const busOf = (c: Clip): Bus => (c.layer === "human" ? (c.bed ? "environment" : "sfx") : c.layer === "transition" ? "sfx" : c.layer);

export interface MixOptions {
  out: string;
  /** ducking depth under speech, dB */
  /** sfx: optional dip for effects while someone speaks (0 or absent: effects are not ducked) */
  duck?: { music: number; environment: number; sfx?: number; attack: number; release: number; bridge: number };
  target?: { I: number; TP: number };
  /** cache for source measurements */
  cache?: string;
}

/* ── sources ── */
type Measured = Record<string, { I: number; d: number }>;
function measure(file: string, cachePath: string): { I: number; d: number } {
  const cache: Measured = existsSync(cachePath) ? JSON.parse(readFileSync(cachePath, "utf8")) : {};
  const key = `${file}|${existsSync(file) ? readFileSync(file).length : 0}`;
  if (!cache[key]) { const l = loudness(file); cache[key] = { I: Number.isFinite(l.I) ? l.I : -70, d: duration(file) }; writeFileSync(cachePath, JSON.stringify(cache, null, 1)); }
  return cache[key];
}
/** a seamless loop: the end crossfaded into the beginning, so repeating it has no seam (cached) */
export function loopable(file: string, dir: string, xf = 1.5): string {
  mkdirSync(dir, { recursive: true });
  const out = join(dir, `loop-${hash(`${file}|${xf}`)}.wav`);
  if (existsSync(out)) return out;
  const d = duration(file);
  const x = Math.min(xf, d / 4);
  ff(["-i", file, "-filter_complex",
    `[0:a]aformat=sample_rates=${R}:channel_layouts=stereo,asplit=2[a][b];` +
    `[a]atrim=start=${x}:end=${d - x},asetpts=PTS-STARTPTS[body];` +
    `[b]asplit=2[c][e];[c]atrim=start=${d - x},asetpts=PTS-STARTPTS,afade=t=out:d=${x}:curve=qsin[tail];[e]atrim=end=${x},asetpts=PTS-STARTPTS,afade=t=in:d=${x}:curve=qsin[head];` +
    `[tail][head]amix=inputs=2:normalize=0[seam];[body][seam]concat=n=2:v=0:a=1[out]`, "-map", "[out]", "-c:a", "pcm_f32le", out]);
  return out;
}

/* ── ducking automation ── */
export function speechSpans(clips: Clip[], bridge: number): [number, number][] {
  const spans = clips.filter((c) => c.layer === "dialogue" || c.layer === "narrator").map((c) => [c.start, c.end] as [number, number]).sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [];
  for (const s of spans) { const last = out[out.length - 1]; if (last && s[0] - last[1] <= bridge) last[1] = Math.max(last[1], s[1]); else out.push([...s]); }
  return out;
}
/** an ffmpeg volume expression: 0 dB outside speech, −depth dB inside, with attack/release ramps */
export function duckExpr(spans: [number, number][], depth: number, attack: number, release: number): string {
  if (!spans.length || depth <= 0) return "1";
  const f = spans.map(([a, b]) => `clip((t-${(a - attack).toFixed(3)})/${attack},0,1)*clip((${(b + release).toFixed(3)}-t)/${release},0,1)`);
  // balanced tree of max() so long episodes stay within expression limits
  const tree = (xs: string[]): string => (xs.length === 1 ? xs[0] : `max(${tree(xs.slice(0, xs.length >> 1))},${tree(xs.slice(xs.length >> 1))})`);
  return `pow(10,-${depth}*${tree(f)}/20)`;
}

const db = (x: number) => x.toFixed(2);
/** constant-power balance for a stereo source */
const balance = (p: number) => { const a = ((p + 1) * Math.PI) / 4; return { l: Math.cos(a) * Math.SQRT2, r: Math.sin(a) * Math.SQRT2 }; };

/* ── one bus ── */
function renderBus(name: string, clips: Clip[], files: (asset: string) => string, total: number, dir: string, cache: string, duck: string | null): string {
  const out = join(dir, `bus-${name}.wav`);
  const used = new Map<string, number>();
  const irUse = (p: string) => { const k = used.get(p) ?? 0; used.set(p, k + 1); return k; };
  if (!clips.length) { ff(["-f", "lavfi", "-i", `anullsrc=r=${R}:cl=stereo`, "-t", String(total), "-c:a", "pcm_f32le", out]); return out; }
  const inputs: string[] = [], chains: string[] = [], labels: string[] = [];
  const irIndex = new Map<string, { idx: number; uses: number }>();
  clips.forEach((c) => { if (c.wet > 0.005 && !irIndex.has(c.preset)) irIndex.set(c.preset, { idx: -1, uses: 0 }); });
  clips.forEach((c) => { if (c.wet > 0.005) irIndex.get(c.preset)!.uses++; });
  let n = 0;
  for (const c of clips) {
    let src = files(c.asset);
    if (c.loop) src = loopable(src, join(dir, "..", "loops"));
    const m = measure(src, cache);
    const norm = REF - m.I; // loudness match first…
    const g = norm + c.gain; // …then the intended level
    if (c.loop || c.skip + c.duration > m.d + 0.01) inputs.push("-stream_loop", "-1");
    inputs.push("-i", src);
    const i = n++, bal = balance(c.pan), ms = Math.round(c.start * 1000);
    const fo = Math.min(c.fadeOut, c.duration / 2), fi = Math.min(c.fadeIn, c.duration / 2);
    let chain = `[${i}:a]aformat=sample_rates=${R}:channel_layouts=stereo,atrim=start=${c.skip}:duration=${c.duration.toFixed(3)},asetpts=PTS-STARTPTS,volume=${db(g)}dB`;
    // "divine": the voice as recorded, made deeper and fuller — a low-shelf boost, a little warmth, a gentle compressor
    // (owner on Job 1 v2: "like the original one, but really deep and loud"; the level itself is the beat's gain)
    if (c.voiceFx === "divine") chain += `,bass=g=7:f=120:w=0.7,equalizer=f=300:t=q:w=1.2:g=2,treble=g=-2:f=6000,acompressor=threshold=-20dB:ratio=3:attack=8:release=180:makeup=2`;
    if (c.lowpass < 19000) chain += `,lowpass=f=${c.lowpass}`;
    if (Math.abs(c.pan) > 0.01) chain += `,pan=stereo|c0=${bal.l.toFixed(3)}*c0|c1=${bal.r.toFixed(3)}*c1`;
    chain += `,afade=t=in:d=${fi.toFixed(3)},afade=t=out:st=${(c.duration - fo).toFixed(3)}:d=${fo.toFixed(3)}`;
    if (c.wet > 0.005) {
      chain += `,asplit=2[d${i}][w${i}]`;
      chains.push(chain);
      chains.push(`[w${i}][ir_${c.preset}_${irUse(c.preset)}]afir=dry=0:wet=1:irnorm=2,volume=${c.wet.toFixed(3)}[r${i}]`);
      chains.push(`[d${i}][r${i}]amix=inputs=2:normalize=0:duration=longest,adelay=${ms}|${ms}[c${i}]`);
    } else {
      chains.push(`${chain},adelay=${ms}|${ms}[c${i}]`);
    }
    labels.push(`[c${i}]`);
  }
  // impulse responses, each split for every clip that uses it
  for (const [preset, info] of irIndex) {
    inputs.push("-i", presetIR(preset, join(dir, "..", "ir")));
    info.idx = n++;
    chains.unshift(`[${info.idx}:a]aformat=sample_rates=${R}:channel_layouts=stereo,asplit=${info.uses}${Array.from({ length: info.uses }, (_, k) => `[ir_${preset}_${k}]`).join("")}`);
  }
  const sum = `${labels.join("")}amix=inputs=${labels.length}:normalize=0:dropout_transition=0,aresample=async=1:first_pts=0,apad=whole_dur=${total.toFixed(3)},atrim=0:${total.toFixed(3)}${duck ? `,volume='${duck}':eval=frame` : ""}[out]`;
  const gf = join(dir, `bus-${name}.filter.txt`);
  writeFileSync(gf, `${chains.join(";\n")};\n${sum}`);
  ff([...inputs, ...filterFile(gf), "-map", "[out]", "-c:a", "pcm_f32le", out]);
  return out;
}

export interface MixResult { buses: Record<Bus, string>; full: string; mp3: string; dialogueOnly: string; stems: Record<Bus, string>; masterGain: number; ceiling: number; encoded: { I: number; LRA: number; TP: number } }

export function mix(t: Timeline, files: (asset: string) => string, o: MixOptions): MixResult {
  const dir = o.out; mkdirSync(dir, { recursive: true }); mkdirSync(join(dir, "stems"), { recursive: true });
  const cache = o.cache ?? join(dir, "..", "measure.json");
  const dk = o.duck ?? { music: 7, environment: 3, attack: 0.25, release: 0.9, bridge: 1.2 };
  const target = o.target ?? { I: -16, TP: -1.5 };
  const spans = speechSpans(t.clips, dk.bridge);
  const total = t.duration;
  const buses = {} as Record<Bus, string>;
  for (const bus of BUSES) {
    const cs = t.clips.filter((c) => busOf(c) === bus);
    // only clips marked duck are lowered: split the bus into ducked and steady parts
    if (bus === "music" || bus === "environment") {
      const ducked = cs.filter((c) => c.duck), steady = cs.filter((c) => !c.duck);
      const a = renderBus(`${bus}-ducked`, ducked, files, total, dir, cache, duckExpr(spans, bus === "music" ? dk.music : dk.environment, dk.attack, dk.release));
      const b = renderBus(`${bus}-steady`, steady, files, total, dir, cache, null);
      const out = join(dir, `bus-${bus}.wav`);
      ff(["-i", a, "-i", b, "-filter_complex", "[0:a][1:a]amix=inputs=2:normalize=0[o]", "-map", "[o]", "-c:a", "pcm_f32le", out]);
      buses[bus] = out;
    } else buses[bus] = renderBus(bus, cs, files, total, dir, cache, bus === "sfx" && dk.sfx ? duckExpr(spans, dk.sfx, dk.attack, dk.release) : null);
  }
  // sum
  const full = join(dir, "full.wav");
  ff([...BUSES.flatMap((b) => ["-i", buses[b]]), "-filter_complex", `${BUSES.map((_, i) => `[${i}:a]`).join("")}amix=inputs=${BUSES.length}:normalize=0[o]`, "-map", "[o]", "-c:a", "pcm_f32le", full]);
  const pre = loudness(full);
  const masterGain = Math.round((target.I - pre.I) * 100) / 100;
  // master: gain, true-peak limiter, encode; measure the encoded file and tighten the ceiling if needed
  const mp3 = join(dir, `${t.id}.mp3`), master = join(dir, "master.wav");
  let ceiling = target.TP - 0.6, encoded = { I: NaN, LRA: NaN, TP: 99 };
  for (let k = 0; k < 5; k++) {
    ff(["-i", full, "-af", `volume=${db(masterGain)}dB,alimiter=limit=${Math.pow(10, ceiling / 20).toFixed(4)}:attack=3:release=60:asc=1:level=disabled`, "-c:a", "pcm_s24le", master]);
    ff(["-i", master, "-ar", String(R), "-c:a", "libmp3lame", "-b:a", "256k", mp3]);
    encoded = loudness(mp3);
    if (encoded.TP <= target.TP) break;
    ceiling -= encoded.TP - target.TP + 0.2;
  }
  // stems at the master gain (unlimited), lossless; and a dialogue-only review MP3
  const stems = {} as Record<Bus, string>;
  for (const b of BUSES) { stems[b] = join(dir, "stems", `${b}.flac`); ff(["-i", buses[b], "-af", `volume=${db(masterGain)}dB`, "-c:a", "flac", "-sample_fmt", "s32", stems[b]]); }
  const dialogueOnly = join(dir, "dialogue-only.mp3");
  ff(["-i", buses.dialogue, "-i", buses.narrator, "-filter_complex", `[0:a][1:a]amix=inputs=2:normalize=0,volume=${db(masterGain)}dB,alimiter=limit=${Math.pow(10, ceiling / 20).toFixed(4)}:level=disabled[o]`, "-map", "[o]", "-ar", String(R), "-c:a", "libmp3lame", "-b:a", "256k", dialogueOnly]);
  return { buses, full, mp3, dialogueOnly, stems, masterGain, ceiling: Math.round(ceiling * 100) / 100, encoded };
}
