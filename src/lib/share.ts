// Study together: a study shared between accounts and edited live, on Supabase
// (tables shared_studies, study_members, study_invites — supabase/migrations/20261128000000_study_together.sql).
//
// A shared study lives in the Studio store like any other (marked `shared`), so every Studio feature works on it.
// This module keeps it in step with the shared copy:
//   • saving: a change is saved a moment later "where version = the one I started from". If someone else saved first,
//     their version is fetched, both changes are merged card by card (merge3) and the merge is saved.
//   • receiving: the database announces every save (Realtime); the new version is fetched and merged the same way.
//   • presence: who is in the study right now, their cursor on the canvas, the card they are on and the card they
//     are dragging (Realtime presence and broadcast — never stored).
// Each person keeps their own pan and zoom. Note cards carry a copy of the note's title and text (the note itself
// stays in its author's own Notes); the author's edits update the copy.
import { useSyncExternalStore } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { getAccount, subscribeAccount, type Account } from "./account";
import { libraryStore } from "./store";
import { applyRemoteDoc, docOf, isOwnNoteCard, merge3, openStudy, sameDoc, studioStore, type Card, type Doc, type Study } from "./studio";

/* ── public state ── */
export interface Member { uid: string; name: string; role: "owner" | "editor"; online: boolean; color: string; me: boolean; card: string | null; photo: string | null }
export interface Cursor { uid: string; name: string; color: string; x: number; y: number }
export interface Together {
  members: Member[];
  cursors: Cursor[];
  /** cards someone else is dragging right now, and where */
  drags: Record<string, { x: number; y: number; uid: string }>;
  status: "idle" | "saving" | "saved" | "offline" | "error";
}
const EMPTY: Together = { members: [], cursors: [], drags: {}, status: "idle" };
const live = new Map<string, Together>();
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const setLive = (id: string, patch: Partial<Together>) => { live.set(id, { ...(live.get(id) ?? EMPTY), ...patch }); emit(); };
export function useTogether(studyId: string | null | undefined): Together {
  return useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => (studyId ? live.get(studyId) ?? EMPTY : EMPTY), () => EMPTY);
}

/** pink and charcoal only (the app's two colours), in shades that tell people apart */
const COLORS = ["#FD1843", "#171717", "#C8002A", "#6E6E6E", "#FF6B8A", "#3D3D3D", "#8F0020", "#A3A3A3"];
const colorFor = (uid: string, me: string) => (uid === me ? COLORS[0] : COLORS[1 + ([...uid].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % (COLORS.length - 1))]);
export const displayName = (a: Account) => (a.name || (a.email ? a.email.split("@")[0] : "") || "Someone").slice(0, 80);

/* ── the engine ── */
type Base = { doc: Doc; version: number };
type Row = { id: string; owner_id: string; data: Doc; version: number; live_key?: string };
/** the columns read for a shared study; live_key names its private live channel (rotated when someone leaves, F09) */
let COLS = "id, owner_id, data, version, live_key";
/** a cursor or drag position from another browser: finite numbers in a sane range, or null (anything else is ignored) */
export const livePos = (v: unknown): number | null | undefined => (v === null ? null : typeof v === "number" && Number.isFinite(v) && Math.abs(v) < 1e6 ? v : undefined);
let api: Engine | null = null;
const clean = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const studyOf = (id: string) => studioStore.get().studies.find((s) => s.id === id);
const sharedIds = () => studioStore.get().studies.filter((s) => s.shared && !s.deletedAt).map((s) => s.id);
const toDoc = (d: Doc): Doc => ({ strokes: Array.isArray(d?.strokes) ? d.strokes : undefined, name: typeof d?.name === "string" ? d.name : "Shared study", cards: Array.isArray(d?.cards) ? d.cards : [], links: Array.isArray(d?.links) ? d.links : [] });

