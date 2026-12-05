// Records a teaching (src/content/teachings.ts) from its text in src/content/teachings-text.json, paragraph by
// paragraph (cached), then: the Scripture Audio opening sound under the first words; 0.7 s between paragraphs;
// −16 LUFS; a Fish transcript check when there is Fish API credit (otherwise use .data/cinema/tools/whisper-check.py);
// the waveform (60 bars) and, unless --local, the upload to Storage as teachings/<id>.mp3.
// Two voices:
//   • Fish Audio's free model (s2.1-pro-free, no cost), "calm storyteller male": paragraphs are plain strings.
//   • Gemini TTS (gemini-3.8-flash-tts, paid from the Gemini API key) for teachings in GEMINI below: a paragraph is
//     { style, text }, the style is sent as speech_metadata.style and the text may hold inline vocal tags such as
//     <short pause>, <long pause>, <breath>, <sigh> (performed, not read; stripped for the word check).
//   npx tsx --tsconfig tsconfig.app.json scripts/teaching-make.mts do-not-be-afraid [--local]
//   npx tsx --tsconfig tsconfig.app.json scripts/teaching-make.mts mark-intro-m1 --plan [--lite]
// Plan lessons use Gemini and export locally for transcript verification before being added to the app.
import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildTts, FREE_MODEL } from "../server/voice";
import { setRuntime, runtime } from "../server/runtime";
import { supabaseRuntime } from "../server/supabase-runtime";

const VOICE = "e686ae649ee44f219a108aacba206c1a"; // Fish "calm storyteller male": deep, calm, measured (not a Scripture narrator)
/** teachings voiced by Gemini (owner, 30 Nov 2026: "this one have really good voice control"): id → prebuilt voice */
const GEMINI: Record<string, string> = { "jesus-wept": "alnilam", "the-kingdom-that-will-never-fall": "sadaltager" }; // Alnilam: firm, commanding; Sadaltager: knowledgeable, steady
/** teachings mastered with the finer chain (owner's production brief, 30 Nov 2026): short fades on every section,
 *  sections moved 60% of the way to the median loudness, two-pass linear loudness normalisation (no compression),
 *  192 kbps. Earlier teachings keep the original chain, so a rebuild leaves them as they are. */
const POLISH = new Set(["the-kingdom-that-will-never-fall"]);
type Para = string | { style?: string; text: string };
const id = process.argv[2], INTRO = process.argv.includes("--plan-intro"), PLAN = INTRO || process.argv.includes("--plan"), LOCAL = PLAN || process.argv.includes("--local");
const GEMINI_MODEL = PLAN && process.argv.includes("--lite") ? "gemini-3.8-flash-lite-tts" : "gemini-3.8-flash-tts";
const paras = (JSON.parse(readFileSync(INTRO ? "src/content/plan-intros-text.json" : PLAN ? "src/content/plan-lessons-text.json" : "src/content/teachings-text.json", "utf8")) as Record<string, Para[]>)[id];
if (!paras) { console.error("Which teaching?"); process.exit(1); }
const geminiVoice = PLAN ? "sadaltager" : GEMINI[id];
const polishSections = PLAN || POLISH.has(id);
const spoken = (p: Para) => (typeof p === "string" ? p : p.text);
const plain = (p: Para) => spoken(p).replace(/\s*<[^>]+>\s*/g, " ").replace(/\s+/g, " ").trim();
const text = paras.map(plain);
const env: Record<string, string> = {};
for (const l of readFileSync(".env.local", "utf8").split(/\r?\n/)) { const m = /^([A-Z0-9_]+)=(.*)$/.exec(l); if (m) env[m[1]] = m[2].trim(); }
if (geminiVoice && !env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is required for this recording.");
const PARTS = join(".data", "teach-parts"), OUT = join(".data", "teach");
mkdirSync(PARTS, { recursive: true }); mkdirSync(OUT, { recursive: true });
const hash = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 20);

