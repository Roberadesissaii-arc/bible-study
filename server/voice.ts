// Narration, served by Vite (dev and preview). ElevenLabs first — a chosen narrator for each kind of text, with its
// own delivery — and Fish Audio as the fallback when ElevenLabs is not set up or its allowance is used up.
//   POST /api/voice          { text, role }  → { url }   (made once, then reused)
//   GET  /api/voice/<hash>.mp3                → the audio
// Keys stay on the server (.env.local) and are never logged or sent to the page.
// Fish: the model is always sent in the `model` header (without it Fish Audio bills its paid model).
// Protections: same-origin only, signed-in real accounts when hosted, a length limit, the per-person burst and daily
// character quota (atomic), site-wide budgets reserved before every paid request (server/budget.ts: live ElevenLabs clips
// have their OWN monthly budget and key, ELEVENLABS_LIVE_MONTHLY_CHARS / ELEVENLABS_LIVE_API_KEY, default off, so they
// can never use the credits Bible Cinema production relies on), and one request per text at a time. Audio is cached in .data/voice/ (git-ignored) by a hash of voice+settings+text.
import { createHash } from "node:crypto";
import { admit, runtime, today } from "./runtime";
import { bodyError, readBody, sendBuffer, sendJson } from "./http";
import { budgetEnabled, release, reserve, settle, tokensOf, type Reservation } from "./budget";
import { screen } from "./moderation";
import type { IncomingMessage, ServerResponse } from "node:http";
import { voiceSlot, type VoiceKind } from "../src/content/voices";

const FISH_URL = "https://api.fish.audio/v1/tts";
export const FREE_MODEL = "s2.1-pro-free";
const ELEVEN_URL = "https://api.elevenlabs.io/v1/text-to-speech";
/** Eleven v4: ElevenLabs' most expressive model; it follows delivery directions in square brackets ([sighs], [softly]…). */
export const ELEVEN_MODEL = "eleven_v4";
/** ElevenLabs Starter is ~44k characters a month, so it is rationed per day; Fish takes over beyond that. */
const MAX_TEXT = 5000;
const HASH = /^[a-f0-9]{24}\.mp3$/;

/** Who narrates what: voices from the account's library, each with delivery suited to the job. */
export type Role = "intro" | "session" | "guide" | `person:${string}`;
type Settings = { stability: number; similarity_boost: number; style: number; use_speaker_boost: boolean; speed: number };
type Narrator = { voice: string; name: string; settings: Settings };
export const NARRATORS: Record<"intro" | "session" | "guide", Narrator> = {
  // a plan's welcome: a warm, captivating storyteller
  intro: { voice: "JBFqnCBsd6RMkjVDRZzb", name: "George", settings: { stability: 0.45, similarity_boost: 0.8, style: 0.35, use_speaker_boost: true, speed: 0.98 } },
  // a session: Scripture read steadily and clearly, with the teaching around it
  session: { voice: "cCYjmrGZaI86GUJ7F2Nn", name: "David", settings: { stability: 0.62, similarity_boost: 0.8, style: 0.15, use_speaker_boost: true, speed: 0.94 } },
  // the Study Guide's answers: a friendly, comforting teacher
  guide: { voice: "DODLEQrClDo8wCz460ld", name: "Lauren", settings: { stability: 0.5, similarity_boost: 0.75, style: 0.25, use_speaker_boost: true, speed: 1.0 } },
};

const json = sendJson;
type Ledger = { day: string; chars: number; eleven?: number; elevenOff?: string };
const readLedger = async (): Promise<Ledger> => { const l = await runtime().record<Ledger>("voice-ledger"); return l?.day === today() ? l : { day: today(), chars: 0, eleven: 0 }; };
const writeLedger = (l: Ledger) => runtime().saveRecord("voice-ledger", l);
/** clips known to be saved (a clip never changes once made, so a yes is remembered) */
const known = new Set<string>();
/** learn every saved clip's name in one go (a list per few minutes), so most checks need no storage request */
let listed: { at: number; job: Promise<void> } | null = null;
const learn = () => {
  if (!listed || Date.now() - listed.at > 5 * 60_000) {
    listed = { at: Date.now(), job: (runtime().list?.("voice") ?? Promise.resolve([])).then((names) => { for (const n of names) if (HASH.test(n)) known.add(n); }).catch(() => {}) };
  }
  return listed.job;
};
const stored = async (file: string) => {
  if (known.has(file)) return true;
  await learn();
  if (known.has(file)) return true;
  const yes = await runtime().has(`voice/${file}`);
  if (yes) known.add(file);
  return yes;
};
const hashName = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 24) + ".mp3";
type Out = { status: number; body: unknown };
const pending = new Map<string, Promise<Out>>();

