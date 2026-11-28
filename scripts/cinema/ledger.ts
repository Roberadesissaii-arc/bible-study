// The account-wide spending ledger. Every paid request reserves its estimated cost here BEFORE it is sent, so two jobs
// running at once can never spend past a budget between them. A request is then settled with its actual cost,
// released (it provably cost nothing — refused before generation, or never sent), or marked uncertain (it may have
// been charged: a timeout or server error after sending). Uncertain requests count as spent at their estimate and are
// never retried automatically.
// Stored as JSON (default .data/cinema/ledger.json, git-ignored) behind a lock file; mirrored to Supabase later.
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export type EntryStatus = "reserved" | "charged" | "released" | "uncertain";
export interface Entry {
  id: string; at: string; job: string; episode: string; asset: string; kind: string;
  estimate: number; actual?: number; status: EntryStatus; requestId?: string; note?: string;
}
export interface LedgerFile {
  /** credits the account gets per billing period, and how many to always keep untouched */
  periodLimit: number; reserveFloor: number;
  /** the billing period renews on this day of the month */
  renewDay: number;
  /** when a new allowance began mid-period (a top-up or plan change), its exact start (ISO time): spending before it
   *  belongs to the previous allowance; the account itself said 0 used at that moment */
  periodStart?: string;
  /** spent outside this ledger in the current period (e.g. People voices, earlier runs), taken from the account */
  outsideSpend: Record<string, number>;
  /** approved caps per job (set when a gate is approved) */
  budgets: Record<string, number>;
  entries: Entry[];
}

const sleep = (ms: number) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

export class Ledger {
  constructor(private path = ".data/cinema/ledger.json", private now = () => new Date()) {}

  /** the billing period a date falls in, e.g. "2026-11-26" (the renewal date that started it) */
  period(d = this.now(), renewDay = this.read().renewDay, periodStart = this.read().periodStart): string {
    const y = d.getUTCFullYear(), m = d.getUTCMonth();
    const start = d.getUTCDate() >= renewDay ? new Date(Date.UTC(y, m, renewDay)) : new Date(Date.UTC(y, m - 1, renewDay));
    // a new allowance that began after this period's renewal starts a period of its own
    if (periodStart && new Date(periodStart) > start && d >= new Date(periodStart)) return periodStart;
    return start.toISOString().slice(0, 10);
  }

  read(): LedgerFile {
    if (!existsSync(this.path)) return { periodLimit: 40_000, reserveFloor: 2_000, renewDay: 26, outsideSpend: {}, budgets: {}, entries: [] };
    return JSON.parse(readFileSync(this.path, "utf8")) as LedgerFile;
  }

