// The sync engine (src/lib/sync.ts) against an in-memory stand-in for the database (post-launch audit F08–F10):
// a guest's progress survives signing in, saves from another device are combined, a failed write is retried, a deleted
// note stays deleted (a stale device's copy, a delete that never reached the database), an edit after a deletion wins,
// and clearing the device on sign-out is never sent as deletions.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Row = Record<string, unknown>;
type Fail = { code?: string; message: string } | null;
const h = vi.hoisted(() => {
  const state = {
    uid: "user-1" as string | null,
    tables: {} as Record<string, Row[]>,
    calls: [] as { op: string; table: string; rows?: Row[]; ids?: string[] }[],
    failNext: {} as Record<string, Fail[]>, // "upsert:notes" → errors to answer, one per call
    missing: new Set<string>(), // tables the database doesn't have
    live: [] as { table: string; cb: (p: { eventType: string; new?: Row; old?: Row }) => void }[],
    accountSubs: new Set<() => void>(),
  };
  const fail = (op: string, table: string): Fail => {
    if (state.missing.has(table)) return { code: "PGRST205", message: "missing" };
    return state.failNext[`${op}:${table}`]?.shift() ?? null;
  };
  const from = (table: string) => {
    let filters: [string, unknown][] = [];
    const rowsOf = () => (state.tables[table] ??= []);
    const match = (r: Row) => filters.every(([c, v]) => (Array.isArray(v) ? v.includes(r[c]) : r[c] === v));
    const q = {
      select() { return { eq: async (c: string, v: unknown) => { const error = fail("select", table); filters = [[c, v]]; return error ? { data: null, error } : { data: rowsOf().filter(match).map((r) => structuredClone(r)), error: null }; } }; },
      update() { return { eq: async () => ({ error: null }) }; },
      async upsert(rows: Row | Row[], opt: { onConflict: string }) {
        const list = (Array.isArray(rows) ? rows : [rows]).map((r) => structuredClone(r));
        state.calls.push({ op: "upsert", table, rows: list });
        const error = fail("upsert", table);
        if (error) return { error };
        const cols = opt.onConflict.split(",");
        for (const r of list) {
          const i = rowsOf().findIndex((x) => cols.every((c) => x[c] === r[c]));
          if (table === "sync_tombstones" && i >= 0) r.stamp = Math.max(Number(rowsOf()[i].stamp), Number(r.stamp));
          if (i >= 0) rowsOf()[i] = r; else rowsOf().push(r);
        }
        return { error: null };
      },
      delete() {
        return { eq: (c: string, v: unknown) => ({ in: async (c2: string, ids: string[]) => {
          state.calls.push({ op: "delete", table, ids });
          const error = fail("delete", table);
          if (error) return { error };
          state.tables[table] = rowsOf().filter((r) => !(r[c] === v && ids.includes(r[c2] as string)));
          return { error: null };
        } }) };
      },
    };
    return q;
  };
  const db = {
    from,
    auth: { getSession: async () => ({ data: { session: state.uid ? { user: { id: state.uid } } : null } }) },
    channel() {
      const ch = { on(_t: string, f: { table: string }, cb: (p: { eventType: string; new?: Row; old?: Row }) => void) { state.live.push({ table: f.table, cb }); return ch; }, subscribe() { return ch; } };
      return ch;
    },
    removeChannel: async () => {},
  };
  return { state, db };
});
vi.mock("@/lib/supabase", () => ({ supabase: h.db, cloudEnabled: true }));
vi.mock("@/lib/account", () => ({
  getAccount: () => ({ status: "signed-in", uid: h.state.uid, name: null, email: null, photo: null }),
  subscribeAccount: (f: () => void) => { h.state.accountSubs.add(f); return () => h.state.accountSubs.delete(f); },
}));

const S = h.state;
const note = (id: string, updatedAt: number, body = "text") => ({ id, title: id, body, ref: { book: "RUT", ch: 1, ed: "web" }, tags: [] as string[], createdAt: 1, updatedAt });
const noteRow = (id: string, updatedAt: number, uid = "user-1") => ({ user_id: uid, id, data: note(id, updatedAt), updated_at: updatedAt });
let mod: { sync: typeof import("@/lib/sync"); store: typeof import("@/lib/store") };

beforeEach(async () => {
  vi.useFakeTimers();
  localStorage.clear();
  Object.assign(S, { uid: "user-1", tables: {}, calls: [], failNext: {}, live: [] });
  S.missing.clear(); S.accountSubs.clear();
  vi.resetModules();
  mod = { sync: await import("@/lib/sync"), store: await import("@/lib/store") };
});
afterEach(() => { vi.useRealTimers(); });
const start = async () => { mod.sync.startSync(); await vi.advanceTimersByTimeAsync(0); };
const settle = (ms = 800) => vi.advanceTimersByTimeAsync(ms);
const notes = () => mod.store.libraryStore.get().notes.map((n) => n.id).sort();
const pending = () => JSON.parse(localStorage.getItem("bible-study.sync.user-1.deletes") ?? "{}");