class Engine {
  private base = new Map<string, Base>();
  private timers = new Map<string, number>();
  private saving = new Set<string>();
  private again = new Set<string>();
  private unsubs: (() => void)[] = [];
  private channel: RealtimeChannel | null = null;
  private room: { id: string; key: string; ch: RealtimeChannel } | null = null;
  /** each shared study's current live key (from its row); a new key means: leave the old channel, join the new one */
  private keys = new Map<string, string>();
  private keyLookups = new Set<string>();
  private roles = new Map<string, "owner" | "editor">();
  private names = new Map<string, Map<string, { name: string; role: "owner" | "editor" }>>();
  private watching = "";
  private stopped = false;
  constructor(private uid: string, private name: string, private photo: string | null = null) {}

  private get db() { return supabase!; }
  private baseKey() { return `bible-study.share.${this.uid}`; }
  private loadBase() {
    try { const raw = JSON.parse(localStorage.getItem(this.baseKey()) ?? "{}") as Record<string, Base>; for (const [k, v] of Object.entries(raw)) this.base.set(k, v); } catch { /* fresh */ }
  }
  private saveBase() { try { localStorage.setItem(this.baseKey(), JSON.stringify(Object.fromEntries(this.base))); } catch { /* full or blocked: kept in memory */ } }

  async start() {
    this.loadBase();
    await this.loadAll();
    // this device → the shared copy
    this.unsubs.push(studioStore.subscribe(() => { for (const id of sharedIds()) this.maybeSave(id); this.watch(); this.syncRoom(); }));
    // the author's own notes → the copies on their note cards
    this.unsubs.push(libraryStore.subscribe(() => { for (const id of sharedIds()) this.refreshNoteCopies(id); }));
    for (const id of sharedIds()) { this.refreshNoteCopies(id); this.maybeSave(id); }
    this.watch();
    this.syncRoom();
  }
  stop() {
    this.stopped = true;
    this.unsubs.forEach((u) => u());
    this.timers.forEach((t) => window.clearTimeout(t));
    if (this.channel) void this.db.removeChannel(this.channel);
    if (this.room) void this.db.removeChannel(this.room.ch);
    live.clear(); emit();
  }

  /** every shared study I am in: add new ones, merge known ones, drop the ones I'm no longer in */
  async loadAll() {
    const { data: mem, error } = await this.db.from("study_members").select("study_id, role").eq("user_id", this.uid);
    if (error) return;
    this.roles = new Map((mem ?? []).map((m) => [m.study_id as string, m.role as "owner" | "editor"]));
    const ids = [...this.roles.keys()];
    const rows: Row[] = [];
    for (let i = 0; i < ids.length; i += 50) {
      const first = await this.db.from("shared_studies").select(COLS).in("id", ids.slice(i, i + 50));
      let data = first.data;
      // a database without the hardening migration has no live_key: read without it (and use the old channel name)
      if (first.error?.code === "42703" && COLS.includes("live_key")) { COLS = "id, owner_id, data, version"; data = (await this.db.from("shared_studies").select(COLS).in("id", ids.slice(i, i + 50))).data; }
      rows.push(...((data ?? []) as unknown as Row[]));
    }
    for (const r of rows) this.reconcile(r);
    for (const s of studioStore.get().studies.filter((x) => x.shared && !this.roles.has(x.id))) this.dropped(s.id);
    await Promise.all(ids.map((id) => this.loadMembers(id)));
  }

