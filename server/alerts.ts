// Alerts for the owner (audit F23): fatal errors, a spent or unreadable provider budget, and failed or missed teaching
// announcements. Each alert is
//   1. one structured log line, {"event":"alert","kind":…}, which Render's log search can filter;
//   2. a web push to every device of an admin account (profiles.role = 'admin') that turned notifications on, using the
//      same keys as the teaching notifications, so nothing new has to be set up;
//   3. a POST to ALERT_WEBHOOK_URL when it is set ({ text, content }: Slack and Discord webhooks accept it as is).
// The same kind is delivered at most once every 30 minutes per server process, so an error storm is one message.
// Only the production server turns delivery on (server/prod.ts calls enableAlerts); elsewhere alert() only logs.
// Never put secrets, tokens, addresses or user content in an alert's fields.
import { log } from "./log";
import { pushMissing, sendToAdmins } from "./push-send";

export type AlertKind = "fatal" | "budget_exhausted" | "budget_unavailable" | "teaching_announce_failed" | "teaching_announce_missed";
type Env = Record<string, string | undefined>;
type Fields = Record<string, string | number | boolean | undefined>;

const QUIET_MS = 30 * 60_000;
const TIMEOUT_MS = 2500;
let env: Env | null = null;
const last = new Map<string, number>();

export interface AlertDeps { fetch: typeof fetch; pushAdmins: (env: Env, title: string, body: string) => Promise<{ sent: number }> }
const defaults: AlertDeps = { fetch: (...a) => fetch(...a), pushAdmins: (e, title, body) => sendToAdmins(e, { title, body, url: "/check", tag: "ops-alert" }) };

/** Turns delivery on (production server only). */
export function enableAlerts(e: Env) { env = e; }
/** For tests: turns delivery off and forgets the quiet periods. */
export function resetAlerts() { env = null; last.clear(); }

/** The one-line message an alert sends: kind and short, plain fields only. */
export function alertText(kind: AlertKind, fields: Fields) {
  const parts = Object.entries(fields).filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => `${k}=${String(v).replace(/\s+/g, " ").slice(0, 80)}`);
  return `Bible Ever alert: ${kind}${parts.length ? " (" + parts.join(", ") + ")" : ""}`;
}

const within = <T>(p: Promise<T>) => Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error("timeout")), TIMEOUT_MS).unref?.())]);

/** Raises an alert. Resolves once delivery has been tried (at most about 2.5 s); never throws. */
export async function alert(kind: AlertKind, fields: Fields = {}, deps: AlertDeps = defaults, now = Date.now()): Promise<{ delivered: boolean; pushed?: number; webhook?: boolean }> {
  // the log line's own keys can't be overwritten by a field
  log("error", "alert", { ...Object.fromEntries(Object.entries(fields).filter(([k]) => !["t", "level", "event", "kind"].includes(k))), kind });
  if (!env) return { delivered: false };
  if (now - (last.get(kind) ?? -Infinity) < QUIET_MS) return { delivered: false };
  last.set(kind, now);
  const text = alertText(kind, fields);
  const out: { delivered: boolean; pushed?: number; webhook?: boolean } = { delivered: true };
  const jobs: Promise<unknown>[] = [];
  if (!pushMissing(env).length) jobs.push(within(deps.pushAdmins(env, `Bible Ever: ${kind.replace(/_/g, " ")}`, text)).then((r) => { out.pushed = r.sent; }));
  const hook = env.ALERT_WEBHOOK_URL;
  if (hook && /^https:\/\//.test(hook))
    jobs.push(within(deps.fetch(hook, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text, content: text }) })).then((r) => { out.webhook = r.ok; }));
  const settled = await Promise.allSettled(jobs);
  for (const s of settled) if (s.status === "rejected") log("warn", "alert_delivery_failed", { kind, error: String((s.reason as Error)?.message ?? s.reason).slice(0, 120) });
  return out;
}
