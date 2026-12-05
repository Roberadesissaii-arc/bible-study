// Cloud sync with Supabase: every store the app keeps on the device is mirrored to the person's rows in Postgres.
//   tables, one row per item:   notes, highlights, bookmarks, studies, my_plans   (id, data, updated_at)
//   user_state, one row each:   prefs, reading, plans, practice, studio, boards   (name, data, at)
// The device stays the first copy (instant, works offline); changes are batched to the database a moment later, and
// changes made on another device arrive live (Supabase Realtime). On sign-in the two sides are merged item by item,
// and the newer copy wins. Row-level security makes sure a person only ever reaches their own rows.
// Post-launch audit F08–F10 (5 Dec 2026):
//   - reading history, plan progress and practice are combined field by field (syncMerge.ts), on sign-in and when
//     another device saves, instead of the newer document replacing the other: a guest's progress survives signing in
//     to an existing account, and two devices each keep what they did. Settings (prefs) still follow the newer copy.
//   - a write that fails is kept and tried again (2 s, doubling to a minute, and at once when the device comes online)
//   - a deletion is remembered on the device until the database has it, and leaves a record (sync_tombstones), so a
//     stale copy on another device, or a delete that never reached the database, can't bring the item back
import { useSyncExternalStore } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { getAccount, subscribeAccount } from "./account";
import { libraryStore, onBeforeReset, plansStore, practiceStore, prefsStore, readingStore, type Store } from "./store";
import { studioStore } from "./studio";
import { myPlansStore } from "./myPlans";
import { boardsStore, mergeBoards } from "./board";
import { mergePlans, mergePractice, mergeReading } from "./syncMerge";

type Item = { id: string } & Record<string, unknown>;
// `moved`: the item left this table without being deleted (a study now shared through Study together): its row goes,
// but no deletion is recorded, so the study is never dropped if sharing stops and it comes back unchanged
interface Coll { table: string; store: Store<unknown>; items: (s: never) => Item[]; stamp: (i: Item) => number; apply: (s: never, items: Item[]) => unknown; moved?: (s: never, id: string) => boolean }
// `merge`: on sign-in the two copies are combined instead of the newer one replacing the other (saved boards: a board
// made on this device before signing in must not be lost). `optional`: sent in its own request, and if the database
// doesn't accept the name yet (23514, a check constraint: its migration isn't applied), syncing it simply stops.
// `live`: what a save from another device does: "merge" combines it with this device's copy (F09), "replace" (the
// default) takes it when it is newer than this device's last change
interface Single { name: "prefs" | "reading" | "plans" | "practice" | "boards"; store: Store<unknown>; merge?: (local: unknown, remote: unknown) => unknown; optional?: boolean; live?: "merge" | "replace" }
const M = <T,>(f: (l: T, r: T) => T) => f as (l: unknown, r: unknown) => unknown;

const C = <S,>(table: string, store: Store<S>, items: (s: S) => Item[], stamp: (i: Item) => number, apply: (s: S, items: Item[]) => S, moved?: (s: S, id: string) => boolean): Coll =>
  ({ table, store: store as Store<unknown>, items: items as (s: never) => Item[], stamp, apply: apply as (s: never, items: Item[]) => unknown, moved: moved as Coll["moved"] });
const num = (v: unknown) => (typeof v === "number" ? v : 0);

