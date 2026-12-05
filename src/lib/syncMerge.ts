// How two copies of a small synced document are combined (audit F08, F09), instead of the newer copy replacing the
// other: a guest's progress survives signing in to an account that already has some, and two devices that each
// finished a different session both keep it. Each merge is a join: the order of the two copies doesn't matter, merging
// a copy with itself changes nothing, and merging again with a result already containing a copy changes nothing. So
// two devices exchanging merged copies settle on the same document instead of sending it back and forth.
// Removals are kept as dated marks (a session marked not done, a plan restarted) so they win over an older copy.
import type { PlanProgress, PlansState, PracticeState, Reading, Recent } from "./store";

const maxOf = (a?: number, b?: number) => (a === undefined ? b : b === undefined ? a : Math.max(a, b));
const keys = <T,>(...rs: (Record<string, T> | undefined)[]) => [...new Set(rs.flatMap((r) => Object.keys(r ?? {})))].sort();

/** one plan's progress from two copies, with the plan's restart time (if any) applied */
function mergeProgress(a: PlanProgress | undefined, b: PlanProgress | undefined, resetAt: number | undefined): PlanProgress | undefined {
  const completed: Record<string, number> = {}, undone: Record<string, number> = {};
  for (const s of keys(a?.completed, b?.completed, a?.undone, b?.undone)) {
    const done = maxOf(a?.completed?.[s], b?.completed?.[s]), not = maxOf(a?.undone?.[s], b?.undone?.[s]);
    // the later of "done" and "not done" wins; anything from before a restart is gone
    if (done !== undefined && (not === undefined || done > not) && (resetAt === undefined || done > resetAt)) completed[s] = done;
    else if (not !== undefined && (resetAt === undefined || not > resetAt)) undone[s] = not;
  }
  const reflections: Record<string, string> = {}, reflectedAt: Record<string, number> = {};
  for (const s of keys(a?.reflections, b?.reflections)) {
    const ta = a?.reflectedAt?.[s] ?? 0, tb = b?.reflectedAt?.[s] ?? 0, xa = a?.reflections?.[s], xb = b?.reflections?.[s];
    // the later text; with no time to tell (written before times were kept), the longer, then the alphabetically later
    const pick = xa === undefined ? "b" : xb === undefined ? "a" : ta !== tb ? (ta > tb ? "a" : "b") : xa.length !== xb.length ? (xa.length > xb.length ? "a" : "b") : xa >= xb ? "a" : "b";
    const at = Math.max(ta, tb);
    if (resetAt !== undefined && at <= resetAt) continue;
    reflections[s] = (pick === "a" ? xa : xb)!;
    if (at) reflectedAt[s] = at;
  }
  const starts = [a?.startedAt, b?.startedAt].filter((x): x is number => typeof x === "number");
  let startedAt = starts.length ? Math.min(...starts) : 0;
  if (resetAt !== undefined && startedAt <= resetAt) {
    // started before the restart: keep the plan only if something happened after it, from the earliest such moment
    const after = [...Object.values(completed), ...Object.values(undone), ...Object.values(reflectedAt), ...starts.filter((x) => x > resetAt)];
    if (!after.length) return undefined;
    startedAt = Math.min(...after);
  }
  if (!a && !b) return undefined;
  const out: PlanProgress = { startedAt, completed, reflections };
  if (Object.keys(undone).length) out.undone = undone;
  if (Object.keys(reflectedAt).length) out.reflectedAt = reflectedAt;
  return out;
}

export function mergePlans(local: PlansState | null | undefined, remote: PlansState | null | undefined): PlansState {
  const l = local ?? { progress: {} }, r = remote ?? { progress: {} };
  const resets: Record<string, number> = {};
  for (const p of keys(l.resets, r.resets)) resets[p] = maxOf(l.resets?.[p], r.resets?.[p])!;
  const progress: Record<string, PlanProgress> = {};
  for (const p of keys(l.progress, r.progress)) {
    const m = mergeProgress(l.progress?.[p], r.progress?.[p], resets[p]);
    if (m) progress[p] = m;
  }
  return Object.keys(resets).length ? { progress, resets } : { progress };
}

export function mergePractice(local: PracticeState | null | undefined, remote: PracticeState | null | undefined): PracticeState {
  const l = local ?? { attempts: {}, reviewed: {} }, r = remote ?? { attempts: {}, reviewed: {} };
  const attempts: PracticeState["attempts"] = {}, reviewed: PracticeState["reviewed"] = {};
  for (const q of keys(l.attempts, r.attempts)) {
    const a = l.attempts?.[q], b = r.attempts?.[q];
    if (!a || !b) { attempts[q] = (a ?? b)!; continue; }
    // the latest answer, with the most tries either side has seen and any reflection written
    const later = a.at !== b.at ? (a.at > b.at ? a : b) : JSON.stringify(a) >= JSON.stringify(b) ? a : b, other = later === a ? b : a;
    attempts[q] = { ...later, tries: Math.max(a.tries ?? 0, b.tries ?? 0), reflection: later.reflection ?? other.reflection };
    if (attempts[q].reflection === undefined) delete attempts[q].reflection;
  }
  for (const k of keys(l.reviewed, r.reviewed)) {
    const a = l.reviewed?.[k], b = r.reviewed?.[k];
    reviewed[k] = !a || !b ? (a ?? b)! : { at: Math.max(a.at, b.at), count: Math.max(a.count, b.count) };
  }
  return { attempts, reviewed };
}

const chapterKey = (x: Recent) => `${x.ref.book}.${x.ref.ch}`;
export function mergeReading(local: Reading | null | undefined, remote: Reading | null | undefined): Reading {
  const l = local ?? { last: null, recents: [] }, r = remote ?? { last: null, recents: [] };
  const byChapter = new Map<string, Recent>();
  for (const x of [...(l.recents ?? []), ...(r.recents ?? [])]) {
    const k = chapterKey(x), had = byChapter.get(k);
    if (!had || x.at > had.at || (x.at === had.at && JSON.stringify(x.ref) > JSON.stringify(had.ref))) byChapter.set(k, x);
  }
  const recents = [...byChapter.values()].sort((a, b) => b.at - a.at || chapterKey(a).localeCompare(chapterKey(b))).slice(0, 12);
  // where you were last: the most recent visit (recordReading puts the same place first in recents)
  const last = recents[0]?.ref ?? ([l.last, r.last].filter(Boolean).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)))[0] ?? null);
  return { last, recents };
}
