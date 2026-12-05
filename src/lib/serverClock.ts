// The server's time and the teachings' opening times (GET /api/schedule), so a scheduled teaching locks and opens by
// the server's clock, not the device's (audit F05: with a device clock set ahead, a locked teaching showed as open and
// New, and its Play did nothing). Until the server has answered, the device clock and this build's schedule stand in;
// play waits for the answer (whenScheduleKnown) before it decides.
import { useEffect, useState, useSyncExternalStore } from "react";
import { TEACHING_OPENS } from "@/content/teaching-schedule";

type State = { offset: number | null; opens: Readonly<Record<string, string>> };
let state: State = { offset: null, opens: TEACHING_OPENS };
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
let inflight: Promise<boolean> | null = null;

/** Read the server's answer: its time (from the JSON, else the Date header) and any opening times it lists. */
export function readSchedule(body: unknown, dateHeader: string | null, sentAt: number, gotAt: number, base: Readonly<Record<string, string>> = TEACHING_OPENS): State | null {
  const j = body as { now?: unknown; opens?: unknown } | null;
  let now = typeof j?.now === "number" && Number.isFinite(j.now) ? j.now : NaN;
  // the Date header has whole seconds only, so it is half a second early on average
  if (Number.isNaN(now) && dateHeader) now = Date.parse(dateHeader) + 500;
  if (Number.isNaN(now)) return null;
  const opens: Record<string, string> = { ...base };
  if (j?.opens && typeof j.opens === "object") {
    for (const [id, at] of Object.entries(j.opens as Record<string, unknown>)) if (/^[a-z0-9-]{1,80}$/.test(id) && typeof at === "string" && !Number.isNaN(Date.parse(at))) opens[id] = at;
  }
  // the server read its clock about halfway through the round trip
  return { offset: Math.round(now - (sentAt + gotAt) / 2), opens };
}

/** Ask the server (at most one request at a time). Resolves true when the server's time is known. */
export function syncSchedule(): Promise<boolean> {
  inflight ??= (async () => {
    try {
      const sentAt = Date.now();
      const r = await fetch("/api/schedule", { cache: "no-store", signal: AbortSignal.timeout(8000) });
      const gotAt = Date.now();
      const next = readSchedule(r.ok ? await r.json().catch(() => null) : null, r.headers.get("date"), sentAt, gotAt);
      if (next) { state = next; emit(); }
    } catch { /* offline: keep what we have */ } finally { inflight = null; }
    return state.offset !== null;
  })();
  return inflight;
}

/** Wait (up to `ms`) for the server's time; true when it is known. */
export async function whenScheduleKnown(ms = 4000) {
  if (state.offset !== null) return true;
  return Promise.race([syncSchedule(), new Promise<boolean>((ok) => setTimeout(() => ok(false), ms))]);
}

export const serverNow = () => Date.now() + (state.offset ?? 0);
/** open when it has no opening time or that time has passed, by the server's clock */
export const isOpenNow = (id: string, now = serverNow()) => { const at = state.opens[id]; return !at || Date.parse(at) <= now; };
export const opensAt = (id: string) => state.opens[id];

/** The server's time, moving on every `everyMs`; asks the server on first use, every 10 minutes, and when the page
 *  comes back into view or online. `known` is false until the server has answered. */
export function useServerNow(everyMs = 30_000) {
  const s = useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => state, () => state);
  const [, tick] = useState(0);
  useEffect(() => {
    if (s.offset === null) void syncSchedule();
    const again = () => { if (document.visibilityState === "visible") void syncSchedule(); };
    const t = window.setInterval(() => tick((n) => n + 1), everyMs);
    const r = window.setInterval(again, 10 * 60_000);
    document.addEventListener("visibilitychange", again);
    window.addEventListener("online", again);
    return () => { window.clearInterval(t); window.clearInterval(r); document.removeEventListener("visibilitychange", again); window.removeEventListener("online", again); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [everyMs]);
  return { now: Date.now() + (s.offset ?? 0), known: s.offset !== null };
}

/** for tests */
export function _resetScheduleForTests() { state = { offset: null, opens: TEACHING_OPENS }; inflight = null; }