describe("sync engine (F08–F10)", () => {
  it("F08: a guest's plan progress survives signing in to an account that already has some", async () => {
    mod.store.setSessionComplete("ruth", "s1", true);
    S.tables.user_state = [{ user_id: "user-1", name: "plans", data: { progress: { ruth: { startedAt: 1, completed: { s9: 5 }, reflections: {} } } }, at: Date.now() + 3600_000 }];
    await start();
    expect(Object.keys(mod.store.plansStore.get().progress.ruth.completed).sort()).toEqual(["s1", "s9"]);
    await settle();
    const saved = S.tables.user_state.find((r) => r.name === "plans")!.data as { progress: { ruth: { completed: object } } };
    expect(Object.keys(saved.progress.ruth.completed).sort()).toEqual(["s1", "s9"]);
  });

  it("F09: another device's save is combined, and the combined copy isn't sent back and forth", async () => {
    mod.store.setSessionComplete("ruth", "s1", true);
    await start(); await settle();
    const live = S.live.find((l) => l.table === "user_state")!;
    const mine = mod.store.plansStore.get().progress.ruth.completed.s1;
    // the other device sends its own session; this one combines and sends the union back once
    live.cb({ eventType: "UPDATE", new: { name: "plans", at: 1, data: { progress: { ruth: { startedAt: 1, completed: { s2: 7 }, reflections: {} } } } } });
    expect(Object.keys(mod.store.plansStore.get().progress.ruth.completed).sort()).toEqual(["s1", "s2"]);
    await settle();
    const sends = () => S.calls.filter((c) => c.op === "upsert" && c.table === "user_state" && c.rows!.some((r) => r.name === "plans")).length;
    const before = sends();
    // the other device, having combined too, sends the same union (its keys in another order): nothing goes back
    live.cb({ eventType: "UPDATE", new: { name: "plans", at: 2, data: { progress: { ruth: { reflections: {}, completed: { s2: 7, s1: mine }, startedAt: 1 } } } } });
    await settle();
    expect(sends()).toBe(before);
  });

  it("F10: a write that fails is tried again, without a new change or a reload", async () => {
    await start(); await settle();
    S.failNext["upsert:notes"] = [{ message: "network" }, { code: "503", message: "unavailable" }];
    mod.store.libraryStore.set((s) => ({ ...s, notes: [note("n1", 100)] }));
    await settle(); // first try fails
    expect(S.tables.notes ?? []).toHaveLength(0);
    await settle(2000); // second (2 s later) fails
    expect(S.tables.notes ?? []).toHaveLength(0);
    await settle(4000); // third (4 s later) succeeds
    expect(S.tables.notes.map((r) => r.id)).toEqual(["n1"]);
  });

  it("F10: a retry never overwrites a newer edit made while it waited", async () => {
    await start(); await settle();
    S.failNext["upsert:notes"] = [{ message: "network" }];
    mod.store.libraryStore.set((s) => ({ ...s, notes: [note("n1", 100, "old")] }));
    await settle();
    mod.store.libraryStore.set((s) => ({ ...s, notes: [note("n1", 200, "new")] }));
    await settle(3000);
    expect((S.tables.notes[0].data as { body: string }).body).toBe("new");
  });

  it("F10: a deletion is recorded before the row goes, and the device forgets it once the database has it", async () => {
    S.tables.notes = [noteRow("n1", 100)];
    await start(); await settle();
    mod.store.libraryStore.set((s) => ({ ...s, notes: [] }));
    expect(pending()).toEqual({ notes: { n1: 100 } });
    await settle();
    expect(S.tables.sync_tombstones).toEqual([{ user_id: "user-1", tbl: "notes", id: "n1", stamp: 100 }]);
    expect(S.tables.notes).toEqual([]);
    expect(S.calls.findIndex((c) => c.table === "sync_tombstones")).toBeLessThan(S.calls.findIndex((c) => c.op === "delete"));
    expect(pending()).toEqual({});
  });

  it("F10: a delete that failed (and the app closed) is done on the next start, and the note doesn't come back", async () => {
    S.tables.notes = [noteRow("n1", 100), noteRow("n2", 100)];
    await start(); await settle();
    S.failNext["upsert:sync_tombstones"] = [{ message: "offline" }];
    mod.store.libraryStore.set((s) => ({ ...s, notes: s.notes.filter((n) => n.id !== "n1") }));
    await settle();
    expect(S.tables.notes.map((r) => r.id).sort()).toEqual(["n1", "n2"]); // not deleted yet
    // the app is closed before the retry; it starts again later
    vi.resetModules();
    mod = { sync: await import("@/lib/sync"), store: await import("@/lib/store") };
    S.live = [];
    await start();
    expect(notes()).toEqual(["n2"]);
    await settle();
    expect(S.tables.notes.map((r) => r.id)).toEqual(["n2"]);
    expect(pending()).toEqual({});
  });

  it("F10: a stale device's copy of a note deleted elsewhere is dropped, and deleted again if it was saved back", async () => {
    mod.store.libraryStore.set((s) => ({ ...s, notes: [note("n1", 100), note("n2", 100)] }));
    S.tables.sync_tombstones = [{ user_id: "user-1", tbl: "notes", id: "n1", stamp: 100 }];
    S.tables.notes = [noteRow("n2", 100), noteRow("n3", 100)];
    await start();
    expect(notes()).toEqual(["n2", "n3"]);
    await settle();
    expect(S.tables.notes.map((r) => r.id).sort()).toEqual(["n2", "n3"]); // n1 was not saved back
    // an older version of the app saved a stale copy back: deleted again on the next connect
    S.tables.notes.push(noteRow("n1", 90));
    vi.resetModules();
    mod = { sync: await import("@/lib/sync"), store: await import("@/lib/store") };
    await start(); await settle();
    expect(notes()).toEqual(["n2", "n3"]);
    expect(S.tables.notes.map((r) => r.id).sort()).toEqual(["n2", "n3"]);
  });

  it("F10: an edit made after the deleted version is kept (a deletion never wins over work it hadn't seen)", async () => {
    mod.store.libraryStore.set((s) => ({ ...s, notes: [note("n1", 150, "edited offline")] }));
    S.tables.sync_tombstones = [{ user_id: "user-1", tbl: "notes", id: "n1", stamp: 100 }];
    await start(); await settle();
    expect(notes()).toEqual(["n1"]);
    expect(S.tables.notes.map((r) => r.id)).toEqual(["n1"]);
  });

  it("a live save of a note this device deleted (from a device that hasn't caught up) isn't taken", async () => {
    S.tables.notes = [noteRow("n1", 100)];
    await start(); await settle();
    S.failNext["upsert:sync_tombstones"] = [{ message: "offline" }];
    mod.store.libraryStore.set((s) => ({ ...s, notes: [] }));
    await settle();
    S.live.find((l) => l.table === "notes")!.cb({ eventType: "UPDATE", new: { id: "n1", data: note("n1", 100) } });
    expect(notes()).toEqual([]);
  });

  it("without the sync_tombstones table (migration not applied) it deletes as before", async () => {
    S.missing.add("sync_tombstones");
    S.tables.notes = [noteRow("n1", 100)];
    await start(); await settle();
    expect(notes()).toEqual(["n1"]);
    mod.store.libraryStore.set((s) => ({ ...s, notes: [] }));
    await settle();
    expect(S.tables.notes).toEqual([]);
    expect(pending()).toEqual({});
  });

  it("a study moved to Study together isn't recorded as deleted, so it survives sharing being stopped", async () => {
    const { studioStore } = await import("@/lib/studio");
    const study = { id: "st1", name: "Ruth", createdAt: 1, updatedAt: 100, cards: [], links: [], view: { x: 0, y: 0, k: 1 } };
    S.tables.studies = [{ user_id: "user-1", id: "st1", data: study, updated_at: 100 }];
    await start(); await settle();
    studioStore.set((s) => ({ ...s, studies: s.studies.map((x) => (x.id === "st1" ? { ...x, shared: { role: "owner", ownerId: "user-1" } } : x)) }) as never);
    await settle();
    expect(S.tables.studies).toEqual([]); // the private row goes (the shared copy lives in shared_studies)
    expect(S.tables.sync_tombstones ?? []).toEqual([]);
    expect(pending()).toEqual({});
    studioStore.set((s) => ({ ...s, studies: s.studies.map((x) => (x.id === "st1" ? { ...x, shared: undefined } : x)) }) as never);
    await settle();
    vi.resetModules();
    mod = { sync: await import("@/lib/sync"), store: await import("@/lib/store") };
    await start(); await settle();
    expect(S.tables.studies.map((r) => r.id)).toEqual(["st1"]);
    expect((await import("@/lib/studio")).studioStore.get().studies.map((x) => x.id)).toEqual(["st1"]);
  });

  it("clearing the device on sign-out sends no deletions and wipes no progress", async () => {
    S.tables.notes = [noteRow("n1", 100)];
    mod.store.setSessionComplete("ruth", "s1", true);
    await start(); await settle();
    const before = S.calls.length;
    mod.store.resetAllStores();
    await settle(5000);
    expect(S.calls.slice(before).filter((c) => c.op === "delete" || c.table === "user_state")).toEqual([]);
    expect(S.tables.notes.map((r) => r.id)).toEqual(["n1"]);
    expect(pending()).toEqual({});
    expect(Object.keys((S.tables.user_state.find((r) => r.name === "plans")!.data as { progress: object }).progress)).toEqual(["ruth"]);
  });
});
