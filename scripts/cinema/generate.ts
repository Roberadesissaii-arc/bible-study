// The paid generation stage: records every line, effect and music cue an episode still needs, one request at a time,
// through the guarded client (scripts/cinema/eleven.ts). Before each request its estimated cost is reserved in the
// ledger; after it, the real cost is measured from the account balance (read before and after — free calls) and
// written to the ledger and to the asset's record. Already-made assets are never made again (cache keys).
// Stops before a request that would cross the job's cap or the month's allowance. Never retries an uncertain request.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { Episode, Sound } from "../../src/content/cinema/types";
import { forVoice } from "../../src/content/pronounce";
import { PUBLISHED } from "../../src/lib/cinema/estimate";
import { lineRequest, soundRequest } from "./assets";
import { duration } from "./audio";
import { paidCall } from "./eleven";
import { Ledger } from "./ledger";

const API = "https://api.elevenlabs.io";

export function readEnv(): Record<string, string> {
  const env: Record<string, string> = {};
  for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) { const m = /^([A-Z0-9_]+)=(.*)$/.exec(line); if (m) env[m[1]] = m[2].trim(); }
  return env;
}
async function usedWithRetry(key: string): Promise<number> {
  for (let i = 0; ; i++) { try { return await used(key); } catch (e) { if (i >= 4) throw e; await new Promise((ok) => setTimeout(ok, 5000 * (i + 1))); } }
}
async function used(key: string): Promise<number> {
  const r = await fetch(`${API}/v1/user/subscription`, { headers: { "xi-api-key": key } });
  if (!r.ok) throw new Error(`could not read the account balance (${r.status})`);
  return ((await r.json()) as { character_count: number }).character_count;
}

interface Job { kind: "tts" | "sfx" | "music"; asset: string; file: string; estimate: number; url: string; body: unknown; meta: Record<string, unknown> }

/** everything the episode still needs, in script order, with a published-rate estimate for each (the reservation) */
export function plan(ep: Episode): Job[] {
  const jobs: Job[] = [], seen = new Set<string>();
  for (const sc of ep.scenes) {
    const spoken = sc.beats.filter((b) => (b.kind === "line" || b.kind === "narration") && !b.take);
    for (const b of sc.beats) {
      if ((b.kind === "line" || b.kind === "narration") && !b.take) {
        const r = lineRequest(ep, b);
        if (existsSync(r.file) || seen.has(r.file) || !r.voice) continue;
        seen.add(r.file);
        const i = spoken.indexOf(b), prev = spoken[i - 1]?.text, next = spoken[i + 1]?.text;
        const text = r.text;
        jobs.push({
          kind: "tts", asset: b.id, file: r.file, estimate: Math.ceil(text.length * PUBLISHED.ttsPerChar),
          url: `${API}/v1/text-to-speech/${r.voice.voiceId}?output_format=mp3_44100_128`,
          body: { text, model_id: r.voice.models[0] ?? "eleven_v4", voice_settings: r.voice.settings ?? { stability: 0.4, similarity_boost: 0.8 },
            ...(prev ? { previous_text: forVoice(prev).replace(/\[[^\]]*\]/g, "").slice(-300) } : {}), ...(next ? { next_text: forVoice(next).replace(/\[[^\]]*\]/g, "").slice(0, 300) } : {}) },
          meta: { beat: b.id, voice: r.voice.voiceName, voiceId: r.voice.voiceId, text },
        });
      }
    }
    const ids = [...sc.beats.filter((b) => b.kind === "sfx").map((b) => b.sound!), ...sc.beds.map((b) => b.sound)];
    for (const id of ids) {
      const s = ep.sounds.find((x) => x.id === id);
      if (!s || s.provenance !== "elevenlabs") continue;
      const r = soundRequest(s);
      if (existsSync(r.file) || seen.has(r.file)) continue;
      seen.add(r.file);
      jobs.push(soundJob(s, r.file));
    }
  }
  return jobs;
}
function soundJob(s: Sound, file: string): Job {
  if (s.layer === "music") {
    const sec = s.seconds ?? 60;
    return { kind: "music", asset: s.id, file, estimate: Math.ceil(sec * PUBLISHED.musicPerSec), url: `${API}/v1/music?output_format=mp3_44100_128`,
      body: { prompt: s.prompt, music_length_ms: Math.round(sec * 1000), model_id: s.model ?? "music_v2_5", force_instrumental: true }, meta: { prompt: s.prompt, seconds: sec } };
  }
  return { kind: "sfx", asset: s.id, file, estimate: s.seconds ? Math.ceil(s.seconds * PUBLISHED.sfxPerSec) : PUBLISHED.sfxPerGen, url: `${API}/v1/sound-generation?output_format=mp3_44100_128`,
    body: { text: s.prompt, model_id: s.model ?? "eleven_text_to_sound_v3", ...(s.seconds ? { duration_seconds: Math.min(30, s.seconds) } : {}), loop: !!s.loop, prompt_influence: 0.5 },
    meta: { prompt: s.prompt, seconds: s.seconds ?? "auto", loop: !!s.loop } };
}

