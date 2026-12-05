// When a scheduled teaching opens (src/content/teaching-schedule.ts), the production server sends one notification,
// "New teaching: <title>", to every device that turned on New teachings (Profile → Notifications). It checks every
// minute; a teaching counts as just opened for 24 hours, so a server that was down at 6:00 AM still announces it when it
// comes back, but never one that opened days ago. Each is announced once: a marker in storage
// (push/announced/<id>.json) is written before sending, so a restart never sends it twice.
// Only the production server (server/prod.ts) runs this: the dev server talks to the production database too, and must
// never notify people. Without the push keys it does nothing.
import { TEACHING_SCHEDULE } from "../src/content/teaching-schedule";
import { runtime } from "./runtime";
import { log } from "./log";
import { pushMissing, sendToTopic } from "./push-send";
import { alert } from "./alerts";

const FRESH = 24 * 3600_000;

/** the teachings to announce at `now`: opened, at most 24 hours ago */
export const justOpened = (now: number) =>
  Object.entries(TEACHING_SCHEDULE).filter(([, s]) => { const at = Date.parse(s.opens); return at <= now && now - at < FRESH; });

export async function announceOpened(env: Record<string, string | undefined>, now = Date.now()) {
  for (const [id, s] of justOpened(now)) {
    const marker = `push/announced/${id}.json`;
    if (await runtime().has(marker)) continue;
    await runtime().put(marker, JSON.stringify({ id, at: new Date(now).toISOString() }), "application/json");
    try {
      const r = await sendToTopic(env, { topic: "teachings", title: `New teaching: ${s.title}`, body: s.line, url: "/plans?view=teachings", tag: `teaching-${id}` });
      log("info", "teaching_announced", { id, ...r });
    } catch (e) {
      log("error", "teaching_announce_failed", { id, message: (e as Error).message });
      void alert("teaching_announce_failed", { id });
    }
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