  /** bring the local copy of a shared study in line with the shared row */
  private reconcile(r: Row) {
    if (typeof r.live_key === "string") this.setKey(r.id, r.live_key);
    const role = this.roles.get(r.id) ?? (r.owner_id === this.uid ? "owner" : "editor");
    const remote = toDoc(r.data), b = this.base.get(r.id), local = studyOf(r.id);
    const shared = { role, ownerId: r.owner_id };
    if (!local) {
      const now = Date.now();
      const s: Study = { id: r.id, name: remote.name, strokes: remote.strokes, createdAt: now, updatedAt: now, cards: remote.cards, links: remote.links, view: { x: 60, y: 60, k: 1 }, shared };
      studioStore.set((st) => ({ ...st, studies: [...st.studies, s] }));
      this.base.set(r.id, { doc: remote, version: r.version });
    } else {
      if (!local.shared || local.shared.role !== role) studioStore.set((st) => ({ ...st, studies: st.studies.map((x) => (x.id === r.id ? { ...x, shared } : x)) }));
      if (b && b.version >= r.version) { /* nothing new there */ }
      else {
        const mine = docOf(local);
        const target = b && !sameDoc(mine, b.doc) ? merge3(b.doc, mine, remote) : remote;
        if (!sameDoc(target, mine)) applyRemoteDoc(r.id, target);
        this.base.set(r.id, { doc: remote, version: r.version });
      }
    }
    this.saveBase();
    this.maybeSave(r.id);
  }

  /** a (new) live key for a study: if its channel is open under an old key, move to the new channel */
  private setKey(id: string, key: string) {
    if (this.keys.get(id) === key) return;
    this.keys.set(id, key);
    if (this.room?.id === id && this.room.key !== key) { const ch = this.room.ch; this.room = null; void this.db.removeChannel(ch); this.syncRoom(); }
  }

  /** no longer in this study (removed, left, or the owner stopped sharing) */
  private dropped(id: string) {
    const s = studyOf(id);
    this.base.delete(id); this.saveBase(); live.delete(id); emit();
    if (!s) return;
    if (s.shared?.role === "owner") studioStore.set((st) => ({ ...st, studies: st.studies.map((x) => (x.id === id ? { ...x, shared: undefined } : x)) }));
    else studioStore.set((st) => {
      const studies = st.studies.filter((x) => x.id !== id);
      return { studies, activeId: st.activeId === id ? (studies.filter((x) => !x.deletedAt).at(-1)?.id ?? null) : st.activeId };
    });
  }

  private maybeSave(id: string) {
    const s = studyOf(id), b = this.base.get(id);
    if (!s?.shared || !b || sameDoc(docOf(s), b.doc)) return;
    if (this.timers.has(id)) return;
    setLive(id, { status: "saving" });
    this.timers.set(id, window.setTimeout(() => { this.timers.delete(id); void this.save(id); }, 350));
  }

  private async save(id: string): Promise<void> {
    if (this.stopped) return;
    if (this.saving.has(id)) { this.again.add(id); return; }
    const s = studyOf(id), b = this.base.get(id);
    if (!s?.shared || !b) return;
    const doc = clean(docOf(s));
    if (sameDoc(doc, b.doc)) { setLive(id, { status: "saved" }); return; }
    this.saving.add(id);
    try {
      const { data, error } = await this.db.from("shared_studies").update({ data: doc, updated_at: Date.now() }).eq("id", id).eq("version", b.version).select("version").maybeSingle();
      if (error) { setLive(id, { status: navigator.onLine ? "error" : "offline" }); window.setTimeout(() => this.maybeSave(id), 4000); return; }
      if (data) { this.base.set(id, { doc, version: data.version as number }); this.saveBase(); setLive(id, { status: "saved" }); }
      else await this.fetchOne(id); // someone saved first: merge with theirs, then save again
    } finally {
      this.saving.delete(id);
      if (this.again.delete(id)) void this.save(id);
      else this.maybeSave(id);
    }
  }

  async fetchOne(id: string) {
    let { data, error } = await this.db.from("shared_studies").select(COLS).eq("id", id).maybeSingle();
    if (error?.code === "42703" && COLS.includes("live_key")) { COLS = "id, owner_id, data, version"; ({ data, error } = await this.db.from("shared_studies").select(COLS).eq("id", id).maybeSingle()); }
    if (error) return;
    if (!data) { this.dropped(id); return; }
    this.reconcile(data as unknown as Row);
  }

