// Huddle's sound effects, made once with ElevenLabs sound generation and kept in public/sounds/huddle/<name>.mp3.
// Paid calls go only through scripts/cinema/eleven.ts: CINEMA_ALLOW_PAID=1, a recorded approval for the job below in
// .data/cinema/approvals.json, and a reservation in the ledger. Files that already exist are never made again.
//   npm run huddle:sounds -- plan             what would be made and what it would cost (no network, no charge)
//   npm run huddle:sounds -- status           the account's credits this period (a free read)
//   npm run huddle:sounds -- make [names…]    make the missing sounds (paid; needs the approval)
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { assertPaidAllowed, paidCall } from "./cinema/eleven";
import { Ledger } from "./cinema/ledger";
import { readEnv } from "./cinema/generate";
import { PUBLISHED, OBSERVED } from "../src/lib/cinema/estimate";

export const JOB = "huddle-sfx-2026-11";
const API = "https://api.elevenlabs.io";
const OUT = "public/sounds/huddle";
const MANIFEST = "src/content/huddle-sounds.json";

/** our own sounds: warm and acoustic, no vocals, nothing that imitates another game's music */
export const SOUNDS: { name: string; seconds: number; loop?: boolean; prompt: string }[] = [
  { name: "lobby", seconds: 30, loop: true, prompt: "Warm, upbeat acoustic waiting music for a friendly quiz night: plucked nylon guitar, light hand percussion, soft claps, gentle and welcoming, steady tempo, seamless loop, no vocals" },
  { name: "countdown", seconds: 20, loop: true, prompt: "Light quiz countdown music bed: soft marimba pulse and muted pizzicato strings over a ticking shaker, quietly building tension, steady tempo, seamless loop, no vocals" },
  { name: "tick", seconds: 1, prompt: "A single soft wooden clock tick, clean and close, short" },
  { name: "timeup", seconds: 3, prompt: "A warm, soft gong hit with a short shimmering tail, signalling that time is up" },
  { name: "reveal", seconds: 2, prompt: "A short bright chime flourish of two rising notes on a celesta, revealing an answer" },
  { name: "correct", seconds: 2, prompt: "A cheerful, gentle success chime with a small sparkle, for a correct answer" },
  { name: "wrong", seconds: 2, prompt: "A soft, low, muted two-note descending tone on a felt piano, gentle and kind, for a wrong answer" },
  { name: "board", seconds: 4, prompt: "A short snare drum roll building up and ending with a light cymbal tap" },
  { name: "podium", seconds: 7, prompt: "A short triumphant celebration fanfare with brass and strings and a timpani roll, warm and joyful" },
];
const estimate = (s: { seconds: number }) => Math.ceil(s.seconds * PUBLISHED.sfxPerSec);

/** the account's credits used this period (a free read; retried, since the API rate-limits it) */
async function used(key: string): Promise<number> {
  for (let i = 0; ; i++) {
    const r = await fetch(`${API}/v1/user/subscription`, { headers: { "xi-api-key": key } });
    if (r.ok) return ((await r.json()) as { character_count: number }).character_count;
    if (i >= 5 || (r.status !== 429 && r.status < 500)) throw new Error(`could not read the account balance (${r.status})`);
    await new Promise((ok) => setTimeout(ok, 4000 * (i + 1)));
  }
}

const [cmd = "plan", ...names] = process.argv.slice(2);
const todo = SOUNDS.filter((s) => (!names.length || names.includes(s.name)) && !existsSync(`${OUT}/${s.name}.mp3`));
if (cmd === "plan") {
  for (const s of todo) console.log(`${s.name.padEnd(10)} ${String(s.seconds).padStart(2)} s${s.loop ? " loop" : "     "}  reserve ${estimate(s)} credits (usually about ${Math.ceil(s.seconds * OBSERVED.sfxPerSec)})`);
  const sec = todo.reduce((n, s) => n + s.seconds, 0);
  console.log(`${todo.length} sounds, ${sec} s: reserves ${todo.reduce((n, s) => n + estimate(s), 0)} credits at the published rate; past runs were charged about ${Math.ceil(sec * OBSERVED.sfxPerSec)}.`);
} else if (cmd === "status") {
  const env = { ...readEnv(), ...process.env } as Record<string, string>;
  const r = await fetch(`${API}/v1/user/subscription`, { headers: { "xi-api-key": env.ELEVENLABS_API_KEY ?? "" } });
  if (!r.ok) throw new Error(`could not read the account (${r.status})`);
  const a = (await r.json()) as { character_count: number; character_limit: number; next_character_count_reset_unix?: number };
  console.log(`used ${a.character_count} of ${a.character_limit} credits this period; ${a.character_limit - a.character_count} left${a.next_character_count_reset_unix ? `; renews ${new Date(a.next_character_count_reset_unix * 1000).toISOString().slice(0, 10)}` : ""}`);
} else if (cmd === "make") {
  const env = { ...readEnv(), ...process.env } as Record<string, string>;
  const key = env.ELEVENLABS_API_KEY;
  if (!key) throw new Error("ELEVENLABS_API_KEY is not set");
  mkdirSync(OUT, { recursive: true });
  // the approval sets the budget; the account says what was already spent this period (this computer's ledger may be
  // new, so it can't know about earlier spending on its own)
  const approval = assertPaidAllowed(JOB, env);
  const ledger = new Ledger();
  ledger.setBudget(JOB, approval.cap);
  const before = await used(key);
  ledger.setOutsideSpend(Math.max(0, before - ledger.chargedThisPeriod()));
  for (const s of todo) {
    const res = await paidCall({ job: JOB, episode: "huddle", asset: s.name, kind: "sfx", estimate: estimate(s), url: `${API}/v1/sound-generation?output_format=mp3_44100_128`,
      init: { method: "POST", headers: { "xi-api-key": key, "Content-Type": "application/json" }, body: JSON.stringify({ text: s.prompt, model_id: "eleven_text_to_sound_v3", duration_seconds: s.seconds, loop: !!s.loop, prompt_influence: 0.5 }) } }, { env, ledger });
    if (res.bytes.length < 500) throw new Error(`${s.name}: empty audio`);
    writeFileSync(`${OUT}/${s.name}.mp3`, res.bytes);
    console.log(`made ${s.name} (${res.bytes.length} bytes)`);
  }
  const ready = SOUNDS.map((s) => s.name).filter((n) => existsSync(`${OUT}/${n}.mp3`));
  writeFileSync(MANIFEST, JSON.stringify(ready) + "\n");
  // the balance catches up a few seconds after a request, so the run is measured as a whole, after a pause
  await new Promise((ok) => setTimeout(ok, 15000));
  const after = await used(key);
  console.log(`charged ${after - before} credits for ${todo.length} sounds (measured from the account). Ready: ${ready.join(", ")}`);
} else {
  console.error("use: plan | status | make [names…]");
  process.exit(1);
}
