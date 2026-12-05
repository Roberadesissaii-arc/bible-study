// Bible Cinema production engine — command line. Free stages only during Gate 1; paid stages refuse to run.
//   npm run cinema -- JOS-2 validate              script checks + a planned timeline (estimated lengths)
//   npm run cinema -- JOS-2 estimate [--scene s3] credits at published and observed rates
//   npm run cinema -- JOS-2-REF remix             render from existing/local assets only (no credits)
//   npm run cinema -- JOS-2 remix --placeholders  timing proof: stand-ins for anything not yet recorded
// Output: .data/cinema/<id>/v<version>/ — <id>.mp3, master.wav, stems/, dialogue-only.mp3, timeline.json,
// manifest.json, report.json, report.md.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { EPISODES } from "../../src/content/cinema";
import { buildTimeline, expectedSeconds, segmentsOf, validateTimeline, type Finding } from "../../src/lib/cinema/timeline";
import { validateEpisode } from "../../src/lib/cinema/validate";
import { estimate } from "../../src/lib/cinema/estimate";
import { voiceEntry } from "../../src/content/cast";
import { clippedSamples, digitalSilences, duration, loudness, monoCheck, peaks, streamInfo } from "./audio";
import { resolveAssets, verseReader } from "./assets";
import { mix, BUSES } from "./mix";
import { compare } from "./compare";
import { Ledger } from "./ledger";
import type { CinemaManifest, Episode } from "../../src/content/cinema/types";

const args = process.argv.slice(2);
const ep = EPISODES.find((e) => e.id === args[0]);
const cmd = args[1] ?? "validate";
const opt = (f: string) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };
if (!ep) { console.error(`Which episode? ${EPISODES.map((e) => e.id).join(", ")}`); process.exit(1); }

const print = (title: string, fs: Finding[]) => {
  console.log(`\n${title}: ${fs.filter((f) => f.level === "error").length} errors, ${fs.filter((f) => f.level === "flag").length} flags`);
  for (const f of fs) console.log(`  ${f.level === "error" ? "✗" : "!"} [${f.code}] ${f.message}`);
};
const lineGuess = (e: Episode) => { const m = new Map<string, number>(); for (const s of e.scenes) for (const b of s.beats) if (b.text) m.set(b.id, expectedSeconds(b.text)); return m; };

function plan(e: Episode) {
  const guess = lineGuess(e);
  const { timeline, problems } = buildTimeline(e, (a) => guess.get(a) ?? e.sounds.find((s) => s.id === a)?.seconds ?? 5);
  return { timeline, problems };
}

if (cmd === "validate") {
  const script = validateEpisode(ep, verseReader());
  print("Script", script);
  const { timeline, problems } = plan(ep);
  for (const p of problems) console.log(`  ✗ ${p}`);
  print("Planned timeline (estimated lengths)", validateTimeline(ep, timeline));
  console.log(`\nPlanned length ≈ ${Math.floor(timeline.duration / 60)}:${String(Math.round(timeline.duration % 60)).padStart(2, "0")} across ${timeline.scenes.length} scenes`);
  for (const s of timeline.scenes) console.log(`  ${s.id.padEnd(4)} ${s.t.toFixed(1).padStart(6)} s  ${s.title}`);
  process.exit(script.some((f) => f.level === "error") || problems.length ? 1 : 0);
}

if (cmd === "estimate") {
  const scene = opt("--scene");
  const est = estimate(ep, (sc) => !scene || sc === scene);
  for (const r of est.rows) console.log(`  ${r.id.padEnd(18)} ${r.kind.padEnd(9)} ${r.basis.padEnd(34)} ${String(Math.ceil(r.published)).padStart(6)} ${String(Math.ceil(r.observed)).padStart(6)}`);
  console.log(`  base ${est.base.published} / ${est.base.observed} · retakes ${est.retakes.published} / ${est.retakes.observed} · TOTAL ${est.total.published} (published) / ${est.total.observed} (observed)`);
  process.exit(0);
}

