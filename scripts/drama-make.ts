// Makes a narrated chapter (src/content/dramas.ts): one narrator, every verse performed with its neighbours as
// context so the reading flows, a short opening sound, levelled to −16 LUFS, saved to Supabase as
// drama/<id>.mp3 + drama/<id>.json (when each scene and verse starts), then transcribed and checked word for word.
//   npm run drama:make -- DAN-3 --budget 3000     make it (stops before spending more than the budget)
//   npm run drama:make -- DAN-3 --dry             estimate only
//   npm run drama:make -- 1SA-1 --local           a Fish Audio chapter (engine: "fish"): checks the free allowance
//                                                 first; --local keeps it on this computer (not uploaded); --check
//                                                 adds the ElevenLabs transcript check (paid, about 0.3 credits a second)
// Each verse's recording is kept in .data/drama-parts/ by a hash of exactly what made it, so re-running only pays
// for what changed. Server-side only: needs ELEVENLABS_API_KEY, SUPABASE_URL, SUPABASE_SECRET_KEY and ffmpeg.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { join } from "node:path";
import { setRuntime, runtime } from "../server/runtime";
import { supabaseRuntime } from "../server/supabase-runtime";
import { DRAMAS, spokenText, type DramaTrack } from "../src/content/dramas";
import { buildTts, FREE_MODEL } from "../server/voice";
// FFmpeg 7 replaced -filter_complex_script with "-/filter_complex <file>"; FFmpeg 9 removed the old option entirely
const FF_MAJOR = Number(/ffmpeg version (\d+)/.exec(execFileSync("ffmpeg", ["-version"]).toString())?.[1] ?? 99); // "N-…" development builds are new
const filterFile = (f: string) => (FF_MAJOR >= 7 ? ["-/filter_complex", f] : ["-filter_complex_script", f]);

const args = process.argv.slice(2), dry = args.includes("--dry");
const opt = (f: string) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };
const drama = DRAMAS.find((d) => d.id === args.find((a) => !a.startsWith("--")));
if (!drama) { console.error(`Which chapter? ${DRAMAS.map((d) => d.id).join(", ")}`); process.exit(1); }
const env: Record<string, string> = {};
for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) { const m = /^([A-Z0-9_]+)=(.*)$/.exec(line); if (m) env[m[1]] = m[2].trim(); }
const KEY = env.ELEVENLABS_API_KEY, MODEL = "eleven_v4", SETTINGS = { stability: drama.narrator.stability, similarity_boost: 0.8 };
// Fish Audio (owner, 29 Nov 2026): one plain voice, the free model; it bills by the UTF-8 bytes of the text
const FISH = drama.engine === "fish", FISH_MODEL = drama.model ?? (env.FISH_TTS_MODEL?.trim() || FREE_MODEL);
// Drama 3 (30 Nov 2026) performs natural-language [directions], so they are sent with the words; the free model reads
// them aloud, so they are left out. Paid Fish models bill API credit (USD per million UTF-8 bytes, Fish's price list).
const DIRECTED = FISH && FISH_MODEL.startsWith("drama");
const sent = (text: string) => (DIRECTED ? text.replace(/\s+/g, " ").trim() : spokenText(text));
const FISH_PRICE = FISH_MODEL === "drama-3" ? (Date.now() < Date.parse("2026-12-01T08:00:00Z") ? 10 : 50) : FISH_MODEL === FREE_MODEL ? 0 : 15;
const LOCAL = args.includes("--local"), CHECK = FISH ? args.includes("--check") : true;
const bytes = (s: string) => Buffer.byteLength(s, "utf8");
// --sample 13-18: record and mix only those verses into <id>.sample.mp3 (for approving a new direction); not uploaded
const SAMPLE = opt("--sample")?.split("-").map(Number);
const inSample = (v: number) => !SAMPLE || (v >= SAMPLE[0] && v <= (SAMPLE[1] ?? SAMPLE[0]));
const RATE = { char: 0.4, sfxSec: 10, sttSec: 0.3 }; // measured on this account
const PARTS = join(".data", "drama-parts"), OUT = join(".data", "drama");
mkdirSync(PARTS, { recursive: true }); mkdirSync(OUT, { recursive: true });
const hash = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 20);
const probe = (f: string) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim());
const ff = (a: string[]) => execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...a], { stdio: ["ignore", "inherit", "inherit"] });
const stderrOf = (a: string[]) => spawnSync("ffmpeg", ["-hide_banner", "-nostats", ...a], { encoding: "utf8", maxBuffer: 1 << 26 }).stderr ?? "";

