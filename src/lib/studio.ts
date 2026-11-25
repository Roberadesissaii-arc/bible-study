// Study Studio document model, safe session operations, undo/redo and exports.
import { createStore, uid, libraryStore, addNote, type Note } from "./store";
import { formatRef, refKey, sameRef, overlaps, type Ref, DEFAULT_EDITION, refToPath } from "./refs";
import { XREFS, type XRef } from "@/content/crossrefs";
import { HEBREWS_TEMPLATE, type StudyTemplate } from "@/content/studio-template";
import { getPassage, joinVerses } from "./corpus";
import { paintPicture } from "./paint";

export type PromptKind = "Read" | "Observe" | "Discuss" | "Reflect";
export interface Card {
  id: string; kind: "passage" | "note" | "prompt" | "person" | "image";
  x: number; y: number; w: number;
  ref?: Ref; noteId?: string; promptKind?: PromptKind; text?: string; personId?: string;
  /** picture cards: the image, its caption (in `text`), and while a new one is being painted, the scene being painted */
  src?: string; paint?: "painting" | "failed"; scene?: string;
}
export type LinkType = "personal" | "published";
export interface Link { id: string; from: string; to: string; label?: string; type: LinkType; reason?: string; xref?: string }
export interface View { x: number; y: number; k: number }
export interface Study {
  id: string; name: string; createdAt: number; updatedAt: number;
  cards: Card[]; links: Link[]; view: View; template?: string; deletedAt?: number;
}
export interface StudioState { studies: Study[]; activeId: string | null }

export const studioStore = createStore<StudioState>("studio", () => ({ studies: [], activeId: null }), (raw) => {
  const r = raw as Partial<StudioState>;
  return { studies: Array.isArray(r.studies) ? r.studies : [], activeId: r.activeId ?? null };
});

export const CARD_W = 300;
export const liveStudies = (s: StudioState) => s.studies.filter((x) => !x.deletedAt);
export const trashedStudies = (s: StudioState) => s.studies.filter((x) => x.deletedAt);
export const activeStudy = (s: StudioState): Study | null => liveStudies(s).find((x) => x.id === s.activeId) ?? null;

/* ───────── history (in memory, per study; viewport is deliberately not part of it) ───────── */
type Doc = Pick<Study, "cards" | "links" | "name">;
const past = new Map<string, Doc[]>();
const future = new Map<string, Doc[]>();
const histListeners = new Set<() => void>();
export const subscribeHistory = (fn: () => void) => { histListeners.add(fn); return () => { histListeners.delete(fn); }; };
let histVersion = 0;
export const historyVersion = () => histVersion;
const bump = () => { histVersion++; histListeners.forEach((l) => l()); };
export const canUndo = (id: string | null) => !!id && (past.get(id)?.length ?? 0) > 0;
export const canRedo = (id: string | null) => !!id && (future.get(id)?.length ?? 0) > 0;
const snap = (s: Study): Doc => ({ cards: s.cards, links: s.links, name: s.name });

