// Cloud sync with Supabase: every store the app keeps on the device is mirrored to the person's rows in Postgres.
//   tables, one row per item:   notes, highlights, bookmarks, studies, my_plans   (id, data, updated_at)
//   user_state, one row each:   prefs, reading, plans, practice, studio, boards   (name, data, at)
// The device stays the first copy (instant, works offline); changes are batched to the database a moment later, and
// changes made on another device arrive live (Supabase Realtime). On sign-in the two sides are merged item by item,
// and the newer copy wins. Row-level security makes sure a person only ever reaches their own rows.
import { useSyncExternalStore } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { getAccount, subscribeAccount } from "./account";
import { libraryStore, plansStore, practiceStore, prefsStore, readingStore, type Store } from "./store";
import { studioStore } from "./studio";
import { myPlansStore } from "./myPlans";
import { boardsStore, mergeBoards } from "./board";

type Item = { id: string } & Record<string, unknown>;
interface Coll { table: string; store: Store<unknown>; items: (s: never) => Item[]; stamp: (i: Item) => number; apply: (s: never, items: Item[]) => unknown }
// `merge`: on sign-in the two copies are combined instead of the newer one replacing the other (saved boards: a board
// made on this device before signing in must not be lost). `optional`: sent in its own request, and if the database
// doesn't accept the name yet (23514, a check constraint: its migration isn't applied), syncing it simply stops
interface Single { name: "prefs" | "reading" | "plans" | "practice" | "boards"; store: Store<unknown>; merge?: (local: unknown, remote: unknown) => unknown; optional?: boolean }

const C = <S,>(table: string, store: Store<S>, items: (s: S) => Item[], stamp: (i: Item) => number, apply: (s: S, items: Item[]) => S): Coll =>
  ({ table, store: store as Store<unknown>, items: items as (s: never) => Item[], stamp, apply: apply as (s: never, items: Item[]) => unknown });
const num = (v: unknown) => (typeof v === "number" ? v : 0);

const COLLS: Coll[] = [
  C("notes", libraryStore, (s) => s.notes as unknown as Item[], (i) => num(i.updatedAt) || num(i.createdAt), (s, items) => ({ ...s, notes: items as never })),
  C("highlights", libraryStore, (s) => s.highlights as unknown as Item[], (i) => num(i.createdAt), (s, items) => ({ ...s, highlights: items as never })),
  C("bookmarks", libraryStore, (s) => s.bookmarks as unknown as Item[], (i) => num(i.createdAt), (s, items) => ({ ...s, bookmarks: items as never })),
  // shared studies (Study together) are saved by share.ts in their own table, so they are left out here and kept as they are
  C("studies", studioStore, (s) => s.studies.filter((x) => !x.shared) as unknown as Item[], (i) => num(i.updatedAt), (s, items) => {
    const shared = s.studies.filter((x) => x.shared), ids = new Set(shared.map((x) => x.id));
    return { ...s, studies: [...(items as never[]).filter((x: Item) => !ids.has(x.id)), ...shared] };
  }),
  C("my_plans", myPlansStore, (s) => s.plans as unknown as Item[], (i) => num(i.updatedAt) || num(i.createdAt), (s, items) => ({ ...s, plans: items as never })),
];
const SINGLES: Single[] = [
  { name: "prefs", store: prefsStore as Store<unknown> },
  { name: "reading", store: readingStore as Store<unknown> },
  { name: "plans", store: plansStore as Store<unknown> },
  { name: "practice", store: practiceStore as Store<unknown> },
  // needs supabase/migrations/20261202000000_boards_sync.sql (applied 27 Nov 2026); without it boards stay on the device
  { name: "boards", store: boardsStore as Store<unknown>, merge: mergeBoards as (l: unknown, r: unknown) => unknown, optional: true },
];

/* ── status, for the account menu ── */
export interface SyncState { status: "off" | "connecting" | "syncing" | "synced" | "offline" | "error"; at: number | null }
let sync: SyncState = { status: "off", at: null };
const subs = new Set<() => void>();
const setSync = (p: Partial<SyncState>) => { sync = { ...sync, ...p }; subs.forEach((f) => f()); };
export const useSync = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => sync, () => sync);