  private async loadMembers(id: string) {
    const { data, error } = await this.db.from("study_members").select("user_id, role, display_name").eq("study_id", id);
    if (error || this.stopped) return;
    this.names.set(id, new Map((data ?? []).map((m) => [m.user_id as string, { name: (m.display_name as string) || "Someone", role: m.role as "owner" | "editor" }])));
    this.paintMembers(id);
  }

  /** my notes → the copy on each note card of mine (and claim the note cards made before the study was shared) */
  private refreshNoteCopies(id: string) {
    const s = studyOf(id);
    if (!s?.shared) return;
    const notes = new Map(libraryStore.get().notes.map((n) => [n.id, n]));
    let changed = false;
    const cards = s.cards.map((c): Card => {
      if (c.kind !== "note" || !c.noteId) return c;
      // only my own cards: already marked as mine, or made on this device (F33: a card that just names my note id is ignored)
      if (c.noteBy ? c.noteBy !== this.uid : !isOwnNoteCard(c.id)) return c;
      const n = notes.get(c.noteId);
      if (!n) return c;
      if (c.noteTitle === n.title && c.noteBody === n.body && c.noteBy === this.uid && c.noteByName === this.name) return c;
      changed = true;
      return { ...c, noteTitle: n.title, noteBody: n.body, noteBy: this.uid, noteByName: this.name };
    });
    if (changed) applyRemoteDoc(id, { ...docOf(s), cards });
  }

  /* live: saves and membership changes for every shared study I'm in */
  private watch() {
    const ids = sharedIds().sort(), key = ids.join(",");
    if (key === this.watching || this.stopped) return;
    this.watching = key;
    if (this.channel) void this.db.removeChannel(this.channel);
    const ch = this.db.channel(`together-${this.uid}-${Date.now()}`);
    ch.on("postgres_changes", { event: "INSERT", schema: "public", table: "study_members", filter: `user_id=eq.${this.uid}` }, () => { void this.loadAll(); });
    ch.on("postgres_changes", { event: "DELETE", schema: "public", table: "study_members" }, (p) => {
      const o = p.old as { study_id?: string; user_id?: string };
      if (o.user_id === this.uid && o.study_id && this.roles.has(o.study_id)) { this.roles.delete(o.study_id); this.dropped(o.study_id); }
      else if (o.study_id && this.roles.has(o.study_id)) void this.loadMembers(o.study_id);
    });
    ch.on("postgres_changes", { event: "DELETE", schema: "public", table: "shared_studies" }, (p) => {
      const o = p.old as { id?: string };
      if (o.id && this.roles.has(o.id)) { this.roles.delete(o.id); this.dropped(o.id); }
    });
    if (ids.length) {
      const list = ids.join(","); // study ids are letters, digits and _ only
      ch.on("postgres_changes", { event: "UPDATE", schema: "public", table: "shared_studies", filter: `id=in.(${list})` }, (p) => {
        const n = p.new as { id: string; version: number; live_key?: string };
        // someone left or was removed: the study's live channel moved; follow it
        if (typeof n.live_key === "string") this.setKey(n.id, n.live_key);
        const b = this.base.get(n.id);
        if (!b || n.version > b.version) void this.fetchOne(n.id);
      });
      ch.on("postgres_changes", { event: "INSERT", schema: "public", table: "study_members", filter: `study_id=in.(${list})` }, (p) => { void this.loadMembers((p.new as { study_id: string }).study_id); });
    }
    ch.subscribe();
    this.channel = ch;
  }