export async function generate(ep: Episode, job: string, opts: { ledger?: Ledger; log?: (s: string) => void } = {}) {
  const env = { ...readEnv(), ...process.env } as Record<string, string>;
  const key = env.ELEVENLABS_API_KEY;
  if (!key) throw new Error("ELEVENLABS_API_KEY is not set");
  const ledger = opts.ledger ?? new Ledger(), log = opts.log ?? console.log;
  const jobs = plan(ep);
  log(`${ep.id}: ${jobs.length} assets to make (reserving about ${jobs.reduce((n, j) => n + j.estimate, 0)} credits at published rates; real cost is measured)`);
  let spent = 0;
  // the account balance lags behind each request and its endpoint is rate-limited, so it is read once at the start
  // (to count spending made outside this ledger) and once at the end (to reconcile the run)
  const before = await usedWithRetry(key);
  const outside = Math.max(0, before - ledger.chargedThisPeriod());
  ledger.setOutsideSpend(outside);
  for (const j of jobs) {
    const res = await paidCall({ job, episode: ep.id, asset: j.asset, kind: j.kind === "tts" ? "tts" : j.kind, estimate: j.estimate, url: j.url,
      init: { method: "POST", headers: { "xi-api-key": key, "Content-Type": "application/json" }, body: JSON.stringify(j.body) } }, { ledger, env });
    if (res.bytes.length < 500) throw new Error(`${j.asset}: empty audio`);
    mkdirSync(dirname(j.file), { recursive: true });
    writeFileSync(j.file, res.bytes);
    // voice lines report their cost in a header; effects and music are counted at their (higher) published estimate
    const exact = res.cost !== j.estimate;
    spent += res.cost;
    writeFileSync(j.file.replace(/\.mp3$/, ".json"), JSON.stringify({ episode: ep.id, asset: j.asset, kind: j.kind, provider: "elevenlabs", ...j.meta, request: j.body, requestId: res.requestId, credits: res.cost, creditsSource: exact ? "response header" : "published-rate estimate (reconciled per run)", estimate: j.estimate, seconds: duration(j.file), made: new Date().toISOString() }, null, 1));
    log(`  ✓ ${j.kind.padEnd(5)} ${j.asset.padEnd(18)} ${String(res.cost).padStart(5)} credits${exact ? "" : " (estimate)"}`);
  }
  if (jobs.length) {
    await new Promise((ok) => setTimeout(ok, 20_000));
    const after = await usedWithRetry(key).catch(() => NaN);
    const measured = after - before;
    log(`  balance: ${before} → ${after} (${Number.isFinite(measured) ? measured : "?"} credits measured for this run; ledger counted ${Math.round(spent)})`);
    // if the account now shows more than the ledger's whole period, book the difference, so the cap stays conservative.
    // Compared with the period total, not with this run's own before/after: the balance updates late, so "before" can
    // miss the previous run's spending, and this run would then book it a second time (seen 29-30 Nov 2026).
    const ledgerTotal = ledger.chargedThisPeriod() + outside;
    if (Number.isFinite(after) && after > ledgerTotal) {
      const extra = Math.ceil(after - ledgerTotal);
      const e = ledger.reserve({ job, episode: ep.id, asset: "reconcile", kind: "reconcile", estimate: extra });
      ledger.settle(e.id, extra);
      log(`  + ${extra} credits booked to match the account balance`);
    }
    mkdirSync(".data/cinema/runs", { recursive: true });
    writeFileSync(`.data/cinema/runs/${ep.id}-${Date.now()}.json`, JSON.stringify({ episode: ep.id, job, made: jobs.length, ledgerCounted: spent, balanceBefore: before, balanceAfter: after, measured }, null, 1));
  }
  return { made: jobs.length, spent };
}