const COLLS: Coll[] = [
  C("notes", libraryStore, (s) => s.notes as unknown as Item[], (i) => num(i.updatedAt) || num(i.createdAt), (s, items) => ({ ...s, notes: items as never })),
  C("highlights", libraryStore, (s) => s.highlights as unknown as Item[], (i) => num(i.createdAt), (s, items) => ({ ...s, highlights: items as never })),
  C("bookmarks", libraryStore, (s) => s.bookmarks as unknown as Item[], (i) => num(i.createdAt), (s, items) => ({ ...s, bookmarks: items as never })),
  // shared studies (Study together) are saved by share.ts in their own table, so they are left out here and kept as they are
  C("studies", studioStore, (s) => s.studies.filter((x) => !x.shared) as unknown as Item[], (i) => num(i.updatedAt), (s, items) => {
    const shared = s.studies.filter((x) => x.shared), ids = new Set(shared.map((x) => x.id));
    return { ...s, studies: [...(items as never[]).filter((x: Item) => !ids.has(x.id)), ...shared] };
  }, (s, id) => s.studies.some((x) => x.id === id && x.shared)),
  C("my_plans", myPlansStore, (s) => s.plans as unknown as Item[], (i) => num(i.updatedAt) || num(i.createdAt), (s, items) => ({ ...s, plans: items as never })),
];
const SINGLES: Single[] = [
  { name: "prefs", store: prefsStore as Store<unknown> },
  { name: "reading", store: readingStore as Store<unknown>, merge: M(mergeReading), live: "merge" },
  { name: "plans", store: plansStore as Store<unknown>, merge: M(mergePlans), live: "merge" },
  { name: "practice", store: practiceStore as Store<unknown>, merge: M(mergePractice), live: "merge" },
  // needs supabase/migrations/20261202000000_boards_sync.sql (applied 27 Nov 2026); without it boards stay on the device
  { name: "boards", store: boardsStore as Store<unknown>, merge: mergeBoards as (l: unknown, r: unknown) => unknown, optional: true },
];

/* ── status, for the account menu ── */
export interface SyncState { status: "off" | "connecting" | "syncing" | "synced" | "offline" | "error"; at: number | null }
let sync: SyncState = { status: "off", at: null };
const subs = new Set<() => void>();
const setSync = (p: Partial<SyncState>) => { sync = { ...sync, ...p }; subs.forEach((f) => f()); };
export const useSync = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => sync, () => sync);

/** the same text for the same value whatever the order of its keys (the database's jsonb reorders them), so a merged
 *  copy that matches what another device sent isn't sent back (two devices would otherwise trade it for ever) */
export const key = (v: unknown) => JSON.stringify(v ?? null, (_k, x) =>
  x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, (x as Record<string, unknown>)[k]])) : x);
const clean = <T,>(v: T): T => JSON.parse(JSON.stringify(v ?? null));
const localAtKey = (uid: string, name: string) => `bible-study.sync.${uid}.${name}`;
const localAt = (uid: string, name: string) => Number(localStorage.getItem(localAtKey(uid, name)) ?? 0);
const markLocal = (uid: string, name: string, at = Date.now()) => { try { localStorage.setItem(localAtKey(uid, name), String(at)); } catch { /* ignore */ } };

/* ── deletions not yet in the database (F10): kept on the device per account until the database has them, so a
   delete that failed or was cut off is still done on the next connect, and the account's old copy doesn't return ── */
type Pending = Record<string, Record<string, number>>; // table → id → the stamp of the deleted version
const pendingKey = (uid: string) => `bible-study.sync.${uid}.deletes`;
export function readPending(uid: string): Pending {
  try { const v = JSON.parse(localStorage.getItem(pendingKey(uid)) ?? "{}"); return v && typeof v === "object" ? v : {}; } catch { return {}; }
}
function writePending(uid: string, p: Pending) {
  try {
    for (const t of Object.keys(p)) if (!Object.keys(p[t]).length) delete p[t];
    if (Object.keys(p).length) localStorage.setItem(pendingKey(uid), JSON.stringify(p)); else localStorage.removeItem(pendingKey(uid));
  } catch { /* ignore */ }
}

/** is this copy of an item one that was deleted? (its stamp is at or below the deleted version's; a later edit wins) */
export const wasDeleted = (stamp: number, deletedStamp: number | undefined) => deletedStamp !== undefined && stamp <= deletedStamp;
const missingTable = (e: { code?: string } | null) => !!e && (e.code === "PGRST205" || e.code === "42P01");
const RETRY_FIRST = 2000, RETRY_MAX = 60_000;

