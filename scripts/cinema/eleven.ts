// The only way the Cinema engine may call a paid ElevenLabs endpoint. Every call must:
//   1. be allowed: CINEMA_ALLOW_PAID=1 in the environment AND a recorded gate approval covering this job (none exists
//      during Gate 1, so every call is refused);
//   2. reserve its estimate in the account-wide ledger first (stops before any cap is crossed, across jobs);
//   3. be sent once. Only a 429 rate-limit refusal (never charged) is retried, once. A timeout, network failure or
//      server error after sending is marked "uncertain" and NOT retried: it may have been charged.
import { existsSync, readFileSync } from "node:fs";
import { Ledger } from "./ledger";

export interface Approval { gate: 1 | 2 | 3 | 4; episode: string; job: string; scope: string; cap: number; by: string; at: string; paid: boolean }
export const readApprovals = (path = ".data/cinema/approvals.json"): Approval[] => (existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as Approval[]) : []);

export class PaidCallRefused extends Error {}

export function assertPaidAllowed(job: string, env: Record<string, string | undefined> = process.env, approvals = readApprovals()): Approval {
  if (env.CINEMA_ALLOW_PAID !== "1") throw new PaidCallRefused("paid generation is switched off (CINEMA_ALLOW_PAID is not 1)");
  const a = approvals.find((x) => x.job === job && x.paid && x.cap > 0 && (x.gate === 2 || x.gate === 3));
  if (!a) throw new PaidCallRefused(`no Gate 2/3 approval is recorded for job "${job}"`);
  return a;
}

export interface PaidRequest { job: string; episode: string; asset: string; kind: "tts" | "dialogue" | "sfx" | "music" | "stt"; estimate: number; url: string; init: RequestInit }

export async function paidCall(req: PaidRequest, deps: { ledger?: Ledger; fetch?: typeof fetch; env?: Record<string, string | undefined>; approvals?: Approval[]; wait?: (ms: number) => Promise<void> } = {}): Promise<{ bytes: Buffer; cost: number; requestId?: string; entry: string }> {
  assertPaidAllowed(req.job, deps.env, deps.approvals);
  const ledger = deps.ledger ?? new Ledger(), f = deps.fetch ?? fetch;
  const entry = ledger.reserve({ job: req.job, episode: req.episode, asset: req.asset, kind: req.kind, estimate: req.estimate });
  for (let attempt = 0; ; attempt++) {
    let r: Response;
    try { r = await f(req.url, { ...req.init, signal: AbortSignal.timeout(180_000) }); } catch (e) {
      ledger.uncertain(entry.id, `no response (${(e as Error).message}); may have been charged — not retried`);
      throw new Error(`${req.asset}: no response — marked uncertain, not retried`, { cause: e });
    }
    if (r.ok) {
      const bytes = Buffer.from(await r.arrayBuffer());
      const cost = Number(r.headers.get("character-cost")) || req.estimate;
      const requestId = r.headers.get("request-id") ?? undefined;
      ledger.settle(entry.id, cost, requestId);
      return { bytes, cost, requestId, entry: entry.id };
    }
    const detail = (await r.text().catch(() => "")).slice(0, 200);
    if (r.status === 429 && !/quota|credit/i.test(detail) && attempt === 0) { await (deps.wait ?? ((ms) => new Promise((ok) => setTimeout(ok, ms))))(4000); continue; }
    if (r.status >= 400 && r.status < 500) { ledger.release(entry.id, `refused ${r.status}: ${detail}`); throw new Error(`${req.asset}: refused (${r.status})`); }
    ledger.uncertain(entry.id, `server error ${r.status}; may have been charged — not retried`);
    throw new Error(`${req.asset}: server error ${r.status} — marked uncertain, not retried`);
  }
}
