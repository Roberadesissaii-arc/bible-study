// Site-wide spending limits for the paid providers (audit F05, F06). Every paid call reserves its worst case first
// (durably and atomically: Postgres `budget_reserve` when hosted, a serialised file counter on this computer) and is
// corrected once the real amount is known. A budget the owner has not set is ZERO when hosted, so the feature is off
// rather than unlimited. On this computer (the owner's dev server) modest defaults apply.
//
//   DEEPSEEK_DAILY_TOKENS / DEEPSEEK_MONTHLY_TOKENS   Study Guide, note assist and the voice director together
//   DEEPSEEK_MAX_OUTPUT_TOKENS                        per model turn (default 6000)
//   DEEPSEEK_MAX_CONCURRENT                           model calls at once, whole server (default 6); per person: 2
//   ELEVENLABS_LIVE_MONTHLY_CHARS                     live voice clips (default 0 = off; Bible Cinema has its own ledger)
//   ELEVENLABS_LIVE_API_KEY                           a separate key for live clips (falls back to ELEVENLABS_API_KEY)
//   FISH_LIVE_DAILY_CHARS                             live Fish clips (default 250,000 on the free model, else 0)
//   XAI_DAILY_IMAGES                                  painted pictures for everyone together (default 0 hosted, 25 here)
import { runtime } from "./runtime";
import { log } from "./log";
import { alert } from "./alerts";

export type Provider = "deepseek" | "eleven-live" | "fish-live" | "xai";
type Env = Record<string, string | undefined>;
const num = (v: string | undefined) => (v !== undefined && v.trim() !== "" && Number.isFinite(Number(v)) ? Math.max(0, Math.floor(Number(v))) : undefined);
const FREE_FISH = "s2.1-pro-free";

/** The limits in force: { day, month } per provider (undefined = no limit of that length). */
export function budgetLimits(env: Env, hosted = runtime().requireUser): Record<Provider, { day?: number; month?: number }> {
  const fishFree = (env.FISH_TTS_MODEL?.trim() || FREE_FISH) === FREE_FISH;
  return {
    deepseek: {
      day: num(env.DEEPSEEK_DAILY_TOKENS) ?? (hosted ? 0 : 2_000_000),
      month: num(env.DEEPSEEK_MONTHLY_TOKENS) ?? (hosted ? 0 : 20_000_000),
    },
    "eleven-live": { month: num(env.ELEVENLABS_LIVE_MONTHLY_CHARS) ?? 0 },
    "fish-live": { day: num(env.FISH_LIVE_DAILY_CHARS) ?? (fishFree ? 250_000 : 0) },
    xai: { day: num(env.XAI_DAILY_IMAGES) ?? (hosted ? 0 : 25) },
  };
}

/** true when the provider has any room configured at all (a zero budget means the feature is switched off) */
export function budgetEnabled(env: Env, p: Provider): boolean {
  const l = budgetLimits(env)[p];
  return (l.day ?? 1) > 0 && (l.month ?? 1) > 0;
}

const keys = (p: Provider, at = new Date()) => ({ day: `${p}:day:${at.toISOString().slice(0, 10)}`, month: `${p}:month:${at.toISOString().slice(0, 7)}` });

export interface Reservation { provider: Provider; amount: number; keys: { day?: string; month?: string } }

/** Reserves `amount` against the day and month budgets; null when either would be passed (nothing is kept then). */
export async function reserve(env: Env, p: Provider, amount: number): Promise<Reservation | null> {
  const lim = budgetLimits(env)[p], k = keys(p), rt = runtime();
  const got: Reservation = { provider: p, amount, keys: {} };
  try {
    for (const span of ["day", "month"] as const) {
      const limit = lim[span];
      if (limit === undefined) continue;
      const total = await rt.reserve(k[span], amount, limit);
      if (total === null) { await release(got); log("warn", "budget_exhausted", { provider: p, span, limit }); void alert("budget_exhausted", { provider: p, span, limit }); return null; }
      got.keys[span] = k[span];
      if (total >= limit * 0.8 && total - amount < limit * 0.8) log("warn", "budget_80_percent", { provider: p, span, used: total, limit });
    }
    return got;
  } catch (e) {
    // the budget can't be read: fail closed
    await release(got).catch(() => {});
    log("error", "budget_unavailable", { provider: p, error: String((e as Error)?.message ?? e).slice(0, 200) });
    void alert("budget_unavailable", { provider: p });
    return null;
  }
}

/** Corrects a reservation to what was really used (e.g. the tokens the model reported). */
export async function settle(r: Reservation, actual: number) {
  const delta = Math.round(actual - r.amount);
  if (!delta) return;
  for (const key of Object.values(r.keys)) if (key) await runtime().adjust(key, delta).catch(() => {});
}
/** Gives a whole reservation back (the call never happened). */
export async function release(r: Reservation) { await settle(r, 0); }

/** At most `global` model calls at once on this server, and `perUser` per person. */
export function concurrency(global: number, perUser: number) {
  let running = 0; const byUser = new Map<string, number>();
  return {
    enter(uid: string): boolean {
      if (running >= global || (byUser.get(uid) ?? 0) >= perUser) return false;
      running++; byUser.set(uid, (byUser.get(uid) ?? 0) + 1); return true;
    },
    leave(uid: string) {
      running = Math.max(0, running - 1);
      const n = (byUser.get(uid) ?? 1) - 1; if (n > 0) byUser.set(uid, n); else byUser.delete(uid);
    },
    running: () => running,
  };
}

/** rough token count of text (about 4 characters a token, rounded up; deliberately generous) */
export const tokensOf = (chars: number) => Math.ceil(chars / 3.5);