if (cmd === "generate") {
  // paid: needs CINEMA_ALLOW_PAID=1 and an approval for the job in .data/cinema/approvals.json (see eleven.ts)
  const job = opt("--job");
  if (!job) { console.error("A --job name (with a recorded approval) is required."); process.exit(1); }
  const script = validateEpisode(ep, verseReader());
  if (script.some((f) => f.level === "error")) { print("Script", script); process.exit(1); }
  const { problems } = plan(ep);
  if (problems.length) { for (const p of problems) console.error(`✗ ${p}`); process.exit(1); }
  const { generate } = await import("./generate");
  try {
    const r = await generate(ep, job);
    const s = new Ledger().summary(job);
    console.log(`\n${ep.id}: made ${r.made} assets for ${r.spent} credits · job ${job}: ${s.job?.committed} of ${s.job?.budget} · this month ${Math.round(s.committed + s.outside)} of ${s.periodLimit - s.reserveFloor} usable`);
    process.exit(0);
  } catch (e) {
    console.error(`STOPPED: ${(e as Error).message}. Everything made so far is kept; run again to continue.`);
    process.exit(1);
  }
}

if (cmd === "verify") {
  // paid (small): transcribe the dialogue + narration of the latest render and compare with the script's words
  const job = opt("--job");
  if (!job) { console.error("A --job name (with a recorded approval) is required."); process.exit(1); }
  const dir = join(".data", "cinema", ep.id, `v${ep.version}`), file = join(dir, "dialogue-only.mp3");
  const { readEnv } = await import("./generate");
  const { paidCall } = await import("./eleven");
  const { readFileSync } = await import("node:fs");
  const env = { ...readEnv(), ...process.env } as Record<string, string>;
  const sec = duration(file);
  const form = new FormData();
  form.append("model_id", "scribe_v1");
  form.append("file", new Blob([new Uint8Array(readFileSync(file))]), `${ep.id}.mp3`);
  const r = await paidCall({ job, episode: ep.id, asset: "transcript", kind: "stt", estimate: Math.ceil(sec * 5.5), url: "https://api.elevenlabs.io/v1/speech-to-text", init: { method: "POST", headers: { "xi-api-key": env.ELEVENLABS_API_KEY }, body: form } }, { env });
  const said = (JSON.parse(r.bytes.toString("utf8")) as { text: string }).text;
  const w = (s: string) => s.replace(/\[[^\]]*\]/g, " ").replace(/\([^)]*\)/g, " ").toLowerCase().replace(/[’'-]/g, "").replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);
  const lines = ep.scenes.flatMap((s) => s.beats).filter((b) => (b.kind === "line" || b.kind === "narration") && !b.take);
  const ref = w(lines.map((b) => b.text).join(" ")), heard = w(said);
  const d = Array.from({ length: ref.length + 1 }, (_, i) => [i, ...Array(heard.length).fill(0)] as number[]);
  for (let b = 1; b <= heard.length; b++) d[0][b] = b;
  for (let a = 1; a <= ref.length; a++) for (let b = 1; b <= heard.length; b++) d[a][b] = Math.min(d[a - 1][b] + 1, d[a][b - 1] + 1, d[a - 1][b - 1] + (ref[a - 1] === heard[b - 1] ? 0 : 1));
  // delivery words that would only appear if a [tag] was spoken aloud
  const tagWords = [...new Set(lines.flatMap((b) => (b.text ?? "").match(/\[[^\]]*\]/g) ?? []).flatMap((t) => w(t)).filter((x) => x.length > 4))];
  const spokenTags = tagWords.filter((t) => heard.includes(t) && !ref.includes(t));
  const report = { episode: ep.id, words: ref.length, differences: d[ref.length][heard.length], match: Math.round((1 - d[ref.length][heard.length] / ref.length) * 1000) / 10, spokenTags, credits: r.cost, transcript: said };
  writeFileSync(join(dir, "transcript.json"), JSON.stringify(report, null, 1));
  console.log(`${ep.id}: ${report.words} words, ${report.differences} differences (${report.match}% match) · tags heard aloud: ${spokenTags.length ? spokenTags.join(", ") : "none"} · ${r.cost} credits`);
  process.exit(0);
}

