// Where the server keeps what it makes (audio, pictures, directed scripts) and its daily counters.
//   local (vite dev / preview): files in .data/ on this computer
//   hosted (server/prod.ts with Supabase configured): the `media` bucket for files, Postgres for counters and usage
// The routes only talk to this interface, so the same code runs in both places.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { hit } from "./redis";

export interface Runtime {
  /** read a stored file (null when missing) */
  get(path: string): Promise<Buffer | null>;
  /** store a file */
  put(path: string, data: Buffer | string, contentType: string): Promise<void>;
  /** does a stored file exist */
  has(path: string): Promise<boolean>;
  /** the names of the files in a folder (optional; used to learn what is already saved in one go) */
  list?(dir: string): Promise<string[]>;
  /** small JSON records (daily counters): read */
  record<T>(key: string): Promise<T | null>;
  /** small JSON records: write */
  saveRecord(key: string, value: unknown): Promise<void>;
  /** who is asking, from the request's access token (null when not signed in or not checked) */
  who(authorization: string | undefined): Promise<{ uid: string; guest: boolean } | null>;
  /** whether every request must come from a signed-in account: true when hosted */
  requireUser: boolean;
  /** a person's plan limits (from the database's plans table) */
  limits(uid: string): Promise<Limits>;
  /** add to a user's usage for a day (and to the day's totals); returns the user's new totals for the day */
  addUsage(uid: string, day: string, field: UsageField, amount: number): Promise<Record<UsageField, number>>;
  /** a user's usage for a day */
  usage(uid: string, day: string): Promise<Partial<Record<UsageField, number>>>;
}
export type UsageField = "guide" | "voiceChars" | "pictures";
/** One plan's limits: per day (counted in the database) and per minute (counted in Redis). */
export interface Limits { plan: string; daily: Record<UsageField, number>; perMinute: Record<UsageField, number> }
/** on this computer (the owner's dev server) there are no accounts: generous limits */
const OWNER: Limits = { plan: "owner", daily: { guide: 5000, voiceChars: 500_000, pictures: 200 }, perMinute: { guide: 100, voiceChars: 60, pictures: 20 } };

const ROOT = join(process.cwd(), ".data");
const local: Runtime = {
  async get(path) { const f = join(ROOT, path); return existsSync(f) ? readFileSync(f) : null; },
  async put(path, data) { const f = join(ROOT, path); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, data); },
  async has(path) { return existsSync(join(ROOT, path)); },
  async list(dir) { const d = join(ROOT, dir); return existsSync(d) ? readdirSync(d) : []; },
  async record<T>(key: string) { const f = join(ROOT, "records", `${key}.json`); try { return JSON.parse(readFileSync(f, "utf8")) as T; } catch { return null; } },
  async saveRecord(key, value) { const f = join(ROOT, "records", `${key}.json`); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, JSON.stringify(value)); },
  async who() { return null; }, // on this computer everyone is the owner
  requireUser: false,
  async limits() { return OWNER; },
  async addUsage(uid, day, field, amount) {
    const key = `usage-${uid}-${day}`, cur = (await local.record<Record<UsageField, number>>(key)) ?? { guide: 0, voiceChars: 0, pictures: 0 };
    cur[field] = (cur[field] ?? 0) + amount;
    await local.saveRecord(key, cur);
    return cur;
  },
  async usage(uid, day) { return (await local.record<Record<UsageField, number>>(`usage-${uid}-${day}`)) ?? {}; },
};

export const localRuntime = local;
let current: Runtime = local;
export const runtime = () => current;
export const setRuntime = (r: Runtime) => { current = r; };
export const today = () => new Date().toISOString().slice(0, 10);


/** Same-origin check that also works behind a proxy or CDN (which forwards the site's host). */
export function sameOrigin(req: { headers: Record<string, string | string[] | undefined> }) {
  const origin = req.headers.origin as string | undefined;
  if (!origin) return false;
  const hosts = [req.headers.host, req.headers["x-forwarded-host"]].flat().filter(Boolean).map((h) => String(h).split(",")[0].trim());
  try { return hosts.includes(new URL(origin).host); } catch { return false; }
}

/** Checks who is asking and whether they may use this now; records the use. Returns the user id ("owner" on this
 *  computer), or an error to send back:
 *    403 forbidden         another website
 *    401 sign_in_required  no account at all
 *    403 account_required  a guest: the AI guide, voices and pictures need a (free) account
 *    429 too_fast          over the plan's per-minute burst (Redis)
 *    429 daily_limit       over the plan's daily amount (database)                                          */
export async function admit(req: { headers: Record<string, string | string[] | undefined> }, field: UsageField, amount: number): Promise<{ uid: string } | { status: number; error: string; limit?: number }> {
  if (!sameOrigin(req)) return { status: 403, error: "forbidden" };
  const rt = runtime();
  const w = await rt.who(req.headers.authorization as string | undefined);
  if (!w && rt.requireUser) return { status: 401, error: "sign_in_required" };
  if (w?.guest) return { status: 403, error: "account_required" };
  const uid = w?.uid ?? "owner";
  const lim = await rt.limits(uid);
  if (!lim.daily[field]) return { status: 403, error: "account_required" };
  // bursts: one count per request (not per character), shared by every server through Redis
  const n = await hit(`burst:${field}:${uid}:${Math.floor(Date.now() / 60_000)}`, 70);
  if (n > lim.perMinute[field]) return { status: 429, error: "too_fast" };
  const used = (await rt.usage(uid, today()))[field] ?? 0;
  if (used + amount > lim.daily[field]) return { status: 429, error: "daily_limit", limit: lim.daily[field] };
  await rt.addUsage(uid, today(), field, amount);
  return { uid };
}

/** The request body as text, up to `max` characters (some hosts hand it over already read, as rawBody). */
export function readText(req: import("node:http").IncomingMessage, max: number): Promise<string> {
  const raw = (req as unknown as { rawBody?: Buffer }).rawBody;
  if (raw) return Promise.resolve(raw.length > max ? "" : raw.toString("utf8"));
  return new Promise((ok, bad) => {
    let s = ""; req.setEncoding("utf8");
    req.on("data", (c) => { s += c; if (s.length > max) req.destroy(); });
    req.on("end", () => ok(s)); req.on("error", bad);
  });
}