/* ── what it will cost ── */
const verseFile = (i: number) => {
  const [, text] = drama.verses[i];
  const prev = i > 0 ? spokenText(drama.verses[i - 1][1]) : "", next = i < drama.verses.length - 1 ? spokenText(drama.verses[i + 1][1]) : "";
  if (FISH) return { text, prev, next, file: join(PARTS, `f-${hash(`fish|${FISH_MODEL}|${drama.narrator.voice}|${sent(text)}`)}.mp3`) };
  return { text, prev, next, file: join(PARTS, `n-${hash(`${MODEL}|${drama.narrator.voice}|${JSON.stringify(SETTINGS)}|${text}|${prev.slice(-300)}|${next.slice(0, 300)}`)}.mp3`) };
};
const introFile = join(PARTS, `i-${hash(`${drama.intro.prompt}|${drama.intro.seconds}`)}.mp3`);
const todo = drama.verses.map((_, i) => verseFile(i)).filter((v, i) => inSample(drama.verses[i][0]) && !existsSync(v.file));
const estimate = FISH ? (existsSync(introFile) ? 0 : drama.intro.seconds * RATE.sfxSec) + (CHECK && !SAMPLE ? 7 * 60 * RATE.sttSec : 0)
  : Math.ceil(todo.reduce((n, v) => n + v.text.length, 0) * RATE.char + (existsSync(introFile) ? 0 : drama.intro.seconds * RATE.sfxSec) + (SAMPLE ? 0 : 7 * 60 * RATE.sttSec));
const fishBytes = todo.reduce((n, v) => n + bytes(sent(v.text)), 0), fishUsd = (fishBytes / 1e6) * FISH_PRICE;
console.log(FISH ? `${drama.title}: ${drama.verses.length} verses, ${todo.length} to record on Fish (${FISH_MODEL}) — ${fishBytes} bytes of text${FISH_PRICE ? `, about $${fishUsd.toFixed(2)} at $${FISH_PRICE}/M bytes` : ""}; ElevenLabs about ${Math.ceil(estimate)} credits`
  : `${drama.title}: ${drama.verses.length} verses, ${todo.length} to record — about ${estimate} credits (incl. the transcript check)`);
/** the Fish free allowance left (the package balance; the free model bills it) */
async function fishLeft(): Promise<number> {
  const r = await fetch("https://api.fish.audio/wallet/self/package", { headers: { Authorization: `Bearer ${env.FISH_API_KEY}` } });
  if (!r.ok) throw new Error(`Fish balance unavailable (${r.status})`);
  return Number(((await r.json()) as { balance?: number }).balance ?? 0);
}
/** the Fish API credit available (USD); paid models draw on it, not on the subscription package */
async function fishCredit(): Promise<number> {
  const r = await fetch("https://api.fish.audio/wallet/self/api-credit", { headers: { Authorization: `Bearer ${env.FISH_API_KEY}` } });
  if (!r.ok) throw new Error(`Fish API credit unavailable (${r.status})`);
  return Number(((await r.json()) as { available_credit?: string }).available_credit ?? 0);
}
if (FISH && todo.length && !FISH_PRICE) { const left = await fishLeft(); console.log(`Fish free allowance left: ${left}`); if (fishBytes > left) { console.error(`Stopping: ${fishBytes} bytes needed, ${left} left on Fish.`); process.exit(1); } }
if (FISH && todo.length && FISH_PRICE) {
  const credit = await fishCredit(), cap = Number(opt("--usd") ?? NaN);
  console.log(`Fish API credit available: $${credit.toFixed(2)}`);
  if (fishUsd > credit) { console.error(`Stopping: about $${fishUsd.toFixed(2)} needed, $${credit.toFixed(2)} of Fish API credit available.`); process.exit(1); }
  if (!dry && !(fishUsd <= cap)) { console.error(`A paid Fish model needs --usd <cap> of at least $${fishUsd.toFixed(2)}.`); process.exit(1); }
}
if (dry) process.exit(0);
const budget = Number(opt("--budget") ?? (FISH && estimate === 0 ? "1" : ""));
if (!(budget > 0)) { console.error("A --budget (credits) is required."); process.exit(1); }
if (estimate > budget) { console.error(`Stopping: ~${estimate} credits needed, budget ${budget}.`); process.exit(1); }

