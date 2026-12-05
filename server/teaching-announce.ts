// When a scheduled teaching opens (src/content/teaching-schedule.ts), the production server sends one notification,
// "New teaching: <title>", to every device that turned on New teachings (Profile → Notifications). It checks every
// minute. Only the production server (server/prod.ts) runs this: the dev server must never notify people. Without the
// push keys it does nothing.
//
// Each teaching has a marker in storage, push/announced/<id>.json, that records how far it got (audit F04):
//   sending → written just before sending (a second server sees it and waits)
//   sent    → written after the push service accepted it; never sent again
//   failed  → the send failed; tried again with growing pauses (1, 2, 4 … 30 min) and an alert to the owner
//   missed  → not sent within 3 days of opening (the server was down that long); never sent, the owner is alerted once
// A "sending" marker older than 10 minutes is a send that never finished (a crash), so it is tried again. Every
// notification carries the tag teaching-<id>, so a repeat replaces the first on a device instead of adding a second.
// Markers written before this change ({ id, at } without a state) count as sent.
import { TEACHING_SCHEDULE } from "../src/content/teaching-schedule";
import { runtime } from "./runtime";
import { log } from "./log";
import { pushMissing, sendToTopic } from "./push-send";
import { alert } from "./alerts";

/** how late an announcement may still go out (a server down at 6:00 AM still announces it when it comes back) */
export const WINDOW = 72 * 3600_000;
const STALE_SENDING = 10 * 60_000;
const DAY = 24 * 3600_000;
export const retryAfter = (attempts: number) => Math.min(30, 2 ** Math.max(0, attempts - 1)) * 60_000;

export type Marker = { state: "sending" | "sent" | "failed" | "missed"; at: string; attempts?: number; next?: string; error?: string; devices?: number; sent?: number };
type Send = typeof sendToTopic;

/** the teachings to announce at `now`: opened, at most 3 days ago */
export const justOpened = (now: number) =>
  Object.entries(TEACHING_SCHEDULE).filter(([, s]) => { const at = Date.parse(s.opens); return at <= now && now - at < WINDOW; });
/** opened more than 3 days ago (but within a week after that), to notice one that was never announced */
const pastWindow = (now: number) =>
  Object.entries(TEACHING_SCHEDULE).filter(([, s]) => { const at = Date.parse(s.opens); return now - at >= WINDOW && now - at < WINDOW + 7 * DAY; });

const path = (id: string) => `push/announced/${id}.json`;
async function readMarker(id: string): Promise<Marker | null> {
  const raw = await runtime().get(path(id));
  if (!raw) return null;
  try {
    const m = JSON.parse(raw.toString()) as Partial<Marker>;
    return m.state ? (m as Marker) : { state: "sent", at: String(m.at ?? "") }; // a marker from before states existed
  } catch { return { state: "sent", at: "" }; } // unreadable: never risk sending twice
}
const writeMarker = (id: string, m: Marker) => runtime().put(path(id), JSON.stringify({ id, ...m }), "application/json");

// what this process already sent: if storage answers "no marker" by mistake, the same server still never repeats it
const sentHere = new Set<string>();
/** for tests */
export const _forgetSentForTests = () => sentHere.clear();

export async function announceOpened(env: Record<string, string | undefined>, now = Date.now(), send: Send = sendToTopic) {
  for (const [id, s] of justOpened(now)) {
    if (sentHere.has(id)) continue;
    const m = await readMarker(id);
    if (m?.state === "sent" || m?.state === "missed") { sentHere.add(id); continue; }
    if (m?.state === "sending" && now - Date.parse(m.at) < STALE_SENDING) continue;
    if (m?.state === "failed" && m.next && Date.parse(m.next) > now) continue;
    const attempts = (m?.attempts ?? 0) + 1;
    await writeMarker(id, { state: "sending", at: new Date(now).toISOString(), attempts });
    try {
      const r = await send(env, { topic: "teachings", title: `New teaching: ${s.title}`, body: s.line, url: "/plans?view=teachings", tag: `teaching-${id}` });
      // every device refused (and none was simply gone): the push service or the keys are failing, so try again
      if (r.devices > 0 && r.sent === 0 && r.failed > 0) throw new Error(`no device accepted it (${r.failed} failed)`);
      sentHere.add(id);
      await writeMarker(id, { state: "sent", at: new Date(now).toISOString(), attempts, devices: r.devices, sent: r.sent });
      log("info", "teaching_announced", { id, attempts, ...r });
    } catch (e) {
      const message = (e as Error).message.slice(0, 200);
      const next = new Date(now + retryAfter(attempts)).toISOString();
      await writeMarker(id, { state: "failed", at: new Date(now).toISOString(), attempts, next, error: message }).catch(() => {});
      log("error", "teaching_announce_failed", { id, attempts, next, message });
      void alert("teaching_announce_failed", { id, attempts });
    }
  }
  for (const [id] of pastWindow(now)) {
    if (sentHere.has(id)) continue;
    const m = await readMarker(id);
    if (m?.state === "sent" || m?.state === "missed") { sentHere.add(id); continue; }
    await writeMarker(id, { state: "missed", at: new Date(now).toISOString(), attempts: m?.attempts ?? 0, error: m?.error });
    sentHere.add(id);
    log("error", "teaching_announce_missed", { id, attempts: m?.attempts ?? 0 });
    void alert("teaching_announce_missed", { id });
  }
}

export function startTeachingAnnouncer(env: Record<string, string | undefined>) {
  const missing = pushMissing(env);
  if (missing.length) { log("warn", "config", { message: `new-teaching notifications off (missing ${missing.join(", ")})` }); return; }
  let busy = false;
  const tick = () => {
    if (busy) return;
    busy = true;
    announceOpened(env).catch((e) => { log("error", "teaching_announce_failed", { message: (e as Error).message }); void alert("teaching_announce_failed", {}); }).finally(() => { busy = false; });
  };
  setTimeout(tick, 15_000).unref();
  setInterval(tick, 60_000).unref();
}
