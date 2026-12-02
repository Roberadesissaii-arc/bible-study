// FFmpeg helpers for the Cinema engine: measuring files (duration, loudness, peaks) and running filter graphs.
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";

export const hash = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 20);
// FFmpeg 7 replaced -filter_complex_script with "-/filter_complex <file>"; FFmpeg 9 removed the old option entirely
// Read on first use, not at import, so modules that only import pure helpers (the unit tests, CI) don't need FFmpeg.
/** the major version from `ffmpeg -version` output; "N-…" development builds count as new */
export function ffMajorFrom(versionOutput: string): number {
  const m = /^ffmpeg version (\S+)/m.exec(versionOutput);
  if (!m) throw new Error(`The program found as "ffmpeg" didn't report an FFmpeg version, so it can't be used. Install FFmpeg 7 or later (Windows: winget install Gyan.FFmpeg) and make sure it comes first on PATH.`);
  return Number(/^(\d+)/.exec(m[1])?.[1] ?? 99);
}
let ffMajor: number | undefined;
function ffMajorOf(): number {
  if (ffMajor !== undefined) return ffMajor;
  let out: string;
  try { out = execFileSync("ffmpeg", ["-version"], { stdio: ["ignore", "pipe", "pipe"] }).toString(); }
  catch (e) {
    const missing = (e as NodeJS.ErrnoException).code === "ENOENT";
    throw new Error(missing
      ? "FFmpeg is needed for this step but wasn't found on PATH. Install FFmpeg 7 or later (Windows: winget install Gyan.FFmpeg), open a new terminal, and check that `ffmpeg -version` works."
      : `FFmpeg was found but \`ffmpeg -version\` failed: ${(e as Error).message}`, { cause: e });
  }
  return (ffMajor = ffMajorFrom(out));
}
export const filterFile = (f: string) => (ffMajorOf() >= 7 ? ["-/filter_complex", f] : ["-filter_complex_script", f]);
export const ff = (args: string[]) => execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: ["ignore", "inherit", "inherit"], maxBuffer: 1 << 26 });
const stderrOf = (args: string[]) => spawnSync("ffmpeg", ["-hide_banner", "-nostats", ...args], { encoding: "utf8", maxBuffer: 1 << 27 }).stderr ?? "";

export const duration = (f: string) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim());
export function streamInfo(f: string) {
  const [rate, ch, br] = execFileSync("ffprobe", ["-v", "error", "-select_streams", "a:0", "-show_entries", "stream=sample_rate,channels,bit_rate", "-of", "csv=p=0", f]).toString().trim().split(",");
  return { sampleRate: Number(rate), channels: Number(ch), bitRate: Number(br) || undefined };
}

export interface Loudness { I: number; LRA: number; TP: number }
/** EBU R128 integrated loudness, range and true peak (decoded from the file as it is — for an MP3, the encoded result) */
export function loudness(f: string, filter = ""): Loudness {
  const s = stderrOf(["-i", f, "-af", `${filter ? filter + "," : ""}ebur128=peak=true`, "-f", "null", "-"]);
  const sum = s.slice(s.lastIndexOf("Summary:"));
  const num = (re: RegExp) => Number(re.exec(sum)?.[1] ?? NaN);
  return { I: num(/I:\s+(-?[\d.]+) LUFS/), LRA: num(/LRA:\s+(-?[\d.]+) LU/), TP: num(/Peak:\s+(-?[\d.inf]+) dBFS/) };
}
/** short-term loudness (3 s window) once a second — for comparing two mixes over time */
export function loudnessCurve(f: string, filter = ""): number[] {
  const s = stderrOf(["-v", "verbose", "-i", f, "-af", `${filter ? filter + "," : ""}ebur128=framelog=verbose`, "-f", "null", "-"]);
  const out: number[] = [];
  let next = 1;
  for (const m of s.matchAll(/t:\s*([\d.]+)\s+TARGET.*?S:\s*(-?[\d.]+|-inf)/g)) {
    const t = Number(m[1]);
    if (t >= next) { out.push(m[2] === "-inf" ? -70 : Math.max(-70, Number(m[2]))); next += 1; }
  }
  return out;
}
export function stats(f: string) {
  const s = stderrOf(["-i", f, "-af", "astats=measure_overall=Peak_level+Number_of_Infs+Number_of_NaNs:measure_perchannel=none", "-f", "null", "-"]);
  return { peakDb: Number(/Peak level dB:\s*(-?[\d.inf]+)/.exec(s)?.[1] ?? NaN) };
}
/** samples at or above full scale (decoded) */
export function clippedSamples(f: string): number {
  const b = execFileSync("ffmpeg", ["-v", "error", "-i", f, "-f", "f32le", "-"], { maxBuffer: 1 << 29 });
  const x = new Float32Array(b.buffer, b.byteOffset, Math.floor(b.length / 4));
  let n = 0;
  for (let i = 0; i < x.length; i++) if (Math.abs(x[i]) >= 0.9999) n++;
  return n;
}
/** mono compatibility: mean phase correlation and how much quieter the mono fold-down is */
export function monoCheck(f: string) {
  const s = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", f, "-af", "aphasemeter=video=0,ametadata=print:key=lavfi.aphasemeter.phase:file=-", "-f", "null", "-"], { encoding: "utf8", maxBuffer: 1 << 27 }).stdout ?? "";
  const ph = [...s.matchAll(/phase=(-?[\d.]+)/g)].map((m) => Number(m[1]));
  const st = loudness(f).I, mono = loudness(f, "pan=mono|c0=0.5*c0+0.5*c1").I;
  return { phase: ph.length ? Math.round((ph.reduce((a, b) => a + b, 0) / ph.length) * 100) / 100 : NaN, monoDrop: Math.round((st - mono - 3.01) * 10) / 10 };
}
/** stretches of digital silence (below −80 dB) of at least `min` seconds */
export function digitalSilences(f: string, min = 4): [number, number][] {
  const s = stderrOf(["-i", f, "-af", `silencedetect=n=-80dB:d=${min}`, "-f", "null", "-"]);
  const starts = [...s.matchAll(/silence_start: ([\d.]+)/g)].map((m) => Number(m[1])), ends = [...s.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]));
  return starts.map((a, i) => [a, ends[i] ?? a]);
}
/** decoded PCM, mono, for analysis */
export function pcm(f: string, rate = 8000, filter = ""): Float32Array {
  const b = execFileSync("ffmpeg", ["-v", "error", "-i", f, ...(filter ? ["-af", filter] : []), "-ac", "1", "-ar", String(rate), "-f", "f32le", "-"], { maxBuffer: 1 << 28 });
  return new Float32Array(b.buffer, b.byteOffset, Math.floor(b.length / 4));
}
/** waveform bars (RMS, 0–1) for the player */
export function peaks(f: string, bars = 200): number[] {
  const x = pcm(f, 4000), per = Math.max(1, Math.floor(x.length / bars));
  const rms = Array.from({ length: bars }, (_, b) => { let s = 0; for (let k = b * per; k < Math.min(x.length, (b + 1) * per); k++) s += x[k] * x[k]; return Math.sqrt(s / per); });
  const top = Math.max(...rms) || 1;
  return rms.map((v) => Math.round(Math.min(1, v / top) * 100) / 100);
}