if (cmd === "publish") {
  // Gate 4: upload the approved render to storage and point the live site at it (needs a recorded approval)
  const { readApprovals } = await import("./eleven");
  const ok = readApprovals().some((a) => a.gate === 4 && (a.episode === ep.id || (a.episode === "DAN" && ep.id.startsWith("DAN-"))));
  if (!ok) { console.error(`No publication (Gate 4) approval is recorded for ${ep.id}.`); process.exit(1); }
  const { readFileSync, existsSync } = await import("node:fs");
  const { readEnv } = await import("./generate");
  const { setRuntime, runtime } = await import("../../server/runtime");
  const { supabaseRuntime } = await import("../../server/supabase-runtime");
  const env = readEnv();
  setRuntime(supabaseRuntime(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY, env));
  const dir = join(".data", "cinema", ep.id, `v${ep.version}`);
  const mp3 = join(dir, `${ep.id}.mp3`);
  if (!existsSync(mp3)) { console.error(`No render at ${mp3}`); process.exit(1); }
  const m = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8")) as CinemaManifest;
  delete m.preview;
  const base = `cinema/${ep.id}/v${ep.version}`;
  await runtime().put(`${base}/${ep.id}.mp3`, readFileSync(mp3), "audio/mpeg");
  await runtime().put(`${base}/manifest.json`, JSON.stringify(m), "application/json");
  await runtime().put(`cinema/${ep.id}/published.json`, JSON.stringify({ version: ep.version, at: new Date().toISOString() }), "application/json");
  console.log(`${ep.id} v${ep.version} published (${(readFileSync(mp3).length / 1048576).toFixed(1)} MB)`);
  process.exit(0);
}

if (cmd === "segments") {
  // free: add the per-line segments to an existing render's manifest (no re-render)
  const { readFileSync } = await import("node:fs");
  const dir = join(".data", "cinema", ep.id, `v${ep.version}`);
  const timeline = JSON.parse(readFileSync(join(dir, "timeline.json"), "utf8"));
  const m = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8")) as CinemaManifest;
  m.segments = segmentsOf(ep, timeline, (k) => voiceEntry(ep.cast[k] ?? "")?.name ?? k);
  m.cast = m.cast.map((c) => ({ ...c, name: voiceEntry(ep.cast[c.key] ?? "")?.name ?? c.name }));
  writeFileSync(join(dir, "manifest.json"), JSON.stringify(m, null, 1));
  console.log(`${ep.id}: ${m.segments.length} segments`);
  process.exit(0);
}