function patchStudy(id: string, fn: (s: Study) => Study) {
  studioStore.set((st) => ({ ...st, studies: st.studies.map((s) => (s.id === id ? { ...fn(s), updatedAt: Date.now() } : s)) }));
}
/** An undoable edit. `coalesce` merges bursts (drags, typing) into one step. */
let lastCoalesce: { id: string; key: string; at: number } | null = null;
export function edit(id: string, fn: (d: Doc) => Doc, coalesce?: string) {
  const cur = studioStore.get().studies.find((s) => s.id === id);
  if (!cur) return;
  const next = fn(snap(cur));
  if (next.cards === cur.cards && next.links === cur.links && next.name === cur.name) return;
  const merge = coalesce && lastCoalesce && lastCoalesce.id === id && lastCoalesce.key === coalesce && Date.now() - lastCoalesce.at < 900;
  if (!merge) {
    const p = past.get(id) ?? [];
    p.push(snap(cur));
    if (p.length > 100) p.shift();
    past.set(id, p);
  }
  lastCoalesce = coalesce ? { id, key: coalesce, at: Date.now() } : null;
  future.set(id, []);
  patchStudy(id, (s) => ({ ...s, ...next }));
  bump();
}
export function undo(id: string) {
  const p = past.get(id);
  const cur = studioStore.get().studies.find((s) => s.id === id);
  if (!p?.length || !cur) return;
  const prev = p.pop()!;
  future.set(id, [...(future.get(id) ?? []), snap(cur)]);
  lastCoalesce = null;
  patchStudy(id, (s) => ({ ...s, ...prev }));
  bump();
}
export function redo(id: string) {
  const f = future.get(id);
  const cur = studioStore.get().studies.find((s) => s.id === id);
  if (!f?.length || !cur) return;
  const nxt = f.pop()!;
  past.set(id, [...(past.get(id) ?? []), snap(cur)]);
  lastCoalesce = null;
  patchStudy(id, (s) => ({ ...s, ...nxt }));
  bump();
}
export const setView = (id: string, view: View) => patchStudy(id, (s) => ({ ...s, view }));

/* ───────── study lifecycle (all explicit and recoverable) ───────── */
export function newStudy(name = "Untitled study", opts: { template?: string; cards?: Card[]; links?: Link[] } = {}): Study {
  const now = Date.now();
  const s: Study = { id: uid("study"), name, createdAt: now, updatedAt: now, cards: opts.cards ?? [], links: opts.links ?? [], view: { x: 60, y: 60, k: 1 }, template: opts.template };
  studioStore.set((st) => ({ studies: [...st.studies, s], activeId: s.id }));
  return s;
}
export const openStudy = (id: string) => studioStore.set((st) => (st.activeId === id ? st : { ...st, activeId: id }));
export const renameStudy = (id: string, name: string) => edit(id, (d) => ({ ...d, name: name.trim() || "Untitled study" }), "rename");
/** Empty the canvas: every card and connection removed in one undoable step (notes themselves stay in Notes). */
export const clearStudy = (id: string) => edit(id, (d) => ({ ...d, cards: [], links: [] }));
/** A full copy of a study (new ids, same layout and links), opened. */
export function duplicateStudy(id: string): Study | null {
  const src = studioStore.get().studies.find((s) => s.id === id);
  if (!src) return null;
  const idMap = new Map<string, string>();
  const cards = src.cards.map((c) => { const nid = uid("card"); idMap.set(c.id, nid); return { ...c, id: nid }; });
  const links = src.links.filter((l) => idMap.has(l.from) && idMap.has(l.to)).map((l) => ({ ...l, id: uid("link"), from: idMap.get(l.from)!, to: idMap.get(l.to)! }));
  const copy = newStudy(`${src.name} (copy)`, { template: src.template, cards, links });
  patchStudy(copy.id, (s) => ({ ...s, view: src.view }));
  return copy;
}
/** Soft delete: the study moves to “Recently deleted” and can be restored. */
export function deleteStudy(id: string) {
  studioStore.set((st) => {
    const studies = st.studies.map((s) => (s.id === id ? { ...s, deletedAt: Date.now() } : s));
    const live = studies.filter((s) => !s.deletedAt);
    return { studies, activeId: st.activeId === id ? (live[live.length - 1]?.id ?? null) : st.activeId };
  });
}
export function restoreStudy(id: string) {
  studioStore.set((st) => ({ studies: st.studies.map((s) => (s.id === id ? { ...s, deletedAt: undefined } : s)), activeId: id }));
}
export function purgeStudy(id: string) { studioStore.set((st) => ({ ...st, studies: st.studies.filter((s) => s.id !== id) })); }

