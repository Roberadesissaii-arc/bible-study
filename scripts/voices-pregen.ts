// Makes the people's voices ahead of time and saves them in Supabase Storage, so the first person to press play hears
// the clip at once instead of waiting for it to be made. Safe to run again: a clip already saved is skipped.
//   npm run voices:pregen                     make what fits in this month's ElevenLabs allowance (keeps a reserve)
//   npm run voices:pregen -- --dry            only count what is missing and what it would cost
//   npm run voices:pregen -- --budget 10000   spend at most this many ElevenLabs characters
//   npm run voices:pregen -- --stories-only   skip the "says" clips (people saying their own words)
//   npm run voices:pregen -- --reserve 0      use the whole of this month's allowance
// Order: the next two weeks of Person of the Day, then everyone else's story, then their own words.
// Storage: a clip is ~0.2–0.5 MB, so all of them together are well under 1 GB (Supabase's free plan).
// It also uploads anything already made on this computer (.data/), so nothing is paid for twice.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { setRuntime, runtime } from "../server/runtime";
import { supabaseRuntime } from "../server/supabase-runtime";
import { premake, elevenFileFor, type Role } from "../server/voice";
import { CHARACTERS } from "../src/content/characters";
import { personOfDayId, personaOf, saysRole, saysScript, storyScript } from "../src/content/voices";
import { getPassage } from "../src/lib/corpus";
import { formatRef } from "../src/lib/refs";

const args = process.argv.slice(2);
const flag = (f: string) => args.includes(f);
const num = (f: string) => { const i = args.indexOf(f); return i >= 0 ? Number(args[i + 1]) : undefined; };
const RESERVE = num("--reserve") ?? 6000; // ElevenLabs characters left for live use (the Study Guide's answers, plan narrations)

// the server's secrets, from .env.local
const env: Record<string, string> = {};
for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) { const m = /^([A-Z0-9_]+)=(.*)$/.exec(line); if (m) env[m[1]] = m[2].trim(); }
const secret = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
if (!env.SUPABASE_URL || !secret) { console.error("SUPABASE_URL and SUPABASE_SECRET_KEY are needed in .env.local"); process.exit(1); }
setRuntime(supabaseRuntime(env.SUPABASE_URL, secret, env));

// the Bible text is read from public/data like the page does
const realFetch = globalThis.fetch;
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input);
  if (url.startsWith("/")) { const f = join("public", url); return new Response(existsSync(f) ? readFileSync(f) : null, { status: existsSync(f) ? 200 : 404 }); }
  return realFetch(input, init);
}) as typeof fetch;

/* 1. upload what this computer already made */
function walk(dir: string): string[] { return readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? walk(p) : [p]; }); }
const TYPE: Record<string, string> = { mp3: "audio/mpeg", txt: "text/plain; charset=utf-8", webp: "image/webp", png: "image/png", jpg: "image/jpeg", json: "application/json" };
let uploaded = 0;
for (const dir of [".data/voice", ".data/plan-images"].filter(existsSync)) {
  for (const f of walk(dir)) {
    const path = relative(".data", f).replace(/\\/g, "/");
    if (await runtime().has(path)) continue;
    if (!flag("--dry")) await runtime().put(path, readFileSync(f), TYPE[f.split(".").pop() ?? ""] ?? "application/octet-stream");
    uploaded++;
  }
}
console.log(`${flag("--dry") ? "Would upload" : "Uploaded"} ${uploaded} file(s) already made on this computer.`);

/* 2. what to make */
type Job = { label: string; text: string; role: Role; persona: string; mode: "story" | "says"; context?: string };
const jobs: Job[] = [];
const today = Math.floor(Date.now() / 864e5);
const order = [...new Set([...Array.from({ length: 14 }, (_, i) => personOfDayId(today + i)), ...CHARACTERS.map((c) => c.id)])];
for (const id of order) {
  const c = CHARACTERS.find((x) => x.id === id);
  if (c?.story) jobs.push({ label: `${c.name} — story`, text: storyScript(c.story), role: `person:${c.id}`, persona: personaOf(c), mode: "story" });
}
if (!flag("--stories-only")) {
  for (const c of CHARACTERS) for (const sp of c.speaks ?? []) {
    const verses = await getPassage(sp.ref).catch(() => null);
    if (!verses?.length) continue;
    const { words, scene } = saysScript(verses, sp.evidence);
    jobs.push({ label: `${c.name} — says (${formatRef(sp.ref)})`, text: words, role: saysRole(c.id, sp.ref), persona: personaOf(c), mode: "says", context: `${formatRef(sp.ref)}: ${scene}` });
  }
}
const missing: Job[] = [];
for (const j of jobs) if (!(await runtime().has(`voice/${elevenFileFor(j.text, j.role, j.mode)}`))) missing.push(j);
const need = missing.reduce((n, j) => n + j.text.length, 0);
console.log(`${jobs.length} clips in all: ${jobs.length - missing.length} already saved, ${missing.length} to make (~${need.toLocaleString()} characters).`);

/* 3. how much ElevenLabs allowance there is */
const sub = await realFetch("https://api.elevenlabs.io/v1/user/subscription", { headers: { "xi-api-key": env.ELEVENLABS_API_KEY ?? "" } }).then((r) => r.json()).catch(() => null) as { character_count?: number; character_limit?: number; next_character_count_reset_unix?: number } | null;
const left = sub?.character_limit != null ? sub.character_limit - (sub.character_count ?? 0) : 0;
const resets = sub?.next_character_count_reset_unix ? new Date(sub.next_character_count_reset_unix * 1000).toISOString().slice(0, 10) : "?";
const budget = Math.min(num("--budget") ?? Infinity, Math.max(0, left - RESERVE));
console.log(`ElevenLabs: ${left.toLocaleString()} characters left this month (resets ${resets}); spending up to ${budget.toLocaleString()}, keeping ${RESERVE.toLocaleString()} for live use.`);
if (flag("--dry") || !missing.length) process.exit(0);

/* 4. make them, in order, until the budget is spent (directed text adds ~10% in delivery cues) */
let spent = 0, made = 0;
for (const j of missing) {
  const cost = Math.ceil(j.text.length * 1.12);
  if (spent + cost > budget) { console.log(`Budget reached. Run again after ${resets} to make the remaining ${missing.length - made}.`); break; }
  const r = await premake(j, env).catch((e: Error) => ({ file: "", made: false, error: `network (${e.message})` }));
  if (r.error) { console.log(`  ✗ ${j.label}: ${r.error}`); if (r.error === "quota" || r.error === "auth") break; continue; }
  spent += cost; made++;
  console.log(`  ✓ ${j.label}`);
}
console.log(`Made ${made} clip(s), about ${spent.toLocaleString()} characters.`);
process.exit(0);
