// Where the server keeps what it makes (audio, pictures, directed scripts) and its daily counters.
//   local (vite dev / preview): files in .data/ on this computer
//   hosted (server/prod.ts with Supabase configured): the `media` bucket for files, Postgres for counters and usage
// The routes only talk to this interface, so the same code runs in both places.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import type { IncomingMessage } from "node:http";
import { dirname, join } from "node:path";
import { hit } from "./redis";
import { readBody } from "./http";

export interface Runtime {
  /** read a stored file (null when missing) */
  get(path: string): Promise<Buffer | null>;
  /** a short-lived address the file can be streamed from with Range requests (hosted storage only) */
  signedUrl?(path: string, seconds: number): Promise<string | null>;
  /** store a file */
  put(path: string, data: Buffer | string, contentType: string): Promise<void>;
  /** remove files (account deletion) */
  remove?(paths: string[]): Promise<void>;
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
  /** check and add in one step: the new total, or null when it would pass `limit` (then nothing is added) */
  consume(uid: string, day: string, field: UsageField, amount: number, limit: number): Promise<number | null>;
  /** a user's usage for a day */
  usage(uid: string, day: string): Promise<Partial<Record<UsageField, number>>>;
  /** site-wide provider budgets: reserve within a limit (null: over), and correct once the real amount is known */
  reserve(key: string, amount: number, limit: number): Promise<number | null>;
  adjust(key: string, delta: number): Promise<void>;
}
export type UsageField = "guide" | "voiceChars" | "pictures";
/** One plan's limits: per day (counted in the database) and per minute (counted in Redis). */
export interface Limits { plan: string; daily: Record<UsageField, number>; perMinute: Record<UsageField, number> }
/** on this computer (the owner's dev server) there are no accounts: generous limits */
const OWNER: Limits = { plan: "owner", daily: { guide: 5000, voiceChars: 500_000, pictures: 200 }, perMinute: { guide: 100, voiceChars: 60, pictures: 20 } };

const ROOT = join(process.cwd(), ".data");
// local check-and-add steps run one at a time, so two requests can't both pass a limit
let chain: Promise<unknown> = Promise.resolve();
const serial = <T>(fn: () => T): Promise<T> => { const p = chain.then(fn); chain = p.catch(() => undefined); return p; };
const readJson = <T>(f: string): T | null => { try { return JSON.parse(readFileSync(f, "utf8")) as T; } catch { return null; } };
const writeJson = (f: string, v: unknown) => { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, JSON.stringify(v)); };
const recordFile = (key: string) => join(ROOT, "records", `${key.replace(/[^A-Za-z0-9._-]/g, "_")}.json`);

const local: Runtime = {
  async get(path) { const f = join(ROOT, path); return existsSync(f) ? readFileSync(f) : null; },
  async put(path, data) { const f = join(ROOT, path); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, data); },
  async has(path) { return existsSync(join(ROOT, path)); },
  async remove(paths) { for (const p of paths) rmSync(join(ROOT, p), { force: true }); },
  async list(dir) { const d = join(ROOT, dir); return existsSync(d) ? readdirSync(d) : []; },
  async record<T>(key: string) { return readJson<T>(recordFile(key)); },
  async saveRecord(key, value) { writeJson(recordFile(key), value); },
  async who() { return null; }, // on this computer everyone is the owner
  requireUser: false,
  async limits() { return OWNER; },
  async addUsage(uid, day, field, amount) {
    return serial(() => {
      const f = recordFile(`usage-${uid}-${day}`), cur = readJson<Record<UsageField, number>>(f) ?? { guide: 0, voiceChars: 0, pictures: 0 };
      cur[field] = (cur[field] ?? 0) + amount;
      writeJson(f, cur);
      return cur;
    });
  },
  async consume(uid, day, field, amount, limit) {
    return serial(() => {
      const f = recordFile(`usage-${uid}-${day}`), cur = readJson<Record<UsageField, number>>(f) ?? { guide: 0, voiceChars: 0, pictures: 0 };
      if ((cur[field] ?? 0) + amount > limit) return null;
      cur[field] = (cur[field] ?? 0) + amount;
      writeJson(f, cur);
      return cur[field];
    });
  },
  async usage(uid, day) { return readJson<Record<UsageField, number>>(recordFile(`usage-${uid}-${day}`)) ?? {}; },
  async reserve(key, amount, limit) {
    return serial(() => {
      const f = recordFile(`budget-${key}`), used = readJson<{ used: number }>(f)?.used ?? 0;
      if (used + amount > limit) return null;
      writeJson(f, { used: used + amount });
      return used + amount;
    });
  },
  async adjust(key, delta) {
    await serial(() => { const f = recordFile(`budget-${key}`), used = readJson<{ used: number }>(f)?.used ?? 0; writeJson(f, { used: Math.max(0, used + delta) }); });
  },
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

type Req = { headers: Record<string, string | string[] | undefined>; socket?: { remoteAddress?: string } };
const loopback = (a: string | undefined) => a === "127.0.0.1" || a === "::1" || a === "::ffff:127.0.0.1";

/** Checks who is asking and whether they may use this now; records the use. Returns the user id ("owner" on this
 *  computer), or an error to send back:
 *    403 forbidden         another website
 *    403 local_only        the dev server's paid routes answer only this computer (not the Wi-Fi), unless
 *                          DEV_ALLOW_LAN_PAID=1 is set
 *    403 dev_owner_off     the dev server gives the owner's paid-route privileges only with DEV_OWNER=1 (F23)
 *    401 sign_in_required  no account at all
 *    403 account_required  a guest: the AI guide, voices and pictures need a (free) account
 *    429 too_fast          over the plan's per-minute burst (Redis)
 *    429 daily_limit       over the plan's daily amount (database, checked and added in one step)            */
export async function admit(req: Req, field: UsageField, amount: number, env: Record<string, string | undefined> = process.env): Promise<{ uid: string } | { status: number; error: string; limit?: number }> {
  if (!sameOrigin(req)) return { status: 403, error: "forbidden" };
  const rt = runtime();
  if (!rt.requireUser && req.socket && !loopback(req.socket.remoteAddress) && env.DEV_ALLOW_LAN_PAID !== "1") return { status: 403, error: "local_only" };
  const w = await rt.who(req.headers.authorization as string | undefined);
  if (!w && rt.requireUser) return { status: 401, error: "sign_in_required" };
  // without accounts (the dev server, or the production server run without Supabase) "no account" means the owner,
  // with the owner's limits and paid providers: only when asked for with DEV_OWNER=1
  if (!w && !rt.requireUser && env.DEV_OWNER !== "1") return { status: 403, error: "dev_owner_off" };
  if (w?.guest) return { status: 403, error: "account_required" };
  const uid = w?.uid ?? "owner";
  const lim = await rt.limits(uid);
  if (!lim.daily[field]) return { status: 403, error: "account_required" };
  // bursts: one count per request (not per character), shared by every server through Redis
  const n = await hit(`burst:${field}:${uid}:${Math.floor(Date.now() / 60_000)}`, 70);
  if (n > lim.perMinute[field]) return { status: 429, error: "too_fast" };
  const total = await rt.consume(uid, today(), field, amount, lim.daily[field]);
  if (total === null) return { status: 429, error: "daily_limit", limit: lim.daily[field] };
  return { uid };
}

/** Kept for older callers: the request body as text; rejects with BodyTooLarge (status 413) past `max` bytes. */
export const readText = (req: IncomingMessage, max: number) => readBody(req, max);
