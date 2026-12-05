// Small persisted stores (localStorage) with React bindings. Everything is read synchronously at module
// load, so the app restores saved state BEFORE any component can write — an empty scene never overwrites a saved one.
import { useSyncExternalStore } from "react";
import type { Ref } from "./refs";
import { DEFAULT_EDITION } from "./refs";

const PREFIX = "bible-study.v1.";

export interface Store<T> {
  key: string;
  get(): T;
  set(updater: (prev: T) => T): void;
  subscribe(fn: () => void): () => void;
  reload(): void;
  reset(): void;
}

type SaveListener = () => void;
const saveListeners = new Set<SaveListener>();
let saveError: string | null = null;
export const getSaveError = () => saveError;
export const subscribeSave = (fn: SaveListener) => { saveListeners.add(fn); return () => { saveListeners.delete(fn); }; };
function setSaveError(e: string | null) { if (e !== saveError) { saveError = e; saveListeners.forEach((f) => f()); } }
export function useSaveError() { return useSyncExternalStore(subscribeSave, getSaveError, getSaveError); }

function safeStorage(): Storage | null {
  try { return typeof localStorage === "undefined" ? null : localStorage; } catch { return null; }
}

export function createStore<T>(name: string, initial: () => T, normalize?: (raw: unknown) => T): Store<T> {
  const key = PREFIX + name;
  const listeners = new Set<() => void>();
  const read = (): T => {
    const ls = safeStorage();
    const raw = ls?.getItem(key);
    if (raw == null) return initial();
    try {
      const parsed = JSON.parse(raw);
      return normalize ? normalize(parsed) : (parsed as T);
    } catch {
      // keep the unreadable payload instead of overwriting it with an empty scene
      try { ls?.setItem(`${key}.corrupt-${Date.now()}`, raw); } catch { /* ignore */ }
      return initial();
    }
  };
  let state = read();
  const emit = () => listeners.forEach((l) => l());
  const store: Store<T> = {
    key,
    get: () => state,
    set(updater) {
      const next = updater(state);
      if (next === state) return;
      state = next;
      try { safeStorage()?.setItem(key, JSON.stringify(state)); setSaveError(null); } catch (e) { setSaveError(e instanceof Error ? e.message : "Storage unavailable"); }
      emit();
    },
    subscribe(fn) { listeners.add(fn); return () => { listeners.delete(fn); }; },
    reload() { state = read(); emit(); },
    reset() { state = initial(); try { safeStorage()?.removeItem(key); } catch { /* ignore */ } emit(); },
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", (ev) => { if (ev.key === key) store.reload(); });
  }
  allStores.push(store as Store<unknown>);
  return store;
}
const allStores: Store<unknown>[] = [];
export function useStore<T, S = T>(store: Store<T>, select: (s: T) => S = (s) => s as unknown as S): S {
  return useSyncExternalStore(store.subscribe, () => select(store.get()), () => select(store.get()));
}
export const uid = (p = "id") => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/* ───────── preferences ───────── */
export interface Prefs { textSize: number; verseNumbers: boolean; focusMode: boolean; edition: string; width: "narrow" | "medium" | "wide"; nameLinks?: boolean }
export const TEXT_SIZES = [16, 18, 20, 22, 25, 28];
export const prefsStore = createStore<Prefs>("prefs", () => ({ textSize: 2, verseNumbers: true, focusMode: false, edition: DEFAULT_EDITION, width: "medium" }),
  (raw) => ({ textSize: 2, verseNumbers: true, focusMode: false, edition: DEFAULT_EDITION, width: "medium", ...(raw as Partial<Prefs>) }));

/* ───────── reading position + recents ───────── */
export interface Recent { ref: Ref; at: number }
export interface Reading { last: Ref | null; recents: Recent[] }
export const readingStore = createStore<Reading>("reading", () => ({ last: null, recents: [] }));
export function recordReading(ref: Ref) {
  readingStore.set((s) => {
    const k = `${ref.book}.${ref.ch}`;
    const rest = s.recents.filter((r) => `${r.ref.book}.${r.ref.ch}` !== k);
    // reading position is chapter-level unless the visit was a specific passage
    return { last: ref, recents: [{ ref, at: Date.now() }, ...rest].slice(0, 12) };
  });
}

/* ───────── notes, highlights, bookmarks ───────── */
/** how a note is drawn on its chapter when it is kept on the page (a handwritten margin note) */
export type InkStyle = "underline" | "circle" | "highlight" | "box";
export interface Note { id: string; title: string; body: string; ref: Ref; tags: string[]; createdAt: number; updatedAt: number; ink?: InkStyle }
export interface Highlight { id: string; ref: Ref; createdAt: number }
export interface Bookmark { id: string; ref: Ref; createdAt: number }
export interface Library { notes: Note[]; highlights: Highlight[]; bookmarks: Bookmark[] }
export const libraryStore = createStore<Library>("library", () => ({ notes: [], highlights: [], bookmarks: [] }),
  (raw) => ({ notes: [], highlights: [], bookmarks: [], ...(raw as Partial<Library>) }));