/** People telling their own story in the first person. Each age-and-gender group has a pool of different voices from
 *  the account's library, handed out in turn, so people of the same kind sound different, and each person always keeps
 *  the same voice. Delivery is warmer and more expressive than the narrators', with a little variety per person. */
const POOLS: Record<VoiceKind, [string, string][]> = {
  "m-young": [["24EI9FmmGvJruwUi7TJM", "Lowy"], ["9KsetBCT7UMILPg6Ksvu", "Victor"], ["bIHbv24MWmeRgasZH58o", "Will"], ["TX3LPaxmHKxFdv7VOQHJ", "Liam"], ["IKne3meq5aSn9XLyUdCD", "Charlie"]],
  "m-mid": [["NaMUH1vcebhHvD4z3Lku", "Asher"], ["7fbQ7yJuEo56rYjrYaEh", "John"], ["G17SuINrv2H9FC6nvetn", "Christopher"], ["QngvLQR8bsLR5bzoa6Vv", "Michael"], ["nPczCjzI2devNBz1zQrb", "Brian"], ["cjVigY5qzO86Huf0OWal", "Eric"], ["iP95p4xoKVk53GoZ742B", "Chris"], ["CwhRBWXzGAHq8TQ4Fs17", "Roger"], ["onwK4e9ZLuTAKqWW03F9", "Daniel"]],
  "m-old": [["PerZoH0r6nxBZXCoIPpv", "Michael Moody"], ["pqHfZKP75CvOlQylNhV4", "Bill"], ["NOpBlnGInO9m6vDvFkFC", "Spuds"], ["wAGzRVkxKEs8La0lmdrE", "Sully"]],
  "m-deep": [["2gPFXx8pN3Avh27Dw5Ma", "Oxley"], ["wAGzRVkxKEs8La0lmdrE", "Sully"], ["pNInz6obpgDQGcFmaJgB", "Adam"]],
  "f-young": [["SaqYcK3ZpDKBAImA8AdW", "Jane"], ["cVd39cx0VtXNC13y5Y7z", "Hope"], ["X5TrDQH2sHEOcMNi8npx", "Joanne"], ["EXAVITQu4vr4xnSDxMaL", "Sarah"], ["NDTYOmYEjbDIVCKB35i3", "Paige"], ["kdmDKE6EkgrWrrykO9Qt", "Alexandra"], ["hA4zGnmTwX2NQiTRMt7o", "Riley"], ["cgSgspJ2msm6clMCkdW9", "Jessica"]],
  "f-mid": [["OOk3INdXVLRmSaQoAX9D", "Alicia"], ["aRlmTYIQo6Tlg5SlulGC", "Charlotte"], ["qSeXEcewz7tA0Q0qk9fH", "Victoria"], ["pFZP5JQG7iQjIQuC4Bku", "Lily"], ["NFFZBoF6tNodi008z7VH", "Grace"], ["hpp4J3VqNfWAUOO0d1Us", "Bella"], ["XrExE9yKIg1WjnnlVkGX", "Matilda"], ["tMXujoAjiboschVOhAnk", "Clara"]],
  "f-old": [["vFLqXa8bgbofGarf6fZh", "Muffins"], ["NFFZBoF6tNodi008z7VH", "Grace"], ["pFZP5JQG7iQjIQuC4Bku", "Lily"]],
};
/** The narrator for a role; for a person, their own voice and delivery. */
export function narratorFor(role: Role): Narrator {
  if (!role.startsWith("person:")) return NARRATORS[role as keyof typeof NARRATORS];
  const { kind, index } = voiceSlot(role.slice(7));
  const pool = POOLS[kind], [voice, name] = pool[index % pool.length];
  const lap = Math.floor(index / pool.length), old = kind.endsWith("old");
  return {
    voice, name,
    settings: {
      // lower stability = a wider emotional range (ElevenLabs); old voices a little steadier
      stability: kind === "m-deep" ? 0.3 : old ? 0.42 : 0.32 + (index % 3) * 0.03,
      similarity_boost: 0.8, style: kind === "m-deep" ? 0.5 : 0.35 + (index % 2) * 0.05, use_speaker_boost: true,
      // a second person on the same voice is told a touch slower or quicker, so the two still sound different
      speed: (old ? 0.9 : 0.97) + (lap % 2 ? -0.04 : 0) + (lap > 1 ? 0.05 : 0),
    },
  };
}
const isRole = (r: unknown): r is Role => typeof r === "string" && (Object.hasOwn(NARRATORS, r) || /^person:[a-z0-9-]{2,40}(~[mf]-(young|mid|old|deep))?$/.test(r));