async function retry(make: () => Promise<Response>, what: string): Promise<Response> {
  let r: Response | Error = new Error("not tried");
  for (let a = 0; a < 4; a++) { r = await make().catch((e: Error) => e); if (r instanceof Response && r.ok) return r; if (r instanceof Response && r.status < 500 && (r.status !== 429 || PLAN)) break; await new Promise((ok) => setTimeout(ok, 2000 * 2 ** a)); }
  throw new Error(`${what}: ${r instanceof Response ? `${r.status} ${(await r.text()).slice(0, 300)}` : r.message}`);
}
let geminiTokens = 0;
async function gemini(p: Para, voice: string): Promise<Buffer> {
  const style = typeof p === "string" ? undefined : p.style;
  const body = { model: GEMINI_MODEL, input: [{ type: "user_input", content: [{ type: "text", text: spoken(p), annotations: [{ type: "speech_metadata", ...(style ? { style } : {}) }] }] }],
    response_format: { type: "audio", mime_type: "audio/wav", sample_rate: 24000 }, generation_config: { speech_config: [{ voice }] } };
  const r = await retry(() => fetch("https://generativelanguage.googleapis.com/v1beta/interactions", { method: "POST", headers: { "x-goog-api-key": env.GEMINI_API_KEY, "Content-Type": "application/json" }, body: JSON.stringify(body) }), "Gemini");
  const j = (await r.json()) as { steps?: { content?: { data?: string }[] }[]; usage?: { total_output_tokens?: number } };
  geminiTokens += j.usage?.total_output_tokens ?? 0;
  const data = (j.steps ?? []).flatMap((s) => s.content ?? []).filter((c) => c.data).pop()?.data;
  if (!data) throw new Error("Gemini: no audio in the answer");
  return Buffer.from(data, "base64");
}

// 1. each paragraph, once
const parts: string[] = [];
for (const [i, p] of paras.entries()) {
  const g = geminiVoice;
  const f = g ? join(PARTS, `g-${hash(`${GEMINI_MODEL}|${g}|${JSON.stringify(p)}`)}.wav`) : join(PARTS, `t-${hash(`${FREE_MODEL}|${VOICE}|${spoken(p)}`)}.mp3`);
  if (!existsSync(f)) {
    let b: Buffer;
    if (g) b = await gemini(p, g);
    else { const { url, init } = buildTts(spoken(p), env.FISH_API_KEY, VOICE, FREE_MODEL); b = Buffer.from(await (await retry(() => fetch(url, init as RequestInit), `paragraph ${i + 1}`)).arrayBuffer()); }
    if (b.length < 500) throw new Error(`paragraph ${i + 1}: empty audio`);
    writeFileSync(f, b);
    console.log(`  ✓ paragraph ${i + 1} of ${paras.length}${g ? " (Gemini)" : ""}`);
  }
  parts.push(f);
}
if (geminiTokens) console.log(`Gemini: ${geminiTokens} audio output tokens this run`);

// 2. the voice track: paragraphs with 0.7 s between them; then the opening sound under the first words
const intro = existsSync(".data/drama-parts") ? readdirSync(".data/drama-parts").find((f) => /^i-.*\.mp3$/.test(f)) : undefined;
const tmp = join(OUT, `${id}.tmp`); mkdirSync(tmp, { recursive: true });
const gap = join(tmp, "gap.wav");
execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", "0.7", gap]);
const list: string[] = [];
const lufs = (f: string) => Number(/I:\s+(-?[\d.]+) LUFS/.exec(spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", f, "-af", "ebur128", "-f", "null", "-"], { encoding: "utf8" }).stderr.split("Summary:").pop() ?? "")?.[1]);
const levels = polishSections ? parts.map(lufs) : [];
const median = levels.length ? [...levels].sort((a, b) => a - b)[Math.floor(levels.length / 2)] : 0;
if (levels.length) console.log(`section loudness: ${levels.map((l) => l.toFixed(1)).join(" / ")} LUFS (median ${median.toFixed(1)})`);
for (const [i, f] of parts.entries()) {
  const w = join(tmp, `p${i}.wav`);
  const polish = polishSections ? ["-af", `afade=t=in:d=0.015,areverse,afade=t=in:d=0.04,areverse,volume=${(0.6 * (median - levels[i])).toFixed(2)}dB`] : [];
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", f, ...polish, "-ac", "1", "-ar", "48000", w]);
  list.push(`file 'p${i}.wav'`); if (i < parts.length - 1) list.push("file 'gap.wav'"); // names relative to the list
}
writeFileSync(join(tmp, "list.txt"), list.join("\n"));
const voice = join(tmp, "voice.wav");
execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", join(tmp, "list.txt"), "-c", "copy", voice]);
const out = join(OUT, `${id}.mp3`);
if (polishSections) {
  // the opening under the first words, then a measured (two-pass, linear) normalisation to −16 LUFS / −1.5 dBTP
  const pre = join(tmp, "pre.wav");
  execFileSync("ffmpeg", ["-v", "error", "-y", ...(intro ? ["-i", join(".data/drama-parts", intro), "-i", voice, "-filter_complex", "[0:a]aformat=sample_rates=48000:channel_layouts=mono,volume=0.32,afade=t=out:st=4:d=2.5[a];[1:a]adelay=1800[b];[a][b]amix=inputs=2:normalize=0:duration=longest[o]", "-map", "[o]"] : ["-i", voice]), pre]);
  const m = JSON.parse(/\{[\s\S]*\}/.exec(spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", pre, "-af", "loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], { encoding: "utf8" }).stderr)![0]) as Record<string, string>;
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", pre, "-af", `loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`, "-ar", "44100", "-c:a", "libmp3lame", "-b:a", "192k", out]);
}
const args = polishSections ? null : intro
  ? ["-i", join(".data/drama-parts", intro), "-i", voice, "-filter_complex", "[0:a]aformat=sample_rates=48000:channel_layouts=mono,volume=0.42,afade=t=out:st=5:d=2[a];[1:a]adelay=1800[b];[a][b]amix=inputs=2:normalize=0:duration=longest,loudnorm=I=-16:TP=-1.5:LRA=11[o]", "-map", "[o]"]
  : ["-i", voice, "-af", "loudnorm=I=-16:TP=-1.5:LRA=11"];