export function addNote(n: Omit<Note, "id" | "createdAt" | "updatedAt">): Note {
  const now = Date.now();
  const note: Note = { ...n, id: uid("note"), createdAt: now, updatedAt: now };
  libraryStore.set((s) => ({ ...s, notes: [note, ...s.notes] }));
  return note;
}
export function updateNote(id: string, patch: Partial<Pick<Note, "title" | "body" | "tags" | "ref" | "ink">>) {
  libraryStore.set((s) => ({ ...s, notes: s.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n)) }));
}
export function deleteNote(id: string) { libraryStore.set((s) => ({ ...s, notes: s.notes.filter((n) => n.id !== id) })); }
export function restoreNote(n: Note) { libraryStore.set((s) => (s.notes.some((x) => x.id === n.id) ? s : { ...s, notes: [n, ...s.notes] })); }
export function addHighlight(ref: Ref): Highlight {
  const h: Highlight = { id: uid("hl"), ref, createdAt: Date.now() };
  libraryStore.set((s) => ({ ...s, highlights: [...s.highlights, h] }));
  return h;
}
export function removeHighlight(id: string) { libraryStore.set((s) => ({ ...s, highlights: s.highlights.filter((h) => h.id !== id) })); }
export function addBookmark(ref: Ref): Bookmark {
  const b: Bookmark = { id: uid("bm"), ref, createdAt: Date.now() };
  libraryStore.set((s) => ({ ...s, bookmarks: [b, ...s.bookmarks] }));
  return b;
}
export function removeBookmark(id: string) { libraryStore.set((s) => ({ ...s, bookmarks: s.bookmarks.filter((b) => b.id !== id) })); }

/* ───────── plan progress (independent of everything else) ───────── */
// `undone`, `reflectedAt` and `resets` let two copies be combined without losing a removal (src/lib/syncMerge.ts):
// when a session was marked not done, when each reflection was written, and when a plan was restarted.
export interface PlanProgress { startedAt: number; completed: Record<string, number>; reflections: Record<string, string>; undone?: Record<string, number>; reflectedAt?: Record<string, number> }
export interface PlansState { progress: Record<string, PlanProgress>; resets?: Record<string, number> }
export const plansStore = createStore<PlansState>("plans", () => ({ progress: {} }));
export function startPlan(planId: string) {
  void import("./usage").then((u) => u.track("plan_started", { plan: planId.startsWith("my-") ? "my-plan" : planId }));
  plansStore.set((s) => (s.progress[planId] ? s : { ...s, progress: { ...s.progress, [planId]: { startedAt: Date.now(), completed: {}, reflections: {} } } }));
}
export function setSessionComplete(planId: string, sessionId: string, done: boolean) {
  plansStore.set((s) => {
    const p = s.progress[planId] ?? { startedAt: Date.now(), completed: {}, reflections: {} };
    const completed = { ...p.completed }, undone = { ...p.undone };
    if (done) { completed[sessionId] = Date.now(); delete undone[sessionId]; } else { delete completed[sessionId]; undone[sessionId] = Date.now(); }
    const next: PlanProgress = { ...p, completed, undone };
    if (!Object.keys(undone).length) delete next.undone;
    return { ...s, progress: { ...s.progress, [planId]: next } };
  });
}
export function setSessionReflection(planId: string, sessionId: string, text: string) {
  plansStore.set((s) => {
    const p = s.progress[planId] ?? { startedAt: Date.now(), completed: {}, reflections: {} };
    return { ...s, progress: { ...s.progress, [planId]: { ...p, reflections: { ...p.reflections, [sessionId]: text }, reflectedAt: { ...p.reflectedAt, [sessionId]: Date.now() } } } };
  });
}
export function resetPlan(planId: string) {
  // the restart time is kept, so a copy from another device can't bring the old progress back
  plansStore.set((s) => { const progress = { ...s.progress }; delete progress[planId]; return { progress, resets: { ...s.resets, [planId]: Date.now() } }; });
}

/* ───────── practice + review ───────── */
export interface Attempt { correct: boolean | null; at: number; tries: number; reflection?: string }
export interface PracticeState { attempts: Record<string, Attempt>; reviewed: Record<string, { at: number; count: number }> }
export const practiceStore = createStore<PracticeState>("practice", () => ({ attempts: {}, reviewed: {} }));
export function recordAttempt(qid: string, correct: boolean | null, reflection?: string) {
  practiceStore.set((s) => {
    const prev = s.attempts[qid];
    return { ...s, attempts: { ...s.attempts, [qid]: { correct, at: Date.now(), tries: (prev?.tries ?? 0) + 1, reflection: reflection ?? prev?.reflection } } };
  });
}
export function markReviewed(bookmarkId: string) {
  practiceStore.set((s) => ({ ...s, reviewed: { ...s.reviewed, [bookmarkId]: { at: Date.now(), count: (s.reviewed[bookmarkId]?.count ?? 0) + 1 } } }));
}

/* ───────── export everything ───────── */
export function exportData() {
  return {
    app: "Bible Study", exportedAt: new Date().toISOString(),
    prefs: prefsStore.get(), reading: readingStore.get(), library: libraryStore.get(),
    plans: plansStore.get(), practice: practiceStore.get(),
  };
}
export function reloadAllStores() { allStores.forEach((s) => s.reload()); }
// run just before the stores are cleared: sync (sync.ts) detaches first, so clearing the device on sign-out is never
// taken as the person deleting their notes and progress
const beforeReset = new Set<() => void>();
export function onBeforeReset(f: () => void) { beforeReset.add(f); return () => { beforeReset.delete(f); }; }
/** Clears every store on this device (used when signing out, so the next person starts fresh). */
export function resetAllStores() { beforeReset.forEach((f) => f()); allStores.forEach((s) => s.reset()); }