/** The exact request sent to Fish Audio (the model header is always set). */
export function buildTts(text: string, key: string, voice: string, model: string) {
  return {
    url: FISH_URL,
    init: {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", model },
      body: JSON.stringify({ text, reference_id: voice, format: "mp3", mp3_bitrate: 128, language: "en", latency: "normal", chunk_length: 200, normalize: true, prosody: { speed: 1.0 } }),
    },
  };
}
/** The exact request sent to ElevenLabs for a role. */
export function buildEleven(text: string, key: string, role: Role) {
  const n = narratorFor(role);
  return {
    url: `${ELEVEN_URL}/${n.voice}?output_format=mp3_44100_96`,
    init: { method: "POST", headers: { "xi-api-key": key, "Content-Type": "application/json", Accept: "audio/mpeg" }, body: JSON.stringify({ text, model_id: ELEVEN_MODEL, voice_settings: n.settings }) },
  };
}

/** F06: live clips use only their own ElevenLabs key, and only with a live budget set. The Bible Cinema key
 *  (ELEVENLABS_API_KEY) is never a fallback, so live listening can't draw on the Cinema allowance. */
export function liveElevenKey(env: Record<string, string | undefined>): string | undefined {
  return budgetEnabled(env as Record<string, string>, "eleven-live") ? env.ELEVENLABS_LIVE_API_KEY?.trim() || undefined : undefined;
}