if (args) execFileSync("ffmpeg", ["-v", "error", "-y", ...args, "-ar", "44100", "-c:a", "libmp3lame", "-b:a", "128k", out]);
rmSync(tmp, { recursive: true, force: true });
const seconds = Math.round(Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out]).toString()) * 10) / 10;

// 3. the waveform: 60 bars from the average energy (RMS) of each slice, spread over 0.25..1 so the shape shows
const pcm = execFileSync("ffmpeg", ["-v", "error", "-i", out, "-ac", "1", "-ar", "8000", "-f", "s16le", "-"], { maxBuffer: 1 << 28 });
const n = pcm.length / 2, bars = 60, rms: number[] = [];
for (let b = 0; b < bars; b++) {
  const a = Math.floor((b * n) / bars), z = Math.floor(((b + 1) * n) / bars); let sum = 0;
  for (let i = a; i < z; i++) { const x = pcm.readInt16LE(i * 2); sum += x * x; }
  rms.push(Math.sqrt(sum / Math.max(1, z - a)));
}
const lo = Math.min(...rms), hi = Math.max(...rms) || 1;
const wave = rms.map((r) => Math.round((0.25 + (0.75 * (r - lo)) / (hi - lo || 1)) * 100) / 100);

// 4. the transcript check (Fish speech-to-text, in pieces of about 5 minutes)
const h = { Authorization: `Bearer ${env.FISH_API_KEY}` };
const pieces = PLAN ? 0 : Math.max(1, Math.ceil(seconds / 300)), len = pieces ? seconds / pieces : 0, heardParts: string[] = [];
for (let i = 0; i < pieces; i++) {
  const f = join(OUT, `${id}-asr-${i}.mp3`);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", String(i * len), "-t", String(len), "-i", out, "-c:a", "libmp3lame", "-b:a", "96k", f]);
  const form = new FormData();
  form.append("audio", new Blob([new Uint8Array(readFileSync(f))], { type: "audio/mpeg" }), `${id}-${i}.mp3`);
  form.append("language", "en"); form.append("ignore_timestamps", "true");
  const r = await fetch("https://api.fish.audio/v1/asr", { method: "POST", headers: h, body: form });
  rmSync(f, { force: true });
  if (!r.ok) { console.log(`transcript check unavailable (${r.status})`); break; }
  heardParts.push(((await r.json()) as { text: string }).text);
}
const w = (s: string) => s.toLowerCase().replace(/[’'-]/g, "").replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);
const ref = w(text.join(" ")), got = w(heardParts.join(" "));
const d = Array.from({ length: ref.length + 1 }, (_, i) => [i, ...Array<number>(got.length).fill(0)]);
for (let b = 1; b <= got.length; b++) d[0][b] = b;
for (let a = 1; a <= ref.length; a++) for (let b = 1; b <= got.length; b++) d[a][b] = Math.min(d[a - 1][b] + 1, d[a][b - 1] + 1, d[a - 1][b - 1] + (ref[a - 1] === got[b - 1] ? 0 : 1));
const diff = d[ref.length][got.length], match = got.length ? Math.round((1 - diff / ref.length) * 1000) / 10 : 0;

// 5. upload
if (!LOCAL) {
  setRuntime(supabaseRuntime(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY, env));
  await runtime().put(`teachings/${id}.mp3`, readFileSync(out), "audio/mpeg");
}
const report = { id, seconds, words: ref.length, ...(PLAN ? { provider: "Gemini", model: GEMINI_MODEL, voice: geminiVoice, audioTokensThisRun: geminiTokens } : { differences: diff, match, heard: heardParts.join(" ") }), peaks: wave };
writeFileSync(join(OUT, `${id}.json`), JSON.stringify(report, null, 1));
console.log(`${id}: ${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, "0")} · ${PLAN ? "local transcript check pending" : `transcript ${match}% (${diff} differences in ${ref.length} words)`} · ${LOCAL ? "local only" : "uploaded to teachings/" + id + ".mp3"}`);
