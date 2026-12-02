// Burst limits (how many requests a person may make per minute), counted in Upstash Redis so every server instance
// shares the same count. Server only: UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN must never reach the browser.
// Without them (or when Redis can't be reached) it falls back to counting in this process's memory, which is fine for
// a single server and never blocks people because of an outage.
import { Redis } from "@upstash/redis";

type Counter = (key: string, windowSeconds: number) => Promise<number>;

const memory = new Map<string, { n: number; until: number }>();
let lastSweep = 0;
/** forget windows that have ended (keys carry the minute, so without this the map would only ever grow: audit F24) */
export function sweepMemory(now = Date.now()) { for (const [k, v] of memory) if (v.until < now) memory.delete(k); lastSweep = now; return memory.size; }
export const inMemory: Counter = async (key, windowSeconds) => {
  const now = Date.now();
  if (now - lastSweep > 60_000 || memory.size > 50_000) sweepMemory(now);
  const e = memory.get(key);
  if (!e || e.until < now) { memory.set(key, { n: 1, until: now + windowSeconds * 1000 }); return 1; }
  e.n++; return e.n;
};

/** The Upstash client, or null when the keys aren't set. */
export function redisFrom(env: Record<string, string | undefined>): Redis | null {
  const url = env.UPSTASH_REDIS_REST_URL?.trim(), token = env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;
  // short timeout and no retries: a slow Redis must not hold up the Study Guide; we fall back to counting locally
  return new Redis({ url, token, retry: false, signal: () => AbortSignal.timeout(3000) });
}

export function makeCounter(env: Record<string, string | undefined>): Counter {
  const redis = redisFrom(env);
  if (!redis) return inMemory;
  return async (key, windowSeconds) => {
    try {
      // one round trip: add one, and start the window's clock if it is new
      const [n] = await redis.pipeline().incr(key).expire(key, windowSeconds, "NX").exec<[number, number]>();
      return Number.isFinite(n) ? n : inMemory(key, windowSeconds);
    } catch { return inMemory(key, windowSeconds); }
  };
}

let counter: Counter = inMemory;
export const setCounter = (c: Counter) => { counter = c; };
/** Counts one request for `key` in a window of `windowSeconds`; returns how many there have been in the window. */
export const hit = (key: string, windowSeconds = 60) => counter(key, windowSeconds);