async function post(url: string, body: unknown): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const r = await fetch(url, { method: "POST", headers: { "xi-api-key": KEY, "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(180_000) }).catch((e: Error) => e);
    if (r instanceof Response && r.ok) return r;
    const detail = r instanceof Response ? `${r.status} ${(await r.text()).slice(0, 200)}` : r.message;
    if (attempt >= 3 || (r instanceof Response && r.status < 500 && r.status !== 429)) throw new Error(detail);
    await new Promise((ok) => setTimeout(ok, 2000 * 2 ** attempt));
  }
}

(async () => {
  let spent = 0;
  /* ── 1. record ── */
  if (!existsSync(introFile)) {
    const r = await post("https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128", { text: drama.intro.prompt, duration_seconds: drama.intro.seconds, prompt_influence: 0.45 });
    writeFileSync(introFile, Buffer.from(await r.arrayBuffer())); spent += drama.intro.seconds * RATE.sfxSec;
    console.log("  ✓ opening sound");
  }
  for (let i = 0; i < drama.verses.length; i++) {
    const v = verseFile(i);
    if (existsSync(v.file) || !inSample(drama.verses[i][0])) continue;
    if (FISH) {
      const { url, init } = buildTts(sent(v.text), env.FISH_API_KEY, drama.narrator.voice, FISH_MODEL);
      let r: Response | Error = new Error("not tried");
      for (let attempt = 0; attempt < 4; attempt++) {
        r = await fetch(url, { ...(init as RequestInit), signal: AbortSignal.timeout(180_000) }).catch((e: Error) => e);
        if (r instanceof Response && r.ok) break;
        if (r instanceof Response && r.status < 500 && r.status !== 429) break;
        await new Promise((ok) => setTimeout(ok, 2000 * 2 ** attempt));
      }
      if (!(r instanceof Response) || !r.ok) throw new Error(`Fish verse ${drama.verses[i][0]}: ${r instanceof Response ? `${r.status} ${(await r.text()).slice(0, 200)}` : r.message}`);
      const audio = Buffer.from(await r.arrayBuffer());
      if (!audio.length) throw new Error(`Fish verse ${drama.verses[i][0]}: empty audio`); // never cache an empty part
      writeFileSync(v.file, audio);
      console.log(`  ✓ verse ${drama.verses[i][0]} (Fish)`);
      continue;
    }
    if (spent + v.text.length * RATE.char > budget) throw new Error(`Budget reached before verse ${drama.verses[i][0]}`);
    const r = await post(`https://api.elevenlabs.io/v1/text-to-speech/${drama.narrator.voice}?output_format=mp3_44100_128`, {
      text: v.text, model_id: MODEL, voice_settings: SETTINGS, ...(v.prev ? { previous_text: v.prev.slice(-300) } : {}), ...(v.next ? { next_text: v.next.slice(0, 300) } : {}),
    });
    writeFileSync(v.file, Buffer.from(await r.arrayBuffer()));
    spent += Number(r.headers.get("character-cost")) || v.text.length * RATE.char;
    console.log(`  ✓ verse ${drama.verses[i][0]}`);
  }

  /* ── 2. place: the opening sound, then every verse with a natural breath between, longer at section changes ── */
  const track: DramaTrack = { id: drama.id, duration: 0, scenes: [], verses: [] };
  const sceneStart = new Set(drama.scenes.map((s) => s.from));
  const inputs: string[] = ["-i", introFile], chains: string[] = [`[0:a]aformat=sample_rates=48000:channel_layouts=stereo,afade=t=in:d=0.4,apad=pad_dur=3,aecho=0.8:0.75:140|290|470:0.35|0.24|0.15,afade=t=out:st=${(drama.intro.seconds - 2).toFixed(2)}:d=4,volume=${drama.intro.volume}[c0]`];
  let t = drama.intro.enterAt; // the narrator begins while the opening is still ringing
  let first = true;
  drama.verses.forEach(([n, text], i) => {
    if (!inSample(n)) return;
    if (!first) t += sceneStart.has(n) ? 1.1 : 0.4;
    first = false;
    if (/^\[(a )?(long )?pause/.test(text)) t += /^\[long pause/.test(text) ? 1.6 : 0.8; // a held silence before the verse
    const s = drama.scenes.find((x) => x.from === n);
    if (s) track.scenes.push({ id: s.id, title: s.title, verses: `${s.from}–${s.to}`, t: Math.max(0, t - 0.3) });
    track.verses.push({ v: n, t: Math.max(0, t - 0.15) });
    const f = verseFile(i).file, ms = Math.round(t * 1000);
    inputs.push("-i", f);
    chains.push(`[${inputs.length / 2 - 1}:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay=${ms}|${ms}[c${inputs.length / 2 - 1}]`);
    t += probe(f);
  });
  t += 1.5;
  const graph = `${chains.join(";\n")};\n${chains.map((_, i) => `[c${i}]`).join("")}amix=inputs=${chains.length}:normalize=0:dropout_transition=0,apad=whole_dur=${t.toFixed(2)},atrim=0:${t.toFixed(2)}[out]`;
  const tag = SAMPLE ? `${drama.id}.sample` : drama.id;
  const gf = join(OUT, `${tag}.filter.txt`), raw = join(OUT, `${tag}.wav`), mp3 = join(OUT, `${tag}.mp3`);
  writeFileSync(gf, graph);
  ff([...inputs, ...filterFile(gf), "-map", "[out]", "-c:a", "pcm_f32le", raw]);
  // level to −16 LUFS in two passes (measure, then apply exactly) and encode once
  const j = JSON.parse(/\{[\s\S]*\}/.exec(stderrOf(["-i", raw, "-af", "loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"]))?.[0] ?? "{}") as Record<string, string>;
  ff(["-i", raw, "-af", `loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`, "-ar", "44100", "-c:a", "libmp3lame", "-b:a", "160k", mp3]);
  track.duration = Math.round(probe(mp3) * 10) / 10;
  rmSync(raw, { force: true }); rmSync(gf, { force: true }); // the full-length WAV is only a step to the MP3 (about 100 MB a chapter)
  // the real shape of the narration, for the player's waveform (160 bars, 0–1)
  const pcm = execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-i", mp3, "-ac", "1", "-ar", "4000", "-f", "s16le", "-"], { maxBuffer: 1 << 28 });
  const samples = new Int16Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.length / 2)), BARS = 160, per = Math.floor(samples.length / BARS);
  const rms = Array.from({ length: BARS }, (_, b) => { let sum = 0; for (let k = b * per; k < (b + 1) * per; k++) sum += samples[k] * samples[k]; return Math.sqrt(sum / per); });
  const top = Math.max(...rms) || 1;
  track.peaks = rms.map((x) => Math.round(Math.min(1, x / top) * 100) / 100);
  if (SAMPLE) { console.log(`Sample saved: ${mp3} (${track.duration}s, ~${Math.round(spent)} credits)`); process.exit(0); }

  /* ── 3. check what was actually said against the text ── */
  const form = new FormData();
  form.append("model_id", "scribe_v1"); form.append("file", new Blob([new Uint8Array(readFileSync(mp3))]), `${drama.id}.mp3`);
  const sr = CHECK ? await fetch("https://api.elevenlabs.io/v1/speech-to-text", { method: "POST", headers: { "xi-api-key": KEY }, body: form }) : null;
  const words = (s: string) => s.toLowerCase().replace(/[’'-]/g, "").replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);
  let check = CHECK ? "transcript unavailable" : "not checked (Fish; add --check for the ElevenLabs transcript)";
  if (CHECK && sr && sr.ok) {
    spent += track.duration * RATE.sttSec;
    const said = ((await sr.json()) as { text: string }).text;
    writeFileSync(join(OUT, `${drama.id}.transcript.txt`), said); // kept, so any difference can be looked up
    const heard = words(said), ref = words(drama.verses.map(([, x]) => spokenText(x)).join(" "));
    const d = Array.from({ length: ref.length + 1 }, (_, i) => [i, ...Array(heard.length).fill(0)] as number[]);
    for (let b = 1; b <= heard.length; b++) d[0][b] = b;
    for (let a = 1; a <= ref.length; a++) for (let b = 1; b <= heard.length; b++) d[a][b] = Math.min(d[a - 1][b] + 1, d[a][b - 1] + 1, d[a - 1][b - 1] + (ref[a - 1] === heard[b - 1] ? 0 : 1));
    const errors = d[ref.length][heard.length];
    check = `${ref.length} words, ${errors} differences (${Math.round((1 - errors / ref.length) * 1000) / 10}% match)`;
  }

  /* ── 4. save ── */
  writeFileSync(join(OUT, `${drama.id}.json`), JSON.stringify(track, null, 1));
  if (LOCAL) { console.log(`Saved locally: ${mp3} — ${Math.floor(track.duration / 60)}:${String(Math.round(track.duration % 60)).padStart(2, "0")} · transcript: ${check} · not uploaded (--local)`); process.exit(0); }
  const secret = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
  setRuntime(supabaseRuntime(env.SUPABASE_URL, secret, env));
  await runtime().put(`drama/${drama.id}.mp3`, readFileSync(mp3), "audio/mpeg");
  await runtime().put(`drama/${drama.id}.json`, JSON.stringify(track), "application/json");
  console.log(`Saved drama/${drama.id}.mp3 — ${Math.floor(track.duration / 60)}:${String(Math.round(track.duration % 60)).padStart(2, "0")}, ${(readFileSync(mp3).length / 1048576).toFixed(1)} MB · transcript: ${check} · ~${Math.round(spent)} credits`);
  process.exit(0);
})().catch((e) => { console.error(`FAILED: ${(e as Error).message}. What was recorded is kept; run again to resume.`); process.exit(1); });
