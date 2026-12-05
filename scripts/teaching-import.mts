// Adds a teaching recorded elsewhere (e.g. made by the owner in ElevenLabs) to Storage, ready for teachings.ts:
// keeps the original untouched (.data/teach/<id>.original.mp3), levels a copy to −16 LUFS with a gentle true-peak
// limiter (only the loudest moments are touched) and a two-pass linear loudness normalisation, measures it and its
// 60-bar waveform, and, unless --local, uploads it as teachings/<id>.mp3.
// --intro lays the Scripture Audio opening sound (the soft drum and strings every teaching starts with) under the
// start, the voice entering at 1.8 s, as in teaching-make.mts.
// --podcast stores it as a podcast episode instead (podcasts/<id>.mp3, served by /api/podcast/<id>.mp3).
//   npx tsx --tsconfig tsconfig.app.json scripts/teaching-import.mts <id> <file.mp3> [--intro] [--podcast] [--local]
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { join } from "node:path";
import { setRuntime, runtime } from "../server/runtime";
import { supabaseRuntime } from "../server/supabase-runtime";

const [id, src] = process.argv.slice(2).filter((a) => !a.startsWith("--")), LOCAL = process.argv.includes("--local"), INTRO = process.argv.includes("--intro");
const DIR = process.argv.includes("--podcast") ? "podcasts" : "teachings";
if (!id || !src) { console.error("usage: teaching-import.mts <id> <file.mp3> [--local]"); process.exit(1); }
const OUT = join(".data", "teach"); mkdirSync(OUT, { recursive: true });
const original = join(OUT, `${id}.original.mp3`), out = join(OUT, `${id}.mp3`);
copyFileSync(src, original);
const stats = (f: string, af = "ebur128=peak=true:framelog=quiet") => spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", f, "-af", af, "-f", "null", "-"], { encoding: "utf8" }).stderr.split("Summary:").pop() ?? "";
const num = (s: string, re: RegExp) => Number(re.exec(s)?.[1]);
const before = stats(original);
const I0 = num(before, /I:\s+(-?[\d.]+) LUFS/);
if (!Number.isFinite(I0) || I0 < -60) throw new Error(`couldn't measure the loudness of ${src} (${I0} LUFS)`); // never level (or upload) silence
// raise to about −16, catching only the peaks that would pass −2 dBFS (fast attack, smooth release)
const gain = (-16 - I0).toFixed(2);
const pre = join(OUT, `${id}.pre.wav`);
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", original, "-af", `volume=${gain}dB,alimiter=limit=0.79:attack=3:release=80:level=false`, pre]);
const intro = INTRO ? readdirSync(".data/drama-parts").find((f) => /^i-.*\.mp3$/.test(f)) : undefined;
if (INTRO && !intro) throw new Error("the opening sound isn't in .data/drama-parts");
if (intro) {
  // the opening under the start, at the same level and timing as the Gemini teachings
  const withIntro = join(OUT, `${id}.intro.wav`);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", join(".data/drama-parts", intro), "-i", pre, "-filter_complex", "[0:a]aformat=sample_rates=44100:channel_layouts=mono,volume=0.32,afade=t=out:st=4:d=2.5[a];[1:a]aformat=sample_rates=44100:channel_layouts=mono,adelay=1800[b];[a][b]amix=inputs=2:normalize=0:duration=longest[o]", "-map", "[o]", withIntro]);
  rmSync(pre); copyFileSync(withIntro, pre); rmSync(withIntro);
}
const m = JSON.parse(/\{[\s\S]*\}/.exec(spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", pre, "-af", "loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], { encoding: "utf8" }).stderr)![0]) as Record<string, string>;
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", pre, "-af", `loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`, "-ar", "44100", "-c:a", "libmp3lame", "-b:a", "192k", out]);
rmSync(pre, { force: true });
const after = stats(out);
const seconds = Math.round(Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out]).toString()) * 10) / 10;
// the waveform: 60 bars from the RMS of each slice, spread over 0.25..1
const pcm = execFileSync("ffmpeg", ["-v", "error", "-i", out, "-ac", "1", "-ar", "8000", "-f", "s16le", "-"], { maxBuffer: 1 << 28 });
const n = pcm.length / 2, rms: number[] = [];
for (let b = 0; b < 60; b++) { const a = Math.floor((b * n) / 60), z = Math.floor(((b + 1) * n) / 60); let s = 0; for (let i = a; i < z; i++) { const x = pcm.readInt16LE(i * 2); s += x * x; } rms.push(Math.sqrt(s / Math.max(1, z - a))); }
const lo = Math.min(...rms), hi = Math.max(...rms) || 1;
const peaks = rms.map((r) => Math.round((0.25 + (0.75 * (r - lo)) / (hi - lo || 1)) * 100) / 100);
if (!LOCAL) {
  const env: Record<string, string> = {};
  for (const l of readFileSync(".env.local", "utf8").split(/\r?\n/)) { const mm = /^([A-Z0-9_]+)=(.*)$/.exec(l); if (mm) env[mm[1]] = mm[2].trim(); }
  setRuntime(supabaseRuntime(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY, env));
  await runtime().put(`${DIR}/${id}.mp3`, readFileSync(out), "audio/mpeg");
}
const fmt = (s: string) => `${num(s, /I:\s+(-?[\d.]+) LUFS/)} LUFS, LRA ${num(s, /LRA:\s+([\d.]+) LU/)} LU, true peak ${num(s, /Peak:\s+(-?[\d.]+) dBFS/)} dBTP`;
writeFileSync(join(OUT, `${id}.json`), JSON.stringify({ id, seconds, peaks, before: fmt(before), after: fmt(after) }, null, 1));
console.log(`${id}${intro ? " (with the opening sound)" : ""}: ${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, "0")} · original ${fmt(before)} → ${fmt(after)} · ${LOCAL ? "local only" : `uploaded to ${DIR}/${id}.mp3`}`);