async function speak(req: IncomingMessage, res: ServerResponse, env: Record<string, string>) {
  const fishKey = env.FISH_API_KEY?.trim(), fishVoice = env.FISH_VOICE_ID?.trim(), fishModel = env.FISH_TTS_MODEL?.trim() || FREE_MODEL;
  // live clips use their own ElevenLabs key and monthly budget (never the Bible Cinema allowance); zero budget = Fish only
  const elevenKey = liveElevenKey(env);
  const fishOk = !!(fishKey && fishVoice) && budgetEnabled(env, "fish-live");
  if (!elevenKey && !fishOk) return json(res, 503, { error: "not_configured" });
  let input: { text?: unknown; role?: unknown; persona?: unknown; mode?: unknown; context?: unknown };
  try { input = JSON.parse(await readBody(req, 40_000)); } catch (e) { return e instanceof SyntaxError ? json(res, 400, { error: "bad_json" }) : bodyError(res, e); }
  if (!input || typeof input !== "object") return json(res, 400, { error: "bad_request" });
  const text = typeof input.text === "string" ? input.text.replace(/\s+/g, " ").trim() : "";
  const role: Role = isRole(input.role) ? input.role : "session";
  // who is speaking (name and title), to brief the voice director; plain words only
  const persona = typeof input.persona === "string" ? input.persona.replace(/[^\p{L}\p{N} ,.’'-]/gu, "").slice(0, 80) : "";
  // "story": a person remembering their life; "says": a person saying their own words in the moment (context = the scene)
  const mode: Mode = input.mode === "says" ? "says" : "story";
  const context = typeof input.context === "string" ? input.context.replace(/\s+/g, " ").slice(0, 900) : "";
  if (text.length < 2 || text.length > MAX_TEXT) return json(res, 400, { error: "bad_text" });
  // screened before anything is counted or paid for (F13); Scripture's own words always pass
  const verdict = screen(text, "voice");
  if (!verdict.ok) return json(res, 422, { error: "content_not_allowed", reason: verdict.reason });

  // the same text in the same voice is made once: an ElevenLabs copy first, then a Fish copy
  const elevenFile = elevenFileFor(text, role, mode);
  const fishFile = hashName(`${fishModel}|${fishVoice}|${text}`);
  if (await stored(elevenFile)) return json(res, 200, { url: `/api/voice/${elevenFile}`, cached: true });
  // something new to make: check who is asking and that they have room today
  const ok = await admit(req, "voiceChars", text.length, env);
  if ("error" in ok) return json(res, ok.status, { error: ok.error });
  const ledger = await readLedger();
  const useEleven = !!elevenKey && ledger.elevenOff !== today();
  // an older Fish copy is used only when ElevenLabs can't make this one now
  if (!useEleven && (await stored(fishFile))) return json(res, 200, { url: `/api/voice/${fishFile}`, cached: true });
  const file = useEleven ? elevenFile : fishFile;
  let job = pending.get(file);
  if (!job) {
    const first: Promise<Out> = useEleven ? makeEleven(text, file, elevenKey!, role, env, persona, mode, context) : fishOk ? makeFish(text, file, fishKey!, fishVoice!, fishModel, env) : Promise.resolve({ status: 429, body: { error: "daily_cap" } });
    job = first.then(async (out) => {
      // ElevenLabs out of allowance or refusing: Fish takes over, so the narrator never goes silent
      if (useEleven && out.status !== 200 && fishOk) {
        if ((out.body as { error?: string }).error === "quota") await writeLedger({ ...(await readLedger()), elevenOff: today() });
        return makeFish(text, fishFile, fishKey!, fishVoice!, fishModel, env);
      }
      return out;
    }).finally(() => pending.delete(file));
    pending.set(file, job);
  }
  const out = await job;
  return json(res, out.status, out.body);
}

/** the saved file for a text in a role's ElevenLabs voice (the same text in the same voice is made only once) */
export function elevenFileFor(text: string, role: Role, mode: Mode = "story") {
  const n = narratorFor(role);
  return hashName(`eleven|${ELEVEN_MODEL}|${role.startsWith("person:") ? `directed-${mode}|` : ""}${n.voice}|${JSON.stringify(n.settings)}|${text.replace(/\s+/g, " ").trim()}`);
}

/** Make a clip ahead of time (scripts/voices-pregen.ts), so the first person to press play hears it at once. Uses
 *  ElevenLabs only and does not count against the day's live allowance. */
export async function premake(input: { text: string; role: Role; persona?: string; mode?: Mode; context?: string }, env: Record<string, string>): Promise<{ file: string; made: boolean; error?: string }> {
  const text = input.text.replace(/\s+/g, " ").trim(), mode = input.mode ?? "story";
  const file = elevenFileFor(text, input.role, mode);
  if (await stored(file)) return { file, made: false };
  const key = env.ELEVENLABS_API_KEY?.trim();
  if (!key) return { file, made: false, error: "not_configured" };
  const out = await makeEleven(text, file, key, input.role, env, input.persona ?? "", mode, input.context ?? "", false);
  if (out.status === 200) known.add(file);
  return out.status === 200 ? { file, made: true } : { file, made: false, error: (out.body as { error?: string }).error ?? "failed" };
}

/* ── the voice director ── */
export type Mode = "story" | "says";
const AGE: Record<VoiceKind, string> = { "m-young": "a young man", "m-mid": "a man in the prime of life", "m-old": "an old man", "m-deep": "a towering, imposing man", "f-young": "a young woman", "f-mid": "a woman in the prime of life", "f-old": "an old woman" };
const TAGS = "[softly] [warmly] [quietly] [whispers] [sighs] [exhales] [sad] [solemnly] [awed] [firmly] [proudly] [regretfully] [hesitant] [excited] [laughs softly] [voice breaking] [short pause] [long pause]";
/** the words of a text, ignoring cues, punctuation and case: used to prove the director changed no words */
export const wordsOf = (s: string) => (s.replace(/\[[^\]]*\]/g, " ").toLowerCase().replace(/[’']/g, "").match(/[a-z0-9]+/g) ?? []).join(" ");
/** Adds delivery cues to a first-person story so it is performed like a memory, not read. Falls back to the plain
 *  story (with one opening direction) if the AI is not set up, fails, or changes any word. Cached per person. */
export async function direct(text: string, personId: string, env: Record<string, string>, persona = "", mode: Mode = "story", context = ""): Promise<string> {
  const who = AGE[voiceSlot(personId).kind]; // personId may carry an age for the scene ("david~m-young")
  const plain = mode === "says" ? `[${who === AGE["m-deep"] ? "booming, defiant" : "speaking in the moment, heartfelt"}] ${text}` : `[${who === AGE["m-deep"] ? "low, commanding voice" : "warm, unhurried, remembering"}] ${text}`;
  const cache = `voice/scripts/${hashName(`${mode}|${personId}|${text}`).replace(".mp3", ".txt")}`;
  const have = await runtime().get(cache);
  if (have) return have.toString("utf8");
  const key = env.DEEPSEEK_API_KEY?.trim();
  if (!key) return plain;
  // the director counts against the site-wide DeepSeek budget (F05); without room the plain direction is used
  const budget = await reserve(env, "deepseek", tokensOf(text.length + context.length + 2500) + 2500);
  if (!budget) return plain;
  let used: number | null = null;
  const system = mode === "says" ? [
    "You are a voice director preparing ONE live line of dialogue for an expressive text-to-speech actor.",
    "This is not narration and not a memory: the speaker is saying these words right now, inside the scene described. The listener should feel they are standing there.",
    "Read the scene to decide how the words are said: praying, weeping, pleading, singing, rejoicing, commanding, rebuking, whispering, shouting across a field — and to whom.",
    "Rules: do NOT change, add, remove or reorder any word. You may only insert: audio tags in square brackets, ellipses (…) for pauses and breaths, em dashes, and CAPITALS on at most two words for emphasis.",
    `Use tags from: ${TAGS} [praying] [pleading] [weeping] [joyfully] [shouting] [urgently] [tenderly] [defiantly] [trembling] [breathless] [in awe], or a short description of the delivery (e.g. [kneeling, praying through tears]).`,
    "Begin with one tag that sets the moment. Use 2 to 6 tags in total. Output only the performance text.",
  ].join("\n") : [
    "You are a voice director preparing a first-person monologue for an expressive text-to-speech actor.",
    "Add delivery cues so it sounds lived and performed by the speaker — a person remembering their own story aloud — not read.",
    "Rules: do NOT change, add, remove or reorder any word. You may only insert: audio tags in square brackets, ellipses (…) for pauses, em dashes, and CAPITALS on at most two words for emphasis.",
    `Use tags only from: ${TAGS}. Begin with one short descriptive tag for the whole performance (e.g. [Old man, warm, reflective]).`,
    "Use 4 to 8 tags in total, each where the feeling changes (grief, wonder, regret, resolve, tenderness). Never a tag inside a quotation unless it fits the quoted words.",
    "Output only the performance text.",
  ].join("\n");
  const user = mode === "says" ? `Speaker: ${persona || personId} — ${who}.\nThe scene (from Scripture): ${context}\n\nThe words they say:\n${text}` : `Speaker: ${persona || personId} — ${who}.\n\n${text}`;
  try {
    const r = await fetch(env.DEEPSEEK_ENDPOINT || "https://api.deepseek.com/chat/completions", {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ model: env.DEEPSEEK_MODEL || "deepseek-flash", messages: [{ role: "system", content: system }, { role: "user", content: user }], thinking: { type: "disabled" }, max_tokens: 2500, temperature: 0.7, stream: false }),
      signal: AbortSignal.timeout(60_000),
    });
    const j = (await r.json().catch(() => null)) as { usage?: { total_tokens?: number }; choices?: { message?: { content?: string } }[] } | null;
    used = r.ok ? Number(j?.usage?.total_tokens) || null : 0;
    const out = (j?.choices?.[0]?.message?.content ?? "").replace(/^```\w*|```$/g, "").trim();
    if (!r.ok || !out || wordsOf(out) !== wordsOf(text) || out.length > text.length * 1.6) return plain;
    await runtime().put(cache, out, "text/plain; charset=utf-8");
    return out;
  } catch { return plain; }
  finally { if (used === 0) await release(budget); else if (used !== null) await settle(budget, used); }
}

async function makeEleven(text: string, file: string, key: string, role: Role, env: Record<string, string>, persona = "", mode: Mode = "story", context = "", count = true): Promise<Out> {
  // a person's words are performed, not read: a director adds delivery cues first (the words themselves never change)
  const spoken = role.startsWith("person:") ? await direct(text, role.slice(7), env, persona, mode, context) : text;
  // reserved in the live-clip budget before sending (counted on the characters actually sent, cues included)
  let budget: Reservation | null = null;
  if (count) { budget = await reserve(env, "eleven-live", spoken.length); if (!budget) return { status: 429, body: { error: "daily_cap" } }; }
  const { url, init } = buildEleven(spoken, key, role);
  for (let attempt = 0; ; attempt++) {
    let r: Response;
    try { r = await fetch(url, { ...init, signal: AbortSignal.timeout(150_000) }); } catch { return { status: 504, body: { error: "timeout" } }; }
    if (!r.ok && r.status !== 429 && budget) { await release(budget); budget = null; }
    if (r.ok) {
      const bytes = Buffer.from(await r.arrayBuffer());
      if (bytes.length < 200) return { status: 502, body: { error: "empty_audio" } };
      await runtime().put(`voice/${file}`, bytes, "audio/mpeg");
      return { status: 200, body: { url: `/api/voice/${file}`, voice: narratorFor(role).name } };
    }
    const detail = (await r.text().catch(() => "")).slice(0, 300);
    if (r.status === 429 && !/quota/i.test(detail) && attempt < 3) { await new Promise((ok) => setTimeout(ok, 1000 * 2 ** attempt)); continue; }
    if (r.status === 402 || /quota|credit/i.test(detail)) return { status: 502, body: { error: "quota" } };
    if (r.status === 401 || r.status === 403) return { status: 502, body: { error: "auth" } };
    console.error("[voice] elevenlabs", r.status, detail.replace(/sk_[A-Za-z0-9]+/g, "sk_…"));
    return { status: 502, body: { error: "failed" } };
  }
}

async function makeFish(text: string, file: string, key: string, voice: string, model: string, env: Record<string, string> = {}): Promise<Out> {
  const budget = await reserve(env, "fish-live", text.length);
  if (!budget) return { status: 429, body: { error: "daily_cap" } };
  const { url, init } = buildTts(text, key, voice, model);
  for (let attempt = 0; ; attempt++) {
    let r: Response;
    try { r = await fetch(url, { ...init, signal: AbortSignal.timeout(120_000) }); } catch { return { status: 504, body: { error: "timeout" } }; }
    if (r.ok) {
      const bytes = Buffer.from(await r.arrayBuffer());
      if (bytes.length < 200) return { status: 502, body: { error: "empty_audio" } };
      await runtime().put(`voice/${file}`, bytes, "audio/mpeg");
      return { status: 200, body: { url: `/api/voice/${file}`, voice: "Fish" } };
    }
    if (r.status === 429 && attempt < 3) { await new Promise((ok) => setTimeout(ok, 1000 * 2 ** attempt)); continue; }
    await release(budget);
    if (r.status === 401 || r.status === 403) return { status: 502, body: { error: "auth" } };
    if (r.status === 402) return { status: 502, body: { error: "credit" } };
    return { status: 502, body: { error: "failed" } };
  }
}

/** Recently played clips kept in memory (up to ~120 MB), so replaying them costs no storage download (Supabase's free
 *  plan allows 5 GB of downloads a month). Browsers also keep each clip for a year: a clip never changes. */
const MEM_MAX = 120 * 1024 * 1024;
const mem = new Map<string, Buffer>();
let memSize = 0;
async function clip(name: string): Promise<Buffer | null> {
  const hit = mem.get(name);
  if (hit) { mem.delete(name); mem.set(name, hit); return hit; } // most recently used goes last
  const data = await runtime().get(`voice/${name}`);
  if (!data) return null;
  known.add(name);
  mem.set(name, data); memSize += data.length;
  for (const [k, v] of mem) { if (memSize <= MEM_MAX) break; mem.delete(k); memSize -= v.length; }
  return data;
}

async function serve(req: IncomingMessage, res: ServerResponse) {
  const name = (req.url ?? "").replace(/^\//, "").split("?")[0];
  const data = HASH.test(name) ? await clip(name) : null;
  if (!data) { res.statusCode = 404; return res.end(); }
  // seeking: the part asked for (206), or 416 for an impossible range
  sendBuffer(req, res, data, "audio/mpeg", "public, max-age=31536000, immutable");
}

type Mw = (req: IncomingMessage, res: ServerResponse, next: () => void) => void;
export function mountVoice(mount: (path: string, fn: Mw) => void, env: Record<string, string>) {
  mount("/api/voice", (req, res, next) => {
    const sub = (req.url ?? "/").split("?")[0];
    if (req.method === "POST" && (sub === "/" || sub === "")) { speak(req, res, env).catch(() => json(res, 500, { error: "server" })); return; }
    if ((req.method === "GET" || req.method === "HEAD") && sub.length > 1) { serve(req, res).catch(() => { res.statusCode = 500; res.end(); }); return; }
    next();
  });
}