/** Start a Hebrews 11 study from the authored template. Always a NEW study; never touches personal notes. */
export function startFromTemplate(t: StudyTemplate = HEBREWS_TEMPLATE): Study {
  const idMap = new Map<string, string>();
  const cards: Card[] = t.cards.map((c) => { const id = uid("card"); idMap.set(c.key, id); return { id, kind: c.kind, x: c.x, y: c.y, w: CARD_W, ref: c.ref, promptKind: c.promptKind, text: c.text, personId: c.personId }; });
  const links: Link[] = t.links.map((l) => ({ id: uid("link"), from: idMap.get(l.from)!, to: idMap.get(l.to)!, label: l.label, type: l.type, reason: l.reason, xref: l.xref }));
  return newStudy(t.name, { template: t.id, cards, links });
}

/* ───────── adding material (always appends to the current study) ───────── */
function freeSpot(cards: Card[]): { x: number; y: number } {
  if (!cards.length) return { x: 80, y: 80 };
  const maxX = Math.max(...cards.map((c) => c.x + c.w));
  const row = cards.filter((c) => c.x + c.w === maxX).sort((a, b) => a.y - b.y)[0];
  const col = cards.filter((c) => Math.abs(c.x - row.x) < 4).length;
  // fill downward in the last column up to 3, then start a new column
  return col < 3 ? { x: row.x, y: row.y + 250 * col } : { x: maxX + 60, y: 80 };
}
/** Ensure there is an active study; creating a plain one (never replacing) when the user has none. */
export function ensureActiveStudy(): Study {
  const st = studioStore.get();
  const a = activeStudy(st);
  if (a) return a;
  const live = liveStudies(st);
  if (live.length) { openStudy(live[live.length - 1].id); return live[live.length - 1]; }
  return newStudy("My study");
}
export function addPassageCard(studyId: string, ref: Ref): { card: Card; existed: boolean } {
  const study = studioStore.get().studies.find((s) => s.id === studyId)!;
  const dup = study.cards.find((c) => c.kind === "passage" && c.ref && sameRef(c.ref, ref));
  if (dup) return { card: dup, existed: true };
  const spot = freeSpot(study.cards);
  const card: Card = { id: uid("card"), kind: "passage", ...spot, w: CARD_W, ref };
  edit(studyId, (d) => ({ ...d, cards: [...d.cards, card] }));
  return { card, existed: false };
}
/** Reader → Studio: append to the current study (create “My study” only when none exists). */
export function sendPassageToStudio(ref: Ref): { study: Study; card: Card; existed: boolean } {
  const study = ensureActiveStudy();
  const r = addPassageCard(study.id, ref);
  return { study, ...r };
}
export function addNoteCard(studyId: string, noteId?: string, ref?: Ref): Card {
  const study = studioStore.get().studies.find((s) => s.id === studyId)!;
  let nid = noteId;
  if (!nid) {
    const anchor = ref ?? study.cards.find((c) => c.ref)?.ref ?? { book: "HEB", ch: 11, ed: DEFAULT_EDITION };
    nid = addNote({ title: "Study note", body: "", ref: anchor, tags: ["studio"] }).id;
  }
  const card: Card = { id: uid("card"), kind: "note", ...freeSpot(study.cards), w: CARD_W, noteId: nid };
  edit(studyId, (d) => ({ ...d, cards: [...d.cards, card] }));
  return card;
}
export function addPromptCard(studyId: string, promptKind: PromptKind, text = ""): Card {
  const study = studioStore.get().studies.find((s) => s.id === studyId)!;
  const card: Card = { id: uid("card"), kind: "prompt", ...freeSpot(study.cards), w: CARD_W, promptKind, text };
  edit(studyId, (d) => ({ ...d, cards: [...d.cards, card] }));
  return card;
}
export function addPersonCard(studyId: string, personId: string): Card {
  const study = studioStore.get().studies.find((s) => s.id === studyId)!;
  const dup = study.cards.find((c) => c.kind === "person" && c.personId === personId);
  if (dup) return dup;
  const card: Card = { id: uid("card"), kind: "person", ...freeSpot(study.cards), w: CARD_W, personId };
  edit(studyId, (d) => ({ ...d, cards: [...d.cards, card] }));
  return card;
}
/** A picture card: an image already in the app (src), or one to be painted from a description (scene). */
export function addImageCard(studyId: string, opts: { src?: string; scene?: string; caption: string; at?: { x: number; y: number } }): Card {
  const study = studioStore.get().studies.find((s) => s.id === studyId)!;
  const card: Card = { id: uid("card"), kind: "image", ...(opts.at ?? freeSpot(study.cards)), w: CARD_W, src: opts.src, text: opts.caption.slice(0, 200), scene: opts.scene, paint: opts.src ? undefined : "painting" };
  edit(studyId, (d) => ({ ...d, cards: [...d.cards, card] }));
  return card;
}
/** Paint (or paint again) a picture card from its scene; the card shows a shimmer until the picture arrives. */
export async function paintImageCard(studyId: string, cardId: string): Promise<boolean> {
  const c = studioStore.get().studies.find((s) => s.id === studyId)?.cards.find((x) => x.id === cardId);
  if (!c?.scene) return false;
  if (c.paint !== "painting") updateCard(studyId, cardId, { paint: "painting" });
  const url = await paintPicture(`my-pic-${cardId.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, c.scene);
  updateCard(studyId, cardId, url ? { src: url, paint: undefined } : { paint: "failed" });
  return !!url;
}
export function moveCard(studyId: string, cardId: string, x: number, y: number) {
  edit(studyId, (d) => ({ ...d, cards: d.cards.map((c) => (c.id === cardId ? { ...c, x: Math.round(x), y: Math.round(y) } : c)) }), "move:" + cardId);
}
export function updateCard(studyId: string, cardId: string, patch: Partial<Card>, coalesce?: string) {
  edit(studyId, (d) => ({ ...d, cards: d.cards.map((c) => (c.id === cardId ? { ...c, ...patch } : c)) }), coalesce);
}
export function removeCard(studyId: string, cardId: string) {
  edit(studyId, (d) => ({ ...d, cards: d.cards.filter((c) => c.id !== cardId), links: d.links.filter((l) => l.from !== cardId && l.to !== cardId) }));
}
export function addLink(studyId: string, l: Omit<Link, "id">): Link | null {
  const study = studioStore.get().studies.find((s) => s.id === studyId);
  if (!study || l.from === l.to) return null;
  const dup = study.links.find((x) => x.type === l.type && x.xref === l.xref && ((x.from === l.from && x.to === l.to) || (x.from === l.to && x.to === l.from)) && x.label === l.label);
  if (dup) return dup;
  const link: Link = { ...l, id: uid("link") };
  edit(studyId, (d) => ({ ...d, links: [...d.links, link] }));
  return link;
}
export function updateLink(studyId: string, id: string, patch: Partial<Link>) {
  edit(studyId, (d) => ({ ...d, links: d.links.map((l) => (l.id === id ? { ...l, ...patch } : l)) }), "link:" + id);
}
export function removeLink(studyId: string, id: string) { edit(studyId, (d) => ({ ...d, links: d.links.filter((l) => l.id !== id) })); }

/** Follow a curated cross-reference from a source card: add the target passage and a *published* link. */
export function followCrossRef(studyId: string, fromCardId: string, x: XRef, targetRef: Ref): { card: Card; link: Link | null } {
  const { card } = addPassageCard(studyId, targetRef);
  const link = addLink(studyId, { from: fromCardId, to: card.id, label: x.relation, type: "published", reason: x.reason, xref: x.id });
  return { card, link };
}
export function crossRefsFor(ref: Ref): { x: XRef; other: Ref }[] {
  return XREFS.flatMap((x) => {
    if (x.a.ed !== ref.ed) return [];
    const a = overlaps(x.a, ref), b = overlaps(x.b, ref);
    if (a) return [{ x, other: x.b }];
    if (b) return [{ x, other: x.a }];
    return [];
  });
}

/* ───────── exports ───────── */
export async function studyToMarkdown(study: Study, opts: { includePrivate: boolean }): Promise<string> {
  const notes = libraryStore.get().notes;
  const lines: string[] = [`# ${study.name}`, ""];
  const label = (id: string) => {
    const c = study.cards.find((x) => x.id === id);
    if (!c) return "card";
    return c.kind === "passage" && c.ref ? formatRef(c.ref) : c.kind === "prompt" ? `${c.promptKind} prompt` : c.kind === "person" ? (c.personId ?? "person") : c.kind === "image" ? `picture “${c.text ?? ""}”` : "note";
  };
  const passages = study.cards.filter((c) => c.kind === "passage" && c.ref);
  if (passages.length) {
    lines.push("## Passages", "");
    for (const c of passages) {
      const vs = await getPassage(c.ref!);
      lines.push(`### ${formatRef(c.ref!)} (${c.ref!.ed})`, "", ...vs.map((v) => `> **${v.v}** ${v.text}`.replace(/\n/g, " ")), "");
    }
  }
  const prompts = study.cards.filter((c) => c.kind === "prompt");
  if (prompts.length) {
    lines.push("## Prompts", "");
    for (const c of prompts) lines.push(`- **${c.promptKind}:** ${c.text ?? ""}`);
    lines.push("");
  }
  if (opts.includePrivate) {
    const nc = study.cards.filter((c) => c.kind === "note").map((c) => notes.find((n) => n.id === c.noteId)).filter(Boolean) as Note[];
    if (nc.length) {
      lines.push("## My notes", "");
      for (const n of nc) lines.push(`### ${n.title || "Untitled"} — ${formatRef(n.ref)}`, "", n.body || "_(empty)_", "");
    }
  }
  if (study.links.length) {
    lines.push("## Connections", "");
    for (const l of study.links) lines.push(`- ${label(l.from)} → ${label(l.to)}${l.label ? ` — **${l.label}**` : ""} _(${l.type === "published" ? "published cross-reference" : "personal connection"})_${l.reason ? `: ${l.reason}` : ""}`);
    lines.push("");
  }
  return lines.join("\n");
}

export async function groupHandout(study: Study, opts: { includePrivate: boolean }): Promise<string> {
  const out: string[] = [`# ${study.name} — group handout`, ""];
  const passages = study.cards.filter((c) => c.kind === "passage" && c.ref);
  out.push("## Read", "");
  for (const c of passages) {
    const vs = await getPassage(c.ref!);
    out.push(`**${formatRef(c.ref!)}** (${c.ref!.ed})`, "", `> ${joinVerses(vs)}`, "");
  }
  for (const k of ["Observe", "Discuss", "Reflect"] as PromptKind[]) {
    const ps = study.cards.filter((c) => c.kind === "prompt" && c.promptKind === k && c.text);
    out.push(`## ${k}`, "");
    if (ps.length) ps.forEach((p, i) => out.push(`${i + 1}. ${p.text}`)); else out.push("_Add a prompt card to fill this section._");
    out.push("");
  }
  if (opts.includePrivate) {
    const notes = libraryStore.get().notes;
    const mine = study.cards.filter((c) => c.kind === "note").map((c) => notes.find((n) => n.id === c.noteId)).filter(Boolean) as Note[];
    if (mine.length) { out.push("## Shared notes", ""); mine.forEach((n) => out.push(`- **${n.title || "Untitled"}** (${formatRef(n.ref)}): ${n.body}`)); out.push(""); }
  }
  return out.join("\n");
}

export const cardRefKey = (c: Card) => (c.ref ? refKey(c.ref) : c.id);
export const readerPathFor = (c: Card) => (c.ref ? refToPath(c.ref) : "/read");