const key = (v: unknown) => JSON.stringify(v ?? null);
const clean = <T,>(v: T): T => JSON.parse(JSON.stringify(v ?? null));
const localAtKey = (uid: string, name: string) => `bible-study.sync.${uid}.${name}`;
const localAt = (uid: string, name: string) => Number(localStorage.getItem(localAtKey(uid, name)) ?? 0);
const markLocal = (uid: string, name: string, at = Date.now()) => { try { localStorage.setItem(localAtKey(uid, name), String(at)); } catch { /* ignore */ } };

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
  onAccount();
  window.addEventListener("offline", () => setSync({ status: "offline" }));
  window.addEventListener("online", () => setSync({ status: "synced" }));
}

async function connect(uid: string): Promise<() => void> {
  const db = supabase!;
  setSync({ status: "connecting" });
  const unsubs: (() => void)[] = [];
  let channel: RealtimeChannel | null = null;
  // what the database holds (as we last saw it), so only real changes are sent
  const remoteColl = new Map<string, Map<string, string>>();
  const remoteSingle = new Map<string, string>();
  const upserts = new Map<string, Map<string, Record<string, unknown>>>(), deletes = new Map<string, Set<string>>();
  const refused = new Set<string>(); // optional documents the database doesn't accept yet
  let timer = 0;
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
      }
      for (const [table, ids] of gone) { if (!(await stillMine())) return; const { error } = await db.from(table).delete().eq("user_id", uid).in("id", [...ids]); if (error) throw error; }
      setSync(tooLarge ? { status: "error" } : { status: navigator.onLine ? "synced" : "offline", at: Date.now() });
    } catch {
      // keep the device copy; the next change (or reload) tries again
      setSync({ status: navigator.onLine ? "error" : "offline" });
    }
  };
  const schedule = () => { if (!timer) timer = window.setTimeout(flush, 700); };
  const upsert = (table: string, k: string, row: Record<string, unknown>) => { const m = upserts.get(table) ?? new Map(); m.set(k, row); upserts.set(table, m); deletes.get(table)?.delete(k); schedule(); };
  const remove = (table: string, id: string) => { const s = deletes.get(table) ?? new Set(); s.add(id); deletes.set(table, s); upserts.get(table)?.delete(id); schedule(); };

  try {
    // 1. the profile: last seen, guest or not, name (the row itself is made by the database when the account is)
    const acc = getAccount();
    // is_guest is kept by the database itself (F20): only these two columns are sent
    await db.from("profiles").update({ last_seen: new Date().toISOString(), display_name: acc.name }).eq("id", uid);

    // 2. tables: merge (the newer copy of each item wins)
    for (const c of COLLS) {
      const { data, error } = await db.from(c.table).select("id, data, updated_at").eq("user_id", uid);
      if (error) throw error;
      const seen = new Map<string, string>(), merged = new Map<string, Item>();
      for (const r of data ?? []) { const it = { ...(r.data as Item), id: r.id as string }; seen.set(it.id, key(it)); merged.set(it.id, it); }
      for (const it of c.items(c.store.get() as never)) { const r = merged.get(it.id); if (!r || c.stamp(it) >= c.stamp(r)) merged.set(it.id, it); }
      remoteColl.set(c.table, seen);
      c.store.set((s) => c.apply(s as never, [...merged.values()]));
    }
    // 3. small documents: the newer side wins
    const { data: states, error: se } = await db.from("user_state").select("name, data, at").eq("user_id", uid);
    if (se) throw se;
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
      for (const [id, it] of now) { const k = key(it); if (seen.get(id) !== k) { seen.set(id, k); upsert(c.table, id, { user_id: uid, id, data: clean(it), updated_at: c.stamp(it) }); } }
      for (const id of [...seen.keys()]) if (!now.has(id)) { seen.delete(id); remove(c.table, id); }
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
        if (seen.get(it.id) === k) return; // our own change coming back
        seen.set(it.id, k);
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
      if (!s || Number(r.at) <= localAt(uid, s.name) || remoteSingle.get(s.name) === key(r.data)) return;
      remoteSingle.set(s.name, key(r.data)); markLocal(uid, s.name, Number(r.at)); s.store.set(() => r.data);
    });
    channel.subscribe();
    setSync({ status: navigator.onLine ? "synced" : "offline", at: Date.now() });
  } catch {
    setSync({ status: navigator.onLine ? "error" : "offline" });
  }
  return () => { unsubs.forEach((u) => u()); if (channel) void db.removeChannel(channel); if (timer) { window.clearTimeout(timer); void flush(); } };
}