  /* presence and cursors for the study that is open */
  private syncRoom() {
    const st = studioStore.get();
    const open = st.studies.find((s) => s.id === st.activeId && s.shared && !s.deletedAt)?.id ?? null;
    const legacy = !COLS.includes("live_key");
    const key = open ? this.keys.get(open) : undefined;
    if (this.stopped || ((this.room?.id ?? null) === open && (!open || legacy || this.room?.key === key))) return;
    if (this.room) { const old = this.room.id; void this.db.removeChannel(this.room.ch); this.room = null; setLive(old, { cursors: [], drags: {} }); this.paintMembers(old); }
    if (!open) return;
    // the live key comes with the study's row; look it up once if it isn't known yet
    if (!legacy && !key) { if (!this.keyLookups.has(open)) { this.keyLookups.add(open); void this.fetchOne(open).finally(() => { this.keyLookups.delete(open); this.syncRoom(); }); } return; }
    // a private channel named with the study's current live key: Realtime lets in only current members, and the key
    // changes whenever someone leaves or is removed (F09). Without the hardening migration: the old public name.
    const ch = legacy
      ? this.db.channel(`study-live:${open}`, { config: { presence: { key: this.uid }, broadcast: { self: false } } })
      : this.db.channel(`study-live:${open}:${key}`, { config: { private: true, presence: { key: this.uid }, broadcast: { self: false } } });
    const isMember = (uid: unknown) => typeof uid === "string" && uid !== this.uid && (this.names.get(open)?.has(uid) ?? false);
    const cursors = new Map<string, Cursor & { at: number }>();
    const showCursors = () => setLive(open, { cursors: [...cursors.values()].filter((c) => Date.now() - c.at < 30_000) });
    ch.on("presence", { event: "sync" }, () => this.paintMembers(open));
    ch.on("presence", { event: "leave" }, ({ key }) => { cursors.delete(key); showCursors(); const d = { ...(live.get(open)?.drags ?? {}) }; for (const [k, v] of Object.entries(d)) if (v.uid === key) delete d[k]; setLive(open, { drags: d }); this.paintMembers(open); });
    ch.on("broadcast", { event: "cursor" }, ({ payload }) => {
      const p = payload as { uid: string; x: unknown; y: unknown };
      if (!isMember(p?.uid)) return; // never draw a cursor for someone who isn't in the study
      const x = livePos(p.x), y = livePos(p.y);
      if (x === undefined || y === undefined) return; // not a position: ignore
      if (x === null || y === null) cursors.delete(p.uid);
      else cursors.set(p.uid, { uid: p.uid, x, y, at: Date.now(), name: this.names.get(open)?.get(p.uid)?.name ?? "Someone", color: colorFor(p.uid, this.uid) });
      showCursors();
    });
    ch.on("broadcast", { event: "drag" }, ({ payload }) => {
      const p = payload as { uid: string; card: unknown; x: unknown; y: unknown };
      // only a card that is in this study, moved by a member, to a real position
      if (typeof p?.card !== "string" || !isMember(p.uid) || !studyOf(open)?.cards.some((c) => c.id === p.card)) return;
      const x = livePos(p.x), y = livePos(p.y);
      if (x === undefined || y === undefined) return;
      const d = { ...(live.get(open)?.drags ?? {}) };
      if (x === null || y === null) delete d[p.card]; else d[p.card] = { x, y, uid: p.uid };
      setLive(open, { drags: d });
    });
    ch.subscribe((status) => { if (status === "SUBSCRIBED") void ch.track({ name: this.name, card: null, photo: this.photo }); });
    this.room = { id: open, key: key ?? "", ch };
    void this.loadMembers(open);
  }