  /** run `fn` with the ledger locked (other processes wait), saving what it returns */
  private locked<T>(fn: (l: LedgerFile) => T): T {
    mkdirSync(dirname(this.path), { recursive: true });
    const lock = `${this.path}.lock`;
    for (let i = 0; ; i++) {
      try { closeSync(openSync(lock, "wx")); break; } catch {
        if (existsSync(lock) && Date.now() - statSync(lock).mtimeMs > 60_000) { try { unlinkSync(lock); } catch { /* another process took it */ } continue; }
        if (i > 200) throw new Error("ledger is locked by another job");
        sleep(25);
      }
    }
    try {
      const l = this.read();
      const out = fn(l);
      const tmp = `${this.path}.tmp`;
      writeFileSync(tmp, JSON.stringify(l, null, 1));
      // on Windows another program (an indexer or antivirus) can hold the file for a moment: wait and try again
      for (let i = 0; ; i++) {
        try { renameSync(tmp, this.path); break; } catch (e) {
          if (i >= 20 || !["EPERM", "EBUSY", "EACCES"].includes((e as NodeJS.ErrnoException).code ?? "")) throw e;
          Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250);
        }
      }
      return out;
    } finally { try { unlinkSync(lock); } catch { /* already gone */ } }
  }

  /** what counts as spent: charged at actual, reserved and uncertain at estimate */
  static committed(e: Entry) { return e.status === "charged" ? (e.actual ?? e.estimate) : e.status === "released" ? 0 : e.estimate; }

  summary(job?: string) {
    const l = this.read(), p = this.period(undefined, l.renewDay, l.periodStart);
    const inPeriod = l.entries.filter((e) => this.period(new Date(e.at), l.renewDay, l.periodStart) === p);
    const sum = (es: Entry[]) => Math.round(es.reduce((n, e) => n + Ledger.committed(e), 0) * 10) / 10;
    return {
      period: p, periodLimit: l.periodLimit, reserveFloor: l.reserveFloor, outside: l.outsideSpend[p] ?? 0,
      committed: sum(inPeriod), uncertain: inPeriod.filter((e) => e.status === "uncertain").length,
      job: job ? { budget: l.budgets[job] ?? 0, committed: sum(l.entries.filter((e) => e.job === job)) } : undefined,
    };
  }

  setBudget(job: string, cap: number) { this.locked((l) => { l.budgets[job] = cap; }); }
  setOutsideSpend(credits: number) { this.locked((l) => { l.outsideSpend[this.period(undefined, l.renewDay, l.periodStart)] = credits; }); }

  /** Reserve before sending. Throws (and reserves nothing) if the job's cap or the account's period allowance — minus
   *  the untouchable floor — would be exceeded, counting every other job's reservations too. */
  reserve(r: { job: string; episode: string; asset: string; kind: string; estimate: number }): Entry {
    if (!(r.estimate > 0)) throw new Error(`estimate for ${r.asset} must be positive`);
    return this.locked((l) => {
      const cap = l.budgets[r.job];
      if (!(cap > 0)) throw new Error(`job "${r.job}" has no approved budget`);
      const jobCommitted = l.entries.filter((e) => e.job === r.job).reduce((n, e) => n + Ledger.committed(e), 0);
      if (jobCommitted + r.estimate > cap) throw new Error(`budget: job "${r.job}" would reach ${Math.ceil(jobCommitted + r.estimate)} of ${cap} credits — stopping`);
      const p = this.period(undefined, l.renewDay, l.periodStart);
      const periodCommitted = l.entries.filter((e) => this.period(new Date(e.at), l.renewDay, l.periodStart) === p).reduce((n, e) => n + Ledger.committed(e), 0) + (l.outsideSpend[p] ?? 0);
      if (periodCommitted + r.estimate > l.periodLimit - l.reserveFloor) throw new Error(`account: this period would reach ${Math.ceil(periodCommitted + r.estimate)} of ${l.periodLimit - l.reserveFloor} usable credits — stopping`);
      const e: Entry = { ...r, id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`, at: this.now().toISOString(), status: "reserved" };
      l.entries.push(e);
      return e;
    });
  }

  /** what this ledger has charged in the current period (to work out spend made outside it, e.g. People voices) */
  chargedThisPeriod() { const l = this.read(), p = this.period(undefined, l.renewDay, l.periodStart); return l.entries.filter((e) => this.period(new Date(e.at), l.renewDay, l.periodStart) === p).reduce((n, e) => n + Ledger.committed(e), 0); }

  private update(id: string, patch: Partial<Entry>, from: EntryStatus[]) {
    return this.locked((l) => {
      const e = l.entries.find((x) => x.id === id);
      if (!e) throw new Error(`no ledger entry ${id}`);
      if (!from.includes(e.status)) throw new Error(`entry ${id} is ${e.status}, cannot change to ${patch.status}`);
      Object.assign(e, patch);
      return e;
    });
  }
  settle(id: string, actual: number, requestId?: string) { return this.update(id, { status: "charged", actual, requestId }, ["reserved", "uncertain"]); }
  /** replace a settled figure with the measured one (balance before/after the request) */
  correct(id: string, actual: number, note?: string) { return this.update(id, { actual, note }, ["charged"]); }
  release(id: string, note: string) { return this.update(id, { status: "released", note }, ["reserved"]); }
  uncertain(id: string, note: string) { return this.update(id, { status: "uncertain", note }, ["reserved"]); }
}