let resetGen = 0; // goes up when the device is cleared; a connect still loading then gives up instead of filling it again
/** Start syncing for the signed-in (or guest) user; restarts when the account changes. Called once at app start. */
export function startSync() {
  if (!supabase) return;
  let current: string | null = null, stop: (() => void) | null = null;
  const onAccount = () => {
    const uid = getAccount().uid;
    if (uid === current) return;
    current = uid;
    stop?.(); stop = null;
    if (uid) void connect(uid).then((s) => { if (current === uid) stop = s; else s(); });
    else setSync({ status: "connecting" });
  };
  subscribeAccount(onAccount);
  // signing out clears the device's stores: stop listening first (sending what was already queued, while still signed
  // in), so the cleared stores aren't sent as deletions; the next account starts its own sync
  onBeforeReset(() => { resetGen++; const s = stop; stop = null; s?.(); });
  onAccount();
  window.addEventListener("offline", () => setSync({ status: "offline" }));
  window.addEventListener("online", () => setSync({ status: "synced" }));
}

async function connect(uid: string): Promise<() => void> {
  const db = supabase!;
  setSync({ status: "connecting" });
  const gen = resetGen;
  const stillHere = () => { if (gen !== resetGen || getAccount().uid !== uid) throw new Error("sync: the device was cleared or the account changed"); };
  const unsubs: (() => void)[] = [];
  let channel: RealtimeChannel | null = null;
  // what the database holds (as we last saw it), so only real changes are sent; with each item's stamp, so a deletion
  // can record which version it deleted
  const remoteColl = new Map<string, Map<string, { k: string; stamp: number }>>();
  const remoteSingle = new Map<string, string>();
  // deletes: id → the stamp of the deleted version, or null for an item that moved elsewhere (no record is kept)
  const upserts = new Map<string, Map<string, Record<string, unknown>>>(), deletes = new Map<string, Map<string, number | null>>();
  const refused = new Set<string>(); // optional documents the database doesn't accept yet
  let tombstones = true; // false when the database has no sync_tombstones table (its migration isn't applied)
  let timer = 0, retryMs = 0, stopped = false;
  // F10: what a failed flush was sending goes back in the queue, unless something newer for the same item is queued
  const requeue = (work: [string, Map<string, Record<string, unknown>>][], gone: [string, Map<string, number | null>][]) => {
    for (const [bucket, rows] of work) {
      const table = bucket.split(":")[0];
      for (const [k, row] of rows) {
        if (upserts.get(bucket)?.has(k) || deletes.get(table)?.has(k)) continue;
        const m = upserts.get(bucket) ?? new Map(); m.set(k, row); upserts.set(bucket, m);
      }
    }
    for (const [table, ids] of gone) {
      for (const [id, stamp] of ids) {
        if (upserts.get(table)?.has(id) || deletes.get(table)?.has(id)) continue;
        const m = deletes.get(table) ?? new Map(); m.set(id, stamp); deletes.set(table, m);
      }
    }
  };
  const flush = async () => {
    timer = 0;
    const work = [...upserts.entries()], gone = [...deletes.entries()];
    upserts.clear(); deletes.clear();
    if (!work.length && !gone.length) return;
    // the account changed (guest → signed in, or signed out) before this flush ran: these rows carry the old account's
    // id and the new sign-in may not write them (403). The device copy is kept and the new account's sync sends it.
    if (getAccount().uid !== uid) return;
    // N2: a sign-in can complete WHILE this flush is awaiting an earlier request; the client then sends the next request
    // with the new account's token but this (old) account's rows, which the database refuses (403). So the session is
    // checked again right before every request, and the flush stops as soon as it belongs to someone else.
    const stillMine = async () => (await db.auth.getSession()).data.session?.user.id === uid && getAccount().uid === uid;
    setSync({ status: "syncing" });
    let tooLarge = 0;
    const done = new Set<string>(); // buckets fully saved, not sent again if a later one fails
    try {
      for (const [bucket, rows] of work) {
        // "user_state:boards" is an optional document: its own request, so a refusal can't hold up the rest
        const [table, optional] = bucket.split(":");
        const list = [...rows.values()];
        for (let i = 0; i < list.length; i += 200) {
          if (!(await stillMine())) return;
          const onConflict = table === "user_state" ? "user_id,name" : "user_id,id";
          const { error } = await db.from(table).upsert(list.slice(i, i + 200), { onConflict });
          if (error && optional && error.code === "23514") { refused.add(optional); break; }
          if (error && error.code === "23514") {
            // F10: a row over the size limit (a check constraint) is refused on its own, so the rest of its batch still
            // saves; the refused row stays on this device and the status shows that not everything was saved
            for (const row of list.slice(i, i + 200)) {
              if (!(await stillMine())) return;
              const one = await db.from(table).upsert(row, { onConflict });
              if (one.error && one.error.code !== "23514") throw one.error;
              if (one.error) tooLarge++;
            }
            continue;
          }
          if (error) throw error;
        }
        done.add(bucket);
      }
      for (const [table, ids] of gone) {
        if (!(await stillMine())) return;
        const list = [...ids];
        // first the record that it was deleted (so no stale copy can return), then the rows
        const rec = list.filter(([, stamp]) => stamp !== null).map(([id, stamp]) => ({ user_id: uid, tbl: table, id, stamp: Math.max(0, Math.floor(stamp!)) }));
        if (tombstones && rec.length) {
          const { error } = await db.from("sync_tombstones").upsert(rec, { onConflict: "user_id,tbl,id" });
          if (missingTable(error)) tombstones = false; else if (error) throw error;
        }
        const { error } = await db.from(table).delete().eq("user_id", uid).in("id", list.map(([id]) => id));
        if (error) throw error;
        done.add(`delete:${table}`);
        // the database has it now: the device no longer needs to remember it (unless it was deleted again since)
        const p = readPending(uid);
        for (const [id, stamp] of list) if (stamp !== null && p[table]?.[id] !== undefined && p[table][id] <= stamp) delete p[table][id];
        writePending(uid, p);
      }
      retryMs = 0;
      setSync(tooLarge ? { status: "error" } : { status: navigator.onLine ? "synced" : "offline", at: Date.now() });
    } catch {
      // F10: keep it and try again: 2 s, then doubling up to a minute, and at once when the device comes back online
      requeue(work.filter(([b]) => !done.has(b)), gone.filter(([t]) => !done.has(`delete:${t}`)));
      retryMs = Math.min(RETRY_MAX, retryMs ? retryMs * 2 : RETRY_FIRST);
      setSync({ status: navigator.onLine ? "error" : "offline" });
      if (!stopped) { if (timer) window.clearTimeout(timer); timer = window.setTimeout(flush, retryMs); }
    }
  };
  const schedule = () => { if (!timer) timer = window.setTimeout(flush, 700); };
  const onOnline = () => { if (upserts.size || deletes.size) { if (timer) window.clearTimeout(timer); timer = window.setTimeout(flush, 0); } };
  window.addEventListener("online", onOnline);
  unsubs.push(() => window.removeEventListener("online", onOnline));
  const upsert = (table: string, k: string, row: Record<string, unknown>) => { const m = upserts.get(table) ?? new Map(); m.set(k, row); upserts.set(table, m); deletes.get(table)?.delete(k); schedule(); };
  const remove = (table: string, id: string, stamp: number | null) => {
    const m = deletes.get(table) ?? new Map(); m.set(id, stamp); deletes.set(table, m); upserts.get(table)?.delete(id);
    if (stamp !== null) { const p = readPending(uid); (p[table] ??= {})[id] = Math.max(stamp, p[table][id] ?? 0); writePending(uid, p); }
    schedule();
  };

  try {
    // 1. the profile: last seen, guest or not, name (the row itself is made by the database when the account is)
    const acc = getAccount();
    // is_guest is kept by the database itself (F20): only these two columns are sent
    await db.from("profiles").update({ last_seen: new Date().toISOString(), display_name: acc.name }).eq("id", uid);

    // 2. tables: merge (the newer copy of each item wins), leaving out what was deleted: recorded in the database
    //    (another device deleted it) or still waiting on this device (its delete never reached the database)
    const tomb = new Map<string, Map<string, number>>();
    {
      const { data, error } = await db.from("sync_tombstones").select("tbl, id, stamp").eq("user_id", uid);
      if (missingTable(error)) tombstones = false;
      else if (error) throw error;
      for (const r of data ?? []) { const m = tomb.get(r.tbl) ?? new Map(); m.set(r.id, Number(r.stamp)); tomb.set(r.tbl, m); }
    }
    const pending = readPending(uid);
    for (const c of COLLS) {
      const { data, error } = await db.from(c.table).select("id, data, updated_at").eq("user_id", uid);
      if (error) throw error;
      const seen = new Map<string, { k: string; stamp: number }>(), merged = new Map<string, Item>();
      const gone = (id: string) => { const a = tomb.get(c.table)?.get(id), b = pending[c.table]?.[id]; return a === undefined ? b : b === undefined ? a : Math.max(a, b); };
      for (const r of data ?? []) {
        const it = { ...(r.data as Item), id: r.id as string };
        seen.set(it.id, { k: key(it), stamp: c.stamp(it) });
        // a deleted copy still in the database stays in `seen` but not in the merge, so step 4 deletes it again
        if (!wasDeleted(c.stamp(it), gone(it.id))) merged.set(it.id, it);
      }
      for (const it of c.items(c.store.get() as never)) {
        if (wasDeleted(c.stamp(it), gone(it.id))) continue;
        const r = merged.get(it.id);
        if (!r || c.stamp(it) >= c.stamp(r)) merged.set(it.id, it);
      }
      // an edit made after the deletion came back: this device no longer needs to delete it
      for (const id of Object.keys(pending[c.table] ?? {})) if (merged.has(id)) delete pending[c.table][id];
      remoteColl.set(c.table, seen);
      stillHere();
      c.store.set((s) => c.apply(s as never, [...merged.values()]));
    }
    writePending(uid, pending);
    // 3. small documents: the newer side wins
    const { data: states, error: se } = await db.from("user_state").select("name, data, at").eq("user_id", uid);
    if (se) throw se;
    stillHere();
    // (reading, plans and practice are combined field by field, F08: a guest's progress survives signing in)
    for (const s of SINGLES) {
      const r = states?.find((x) => x.name === s.name);
      if (!r) continue;
      remoteSingle.set(s.name, key(r.data));
      if (s.merge) { s.store.set((cur) => s.merge!(cur, r.data)); markLocal(uid, s.name, Math.max(Number(r.at), localAt(uid, s.name))); }
      else if (Number(r.at) > localAt(uid, s.name)) { markLocal(uid, s.name, Number(r.at)); s.store.set(() => r.data); }
    }

    // 4. this device → the database (only what differs from what the database holds)
    const pushColl = (c: Coll) => {
      const seen = remoteColl.get(c.table)!;
      const now = new Map(c.items(c.store.get() as never).map((it) => [it.id, it]));
      for (const [id, it] of now) { const k = key(it); if (seen.get(id)?.k !== k) { seen.set(id, { k, stamp: c.stamp(it) }); upsert(c.table, id, { user_id: uid, id, data: clean(it), updated_at: c.stamp(it) }); } }
      for (const [id, was] of [...seen.entries()]) if (!now.has(id)) { seen.delete(id); remove(c.table, id, c.moved?.(c.store.get() as never, id) ? null : was.stamp); }
    };
    const pushSingle = (s: Single) => {
      if (refused.has(s.name)) return;
      const k = key(s.store.get());
      if (remoteSingle.get(s.name) === k) return;
      remoteSingle.set(s.name, k);
      const at = Date.now(); markLocal(uid, s.name, at);
      upsert(s.optional ? `user_state:${s.name}` : "user_state", s.name, { user_id: uid, name: s.name, data: clean(s.store.get()), at });
    };
    const byStore = new Map<Store<unknown>, Coll[]>();
    for (const c of COLLS) byStore.set(c.store, [...(byStore.get(c.store) ?? []), c]);
    for (const [store, colls] of byStore) { colls.forEach(pushColl); unsubs.push(store.subscribe(() => colls.forEach(pushColl))); }
    for (const s of SINGLES) { pushSingle(s); unsubs.push(s.store.subscribe(() => pushSingle(s))); }
    // deletions this device made that the database may still not have (a write that failed, or an app closed before
    // it was sent): send them again; with a record, so another device's stale copy can't return either
    for (const [table, ids] of Object.entries(readPending(uid))) {
      const seen = remoteColl.get(table);
      for (const [id, stamp] of Object.entries(ids)) {
        if (seen?.has(id)) continue; // still in the database: pushColl above has queued it
        const recorded = tomb.get(table)?.get(id);
        if (!tombstones || (recorded !== undefined && recorded >= stamp)) { const p = readPending(uid); delete p[table]?.[id]; writePending(uid, p); continue; }
        const m = deletes.get(table) ?? new Map(); m.set(id, stamp); deletes.set(table, m); schedule();
      }
    }
    // which study is open
    let lastActive = studioStore.get().activeId;
    unsubs.push(studioStore.subscribe(() => {
      const a = studioStore.get().activeId;
      if (a !== lastActive) { lastActive = a; upsert("user_state", "studio", { user_id: uid, name: "studio", data: { activeId: a ?? null }, at: Date.now() }); }
    }));

    // 5. other devices → this device, live
    channel = db.channel(`sync-${uid}`);
    for (const c of COLLS) {
      channel.on("postgres_changes", { event: "*", schema: "public", table: c.table, filter: `user_id=eq.${uid}` }, (p) => {
        const seen = remoteColl.get(c.table)!;
        if (p.eventType === "DELETE") {
          const id = (p.old as { id?: string }).id;
          if (!id || !seen.has(id)) return;
          seen.delete(id);
          c.store.set((s) => c.apply(s as never, c.items(s as never).filter((x) => x.id !== id)));
          return;
        }
        const row = p.new as { id: string; data: Item };
        const it = { ...row.data, id: row.id }, k = key(it);
        if (seen.get(it.id)?.k === k) return; // our own change coming back
        // a device that hasn't caught up saving a copy this device deleted: not taken (step 2 deletes it on the next connect)
        if (wasDeleted(c.stamp(it), readPending(uid)[c.table]?.[it.id])) return;
        seen.set(it.id, { k, stamp: c.stamp(it) });
        c.store.set((s) => {
          const items = c.items(s as never), i = items.findIndex((x) => x.id === it.id);
          if (i >= 0 && c.stamp(items[i]) > c.stamp(it)) return s;
          return c.apply(s as never, i < 0 ? [...items, it] : items.map((x) => (x.id === it.id ? it : x)));
        });
      });
    }
    channel.on("postgres_changes", { event: "*", schema: "public", table: "user_state", filter: `user_id=eq.${uid}` }, (p) => {
      if (p.eventType === "DELETE") return;
      const r = p.new as { name: string; data: unknown; at: number };
      const s = SINGLES.find((x) => x.name === r.name);
      if (!s || remoteSingle.get(s.name) === key(r.data)) return;
      // F09: combined with this device's copy; if that adds something, the result goes back (pushSingle), and the
      // other device, combining again, gets what it already has and sends nothing
      if (s.live === "merge" && s.merge) { remoteSingle.set(s.name, key(r.data)); s.store.set((cur) => s.merge!(cur, r.data)); return; }
      if (Number(r.at) <= localAt(uid, s.name)) return;
      remoteSingle.set(s.name, key(r.data)); markLocal(uid, s.name, Number(r.at)); s.store.set(() => r.data);
    });
    channel.subscribe();
    setSync({ status: navigator.onLine ? "synced" : "offline", at: Date.now() });
  } catch {
    setSync({ status: navigator.onLine ? "error" : "offline" });
  }
  return () => { stopped = true; unsubs.forEach((u) => u()); if (channel) void db.removeChannel(channel); if (timer) { window.clearTimeout(timer); void flush(); } };
}