  private paintMembers(id: string) {
    const names = this.names.get(id) ?? new Map();
    const pres = this.room?.id === id ? (this.room.ch.presenceState() as Record<string, { name?: string; card?: string | null; photo?: string | null }[]>) : {};
    // the member list from the database decides who is in the study; presence only says who of them is here now
    const ids = new Set([...names.keys(), ...(names.size ? [] : Object.keys(pres).filter((k) => k === this.uid))]);
    const members: Member[] = [...ids].map((uid) => ({
      uid, me: uid === this.uid,
      name: uid === this.uid ? this.name : names.get(uid)?.name ?? pres[uid]?.[0]?.name ?? "Someone",
      role: names.get(uid)?.role ?? "editor",
      online: uid === this.uid || !!pres[uid]?.length,
      card: pres[uid]?.[0]?.card ?? null,
      photo: uid === this.uid ? this.photo : typeof pres[uid]?.[0]?.photo === "string" && /^https:\/\//.test(pres[uid][0].photo!) ? pres[uid][0].photo! : null,
      color: colorFor(uid, this.uid),
    })).sort((a, b) => Number(b.me) - Number(a.me) || Number(b.role === "owner") - Number(a.role === "owner") || Number(b.online) - Number(a.online) || a.name.localeCompare(b.name));
    setLive(id, { members });
  }

  cursor(id: string, x: number | null, y: number | null) { if (this.room?.id === id) void this.room.ch.send({ type: "broadcast", event: "cursor", payload: { uid: this.uid, x, y } }); }
  drag(id: string, card: string, x: number | null, y: number | null) { if (this.room?.id === id) void this.room.ch.send({ type: "broadcast", event: "drag", payload: { uid: this.uid, card, x, y } }); }
  focus(id: string, card: string | null) { if (this.room?.id === id) void this.room.ch.track({ name: this.name, card, photo: this.photo }); }

  /* actions */
  async share(id: string): Promise<string> {
    const s = studyOf(id);
    if (!s) throw new Error("not_found");
    // note cards made before sharing: copy their text in, so the others can read them
    const notes = new Map(libraryStore.get().notes.map((n) => [n.id, n]));
    const cards = s.cards.map((c) => (c.kind === "note" && c.noteId && notes.has(c.noteId) ? { ...c, noteTitle: notes.get(c.noteId)!.title, noteBody: notes.get(c.noteId)!.body, noteBy: this.uid, noteByName: this.name } : c));
    const doc = clean({ ...docOf(s), cards });
    const { data, error } = await this.db.rpc("share_study", { p_id: id, p_data: doc, p_name: this.name });
    if (error) throw new Error(error.message);
    this.roles.set(id, "owner");
    if (!s.shared) {
      this.base.set(id, { doc, version: 1 }); this.saveBase();
      studioStore.set((st) => ({ ...st, studies: st.studies.map((x) => (x.id === id ? { ...x, cards, shared: { role: "owner", ownerId: this.uid } } : x)) }));
    }
    await this.loadMembers(id);
    await this.fetchOne(id); // its live key
    this.watch(); this.syncRoom();
    return data as string;
  }
  async invite(id: string): Promise<string | null> {
    const { data } = await this.db.from("study_invites").select("code").eq("study_id", id).is("revoked_at", null).order("created_at", { ascending: false }).limit(1).maybeSingle();
    return (data?.code as string) ?? null;
  }
  async resetInvite(id: string): Promise<string> {
    const { data, error } = await this.db.rpc("reset_study_invite", { p_study: id });
    if (error) throw new Error(error.message);
    return data as string;
  }
  async join(code: string): Promise<string> {
    const { data, error } = await this.db.rpc("join_study", { p_code: code, p_name: this.name });
    if (error) throw new Error(error.message);
    const id = data as string;
    this.roles.set(id, this.roles.get(id) ?? "editor");
    await this.fetchOne(id);
    await this.loadMembers(id);
    this.watch();
    return id;
  }
  async leave(id: string) { const { error } = await this.db.rpc("leave_study", { p_study: id }); if (error) throw new Error(error.message); this.roles.delete(id); this.dropped(id); }
  async stopSharing(id: string) { const { error } = await this.db.rpc("stop_sharing_study", { p_study: id }); if (error) throw new Error(error.message); this.roles.delete(id); this.dropped(id); }
  async remove(id: string, user: string) { const { error } = await this.db.rpc("remove_study_member", { p_study: id, p_user: user }); if (error) throw new Error(error.message); await this.loadMembers(id); }
}

