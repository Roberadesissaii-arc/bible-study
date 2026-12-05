// Adds the closing music to a teaching (owner, 2 Dec 2026: "all of the teaching should have a closing… fade in fade out
// music"). The warm pad behind Scripture Audio (public/sounds/scripture-bed.mp3, made locally) fades in as the closing
// words begin — "Thank you for joining this Bible teaching…", or the last paragraph, at most the last 25 s — sits about
// 14 LU under the voice, rises after the last word, and fades out. The recording without the closing is kept as
// .data/teach/<id>.pre-outro.mp3 and every run starts from it, so running again never stacks two closings.
//   npx tsx --tsconfig tsconfig.app.json scripts/teaching-outro.mts <id> [--local]
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { join } from "node:path";
import { setRuntime, runtime } from "../server/runtime";
import { supabaseRuntime } from "../server/supabase-runtime";
import TEXT from "../src/content/teachings-text.json";

const id = process.argv[2], LOCAL = process.argv.includes("--local");
if (!id) { console.error("usage: teaching-outro.mts <id> [--local]"); process.exit(1); }
const OUT = join(".data", "teach"), cur = join(OUT, `${id}.mp3`), pre = join(OUT, `${id}.pre-outro.mp3`);
if (!existsSync(pre)) copyFileSync(cur, pre);
const paras = ((TEXT as Record<string, (string | { text: string })[]>)[id] ?? []).map((p) => (typeof p === "string" ? p : p.text).replace(/<[^>]+>/g, " ").trim());
const thanks = [...paras].reverse().find((p) => /^thank you for joining/i.test(p));
const phrase = thanks ?? paras[paras.length - 1];
const t = JSON.parse(execFileSync("python", ["-I", ".data/cinema/tools/outro-times.py", pre, phrase], { encoding: "utf8", env: { ...process.env, PYTHONIOENCODING: "utf-8" }, stdio: ["ignore", "pipe", "ignore"] }).trim().split("\n").pop()!) as { start: number | null; voice_end: number; duration: number; matched: string };
const ve = t.voice_end;
const t0 = Math.max(0, Math.max((t.start ?? ve - 12) - 1.0, ve - 25)); // the music enters a moment before the closing words
const total = Math.max(t.duration, ve + 8), len = total - t0, A = ve - t0 + 0.3;
const G1 = 10 ** (6 / 20), G2 = 10 ** (12 / 20); // the pad is about −36.5 LUFS: −30.5 under the voice, −24.5 after it
const gain = `if(lt(t,${A.toFixed(2)}),${G1.toFixed(3)},if(lt(t,${(A + 2.5).toFixed(2)}),${G1.toFixed(3)}+(${(G2 - G1).toFixed(3)})*(t-${A.toFixed(2)})/2.5,${G2.toFixed(3)}))`;
const mixed = join(OUT, `${id}.outro.wav`);
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", pre, "-i", "public/sounds/scripture-bed.mp3", "-filter_complex",
  `[0:a]aformat=sample_rates=44100:channel_layouts=mono,apad=whole_dur=${total.toFixed(2)}[v];` +
  `[1:a]aformat=sample_rates=44100:channel_layouts=mono,atrim=0:${len.toFixed(2)},asetpts=PTS-STARTPTS,volume='${gain}':eval=frame,afade=t=in:st=0:d=3,afade=t=out:st=${(len - 5).toFixed(2)}:d=5,adelay=${Math.round(t0 * 1000)}[b];` +
  `[v][b]amix=inputs=2:normalize=0:duration=first[o]`, "-map", "[o]", mixed]);
const m = JSON.parse(/\{[\s\S]*\}/.exec(spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", mixed, "-af", "loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], { encoding: "utf8" }).stderr)![0]) as Record<string, string>;
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", mixed, "-af", `loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`, "-ar", "44100", "-c:a", "libmp3lame", "-b:a", "192k", cur]);
const stats = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", cur, "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"], { encoding: "utf8" }).stderr.split("Summary:").pop() ?? "";
const num = (re: RegExp) => Number(re.exec(stats)?.[1]);
const seconds = Math.round(Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", cur]).toString()) * 10) / 10;
const pcm = execFileSync("ffmpeg", ["-v", "error", "-i", cur, "-ac", "1", "-ar", "8000", "-f", "s16le", "-"], { maxBuffer: 1 << 28 });
const n = pcm.length / 2, rms: number[] = [];
for (let b = 0; b < 60; b++) { const a = Math.floor((b * n) / 60), z = Math.floor(((b + 1) * n) / 60); let s = 0; for (let i = a; i < z; i++) { const x = pcm.readInt16LE(i * 2); s += x * x; } rms.push(Math.sqrt(s / Math.max(1, z - a))); }
const lo = Math.min(...rms), hi = Math.max(...rms) || 1;
const peaks = rms.map((r) => Math.round((0.25 + (0.75 * (r - lo)) / (hi - lo || 1)) * 100) / 100);
const jf = join(OUT, `${id}.json`);
const prev = existsSync(jf) ? JSON.parse(readFileSync(jf, "utf8")) : {};
writeFileSync(jf, JSON.stringify({ ...prev, id, seconds, peaks, outro: { from: Math.round(t0 * 10) / 10, voiceEnd: ve, matched: t.matched } }, null, 1));
if (!LOCAL) {
  const env: Record<string, string> = {};
  for (const l of readFileSync(".env.local", "utf8").split(/\r?\n/)) { const mm = /^([A-Z0-9_]+)=(.*)$/.exec(l); if (mm) env[mm[1]] = mm[2].trim(); }
  setRuntime(supabaseRuntime(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY, env));
  await runtime().put(`teachings/${id}.mp3`, readFileSync(cur), "audio/mpeg");
}
console.log(`${id}: closing from ${Math.floor(t0 / 60)}:${String(Math.round(t0 % 60)).padStart(2, "0")} ("${t.matched || "last words"}"), voice ends ${ve.toFixed(1)} s · now ${seconds} s · ${num(/I:\s+(-?[\d.]+) LUFS/)} LUFS, peak ${num(/Peak:\s+(-?[\d.]+) dBFS/)} dBTP · ${LOCAL ? "local only" : "uploaded"}`);