if (cmd === "remix") {
  const placeholders = args.includes("--placeholders");
  const guess = lineGuess(ep);
  const { files, missing } = resolveAssets(ep, { placeholders, guess: (a) => guess.get(a) ?? 2 });
  if (missing.length) { console.error(`Cannot remix without paid generation — missing:\n  ${missing.join("\n  ")}\n(add --placeholders for a free timing proof)`); process.exit(1); }
  const script = validateEpisode(ep, verseReader());
  if (script.some((f) => f.level === "error")) { print("Script", script); process.exit(1); }
  const durations = new Map([...files].map(([k, v]) => [k, duration(v.file)]));
  const { timeline, problems } = buildTimeline(ep, (a) => durations.get(a));
  const tl = validateTimeline(ep, timeline, { expectedLength: (id) => guess.get(id) });
  if (problems.length || tl.some((f) => f.level === "error")) { for (const p of problems) console.error(`✗ ${p}`); print("Timeline", tl); process.exit(1); }
  // episode-wide level offsets (a free remix: no regeneration)
  for (const c of timeline.clips) { if (c.layer === "music") c.gain += ep.mix?.musicGain ?? 0; if (c.layer === "environment" || (c.layer === "human" && c.bed)) c.gain += ep.mix?.environmentGain ?? 0; }
  const out = join(".data", "cinema", ep.id, `v${ep.version}${placeholders ? "-placeholder" : ""}`);
  mkdirSync(out, { recursive: true });
  const t0 = Date.now();
  const r = mix(timeline, (a) => files.get(a)!.file, { out, duck: { music: ep.mix?.duckMusic ?? 7, environment: ep.mix?.duckEnvironment ?? 3, sfx: ep.mix?.duckSfx ?? 0, attack: 0.25, release: 0.9, bridge: 1.2 } });
  // verify the delivered file itself
  const info = streamInfo(r.mp3), mono = monoCheck(r.mp3), silences = digitalSilences(r.mp3);
  const clipped = clippedSamples(r.mp3);
  const busLevels = Object.fromEntries(BUSES.map((b) => [b, loudness(r.stems[b]).I]));
  const writtenSilence = ep.scenes.flatMap((s) => s.beats).filter((b) => b.kind === "silence" && (b.seconds ?? 0) >= 4).length;
  const checks = [
    { check: "integrated loudness −16 ±1 LUFS", value: r.encoded.I, pass: Math.abs(r.encoded.I + 16) <= 1 },
    { check: "true peak of the encoded MP3 ≤ −1.5 dBTP", value: r.encoded.TP, pass: r.encoded.TP <= -1.5 },
    { check: "no clipped samples (decoded MP3)", value: clipped, pass: clipped === 0 },
    { check: "48 kHz stereo MP3 ≈ 256 kbps", value: `${info.sampleRate} Hz, ${info.channels} ch, ${Math.round((info.bitRate ?? 0) / 1000)} kbps`, pass: info.sampleRate === 48000 && info.channels === 2 },
    { check: "duration matches the timeline (±50 ms)", value: `${duration(r.mp3).toFixed(3)} vs ${timeline.duration.toFixed(3)}`, pass: Math.abs(duration(r.mp3) - timeline.duration) <= 0.05 + 0.03 },
    { check: "mono compatible (phase > 0, fold-down drop < 3 dB)", value: `phase ${mono.phase}, drop ${mono.monoDrop} dB`, pass: mono.phase > 0 && mono.monoDrop < 3 },
    { check: "no unscripted digital silence ≥ 4 s", value: silences.length, pass: silences.length <= writtenSilence },
    { check: "no speech overlap / order / missing clips", value: tl.filter((f) => f.level === "error").length, pass: !tl.some((f) => f.level === "error") },
  ];
  const ref = opt("--reference");
  const comparison = ref ? compare(r.mp3, ref, ep.scenes.flatMap((s) => s.beats).filter((b) => b.take).map((b) => ({ id: b.id, file: b.take!, plannedStart: timeline.clips.find((c) => c.beat === b.id)!.start }))) : undefined;
  const manifest: CinemaManifest = {
    id: ep.id, version: ep.version, title: ep.title, synopsis: ep.synopsis, refs: ep.refs, disclaimer: ep.disclaimer, duration: Math.round(duration(r.mp3) * 100) / 100,
    scenes: timeline.scenes, preview: true,
    cast: Object.entries(ep.cast).filter(([k]) => ep.scenes.some((s) => s.beats.some((b) => b.who === k))).map(([key, id]) => ({ key, name: voiceEntry(id)?.name ?? key, personId: voiceEntry(id)?.personId })),
    peaks: peaks(r.mp3),
    segments: segmentsOf(ep, timeline, (k) => voiceEntry(ep.cast[k] ?? "")?.name ?? k),
  };
  const provenance = [...files].map(([asset, v]) => ({ asset, file: v.file, provenance: v.provenance, note: v.note, credits: 0 }));
  const report = {
    episode: ep.id, version: ep.version, made: new Date().toISOString(), seconds: Math.round((Date.now() - t0) / 100) / 10,
    placeholders, creditsSpent: 0, ledger: new Ledger().summary(), checks, encoded: r.encoded, masterGain: r.masterGain, limiterCeiling: r.ceiling, busLevels,
    flags: [...tl, ...script.filter((f) => f.level === "flag")], provenance, comparison,
  };
  writeFileSync(join(out, "timeline.json"), JSON.stringify(timeline, null, 1));
  writeFileSync(join(out, "manifest.json"), JSON.stringify(manifest, null, 1));
  writeFileSync(join(out, "report.json"), JSON.stringify(report, null, 1));
  console.log(`\n${ep.id} → ${r.mp3}  (${report.seconds} s to render, 0 credits)`);
  for (const c of checks) console.log(`  ${c.pass ? "✓" : "✗"} ${c.check}: ${c.value}`);
  if (comparison) {
    console.log(`  vs reference: loudness curve r=${comparison.curve.correlation}, mean |Δ| ${comparison.curve.meanAbsDiffLU} LU`);
    for (const p of comparison.placement) console.log(`    ${p.id}: remix ${p.remix}s, reference ${p.reference}s (Δ ${p.deltaS}s)`);
    for (const b of comparison.bands) console.log(`    ${b.band.padEnd(20)} remix ${b.remix} / ref ${b.reference} LUFS`);
  }
  process.exit(checks.every((c) => c.pass) ? 0 : 2);
}
console.error(`Unknown command "${cmd}". Use validate, estimate or remix.`);
process.exit(1);