/** Start Study together for the signed-in account; restarts when the account changes. Called once at app start. */
export function startShare() {
  if (!supabase) return;
  let current = "", owner: string | null = null;
  const onAccount = () => {
    const a = getAccount();
    const key = a.status === "signed-in" && a.uid ? `${a.uid}|${displayName(a)}` : "";
    if (key === current) return;
    current = key;
    api?.stop(); api = null;
    // signed out (now a guest) or another account: the last account's shared studies leave this device (they come
    // back on the next sign-in); a moment of "loading" while the session refreshes changes nothing
    if (owner && (a.status === "guest" || (a.status === "signed-in" && a.uid !== owner))) {
      studioStore.set((st) => {
        const studies = st.studies.filter((s) => !s.shared);
        return { studies, activeId: studies.some((s) => s.id === st.activeId) ? st.activeId : (studies.filter((s) => !s.deletedAt).at(-1)?.id ?? null) };
      });
      owner = null;
    }
    if (!key) return;
    owner = a.uid;
    const e = new Engine(a.uid!, displayName(a), a.photo);
    api = e;
    void e.start();
  };
  subscribeAccount(onAccount);
  onAccount();
}

/* ── what the Studio calls ── */
export const togetherReady = () => !!api;
const need = () => { if (!api) throw new Error(getAccount().status === "signed-in" ? "not_ready" : "account_required"); return api; };
export const inviteUrl = (code: string) => `${window.location.origin}/studio?join=${encodeURIComponent(code)}`;
/** Share a study: returns its invite link. */
export async function shareStudy(id: string): Promise<string> { return inviteUrl(await need().share(id)); }
export async function currentInvite(id: string): Promise<string | null> { const c = await need().invite(id); return c ? inviteUrl(c) : null; }
export async function resetInvite(id: string): Promise<string> { return inviteUrl(await need().resetInvite(id)); }
/** Join with an invite code; opens the study. */
export async function joinStudy(code: string): Promise<string> { const id = await need().join(code); openStudy(id); return id; }
export const leaveStudy = (id: string) => need().leave(id);
export const stopSharing = (id: string) => need().stopSharing(id);
export async function notifyMember(id: string, uid: string) {
  if (!supabase) throw new Error("not_ready");
  const { error } = await supabase.rpc("notify_study_member", { p_study: id, p_user: uid });
  if (error) throw new Error(error.message);
}
export async function openNotifiedStudy(id: string) {
  const engine = need();
  await engine.fetchOne(id);
  if (engine !== api || !studyOf(id)?.shared) throw new Error("member_missing");
  openStudy(id);
}
export const removeMember = (id: string, user: string) => need().remove(id, user);
export const sendCursor = (id: string, x: number | null, y: number | null) => api?.cursor(id, x, y);
export const sendDrag = (id: string, card: string, x: number | null, y: number | null) => api?.drag(id, card, x, y);
export const sendFocus = (id: string, card: string | null) => api?.focus(id, card);
/** words for the errors the database gives back */
export const togetherError = (m: string) =>
  /account_required/.test(m) ? "Study together needs an account — sign in or create one first." :
  /invite_invalid/.test(m) ? "This invite link doesn’t work any more. Ask for a new one." :
  /study_full/.test(m) ? "This study already has 12 people in it." :
  /member_missing/.test(m) ? "This person no longer belongs to the shared study." :
  /not_owner/.test(m) ? "Only the person who shared this study can do that." :
  /owner_cannot_leave/.test(m) ? "You shared this study — stop sharing instead of leaving." :
  /not_ready/.test(m) ? "Still connecting — try again in a moment." :
  /Failed to fetch|NetworkError|network/i.test(m) ? "Couldn’t reach the server. Check your connection and try again." :
  "Something went wrong. Please try again.";
