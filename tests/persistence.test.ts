import { beforeEach, describe, expect, it } from "vitest";
import { R } from "@/lib/refs";
import { addBookmark, addHighlight, addNote, libraryStore, plansStore, reloadAllStores, setSessionComplete, startPlan } from "@/lib/store";
import { addLink, addPassageCard, canRedo, canUndo, crossRefsFor, deleteStudy, edit, ensureActiveStudy, followCrossRef, groupHandout, liveStudies, moveCard, newStudy, redo, restoreStudy, sendPassageToStudio, startFromTemplate, studioStore, undo, addNoteCard, addPromptCard } from "@/lib/studio";
import { subtractRange, toggleBookmark, toggleHighlight } from "@/lib/marks";
import { seedAll } from "./helpers";

beforeEach(() => { localStorage.clear(); reloadAllStores(); seedAll(); });

describe("persisted study recovery", () => {
  it("restores the saved study document after a simulated refresh", () => {
    const s = newStudy("Faith study");
    addPassageCard(s.id, R("Hebrews 11:1-3"));
    const { card } = addPassageCard(s.id, R("Hebrews 11:8-10"));
    const other = addPassageCard(s.id, R("Genesis 12:1-4")).card;
    addLink(s.id, { from: card.id, to: other.id, label: "promise", type: "personal" });
    moveCard(s.id, other.id, 700, 50);
    const before = JSON.stringify(studioStore.get());
    reloadAllStores(); // what a page refresh does: state re-read from localStorage
    expect(JSON.stringify(studioStore.get())).toBe(before);
    const again = studioStore.get().studies[0];
    expect(again.cards).toHaveLength(3);
    expect(again.links[0]).toMatchObject({ label: "promise", type: "personal" });
    expect(again.cards.find((c) => c.id === other.id)).toMatchObject({ x: 700, y: 50 });
    expect(studioStore.get().activeId).toBe(s.id);
  });
  it("never lets an empty scene overwrite saved data, and keeps unreadable payloads", () => {
    const s = newStudy("Keep me");
    addPassageCard(s.id, R("Psalm 23"));
    reloadAllStores();
    expect(studioStore.get().studies[0].cards).toHaveLength(1); // reading never writes
    localStorage.setItem("bible-study.v1.studio", "{not json");
    reloadAllStores();
    expect(studioStore.get().studies).toHaveLength(0);
    expect(Object.keys(localStorage).some((k) => k.includes("studio.corrupt-"))).toBe(true);
  });
  it("appends from the Reader to the current study instead of replacing it", () => {
    const a = newStudy("Current");
    addPassageCard(a.id, R("Genesis 1:1-3"));
    const sent = sendPassageToStudio(R("Hebrews 11:1-3"));
    expect(sent.study.id).toBe(a.id);
    expect(studioStore.get().studies[0].cards).toHaveLength(2);
    expect(sendPassageToStudio(R("Hebrews 11:1-3")).existed).toBe(true); // no duplicates
    expect(studioStore.get().studies[0].cards).toHaveLength(2);
  });
  it("creates a study only when none exists", () => {
    expect(liveStudies(studioStore.get())).toHaveLength(0);
    const s = ensureActiveStudy();
    expect(ensureActiveStudy().id).toBe(s.id);
    expect(liveStudies(studioStore.get())).toHaveLength(1);
  });
  it("supports undo and redo for core edits", () => {
    const s = newStudy("History");
    const { card } = addPassageCard(s.id, R("John 3:16"));
    expect(canUndo(s.id)).toBe(true);
    undo(s.id);
    expect(studioStore.get().studies[0].cards).toHaveLength(0);
    expect(canRedo(s.id)).toBe(true);
    redo(s.id);
    expect(studioStore.get().studies[0].cards).toHaveLength(1);
    moveCard(s.id, card.id, 10, 10); moveCard(s.id, card.id, 20, 20); moveCard(s.id, card.id, 30, 30); // one drag = one step
    undo(s.id);
    expect(studioStore.get().studies[0].cards[0]).toMatchObject({ x: 80, y: 80 });
  });
  it("deleting a study is recoverable and does not touch notes", () => {
    const note = addNote({ title: "Mine", body: "private", ref: R("Hebrews 11:1"), tags: [] });
    const s = startFromTemplate();
    deleteStudy(s.id);
    expect(liveStudies(studioStore.get())).toHaveLength(0);
    restoreStudy(s.id);
    expect(liveStudies(studioStore.get())).toHaveLength(1);
    expect(libraryStore.get().notes.map((n) => n.id)).toEqual([note.id]);
  });
  it("starts the Hebrews 11 template as a new, editable study with a published link", () => {
    const keep = newStudy("Existing");
    const t = startFromTemplate();
    expect(t.id).not.toBe(keep.id);
    expect(liveStudies(studioStore.get())).toHaveLength(2);
    const refs = t.cards.filter((c) => c.ref).map((c) => `${c.ref!.book}${c.ref!.ch}:${c.ref!.v1}-${c.ref!.v2}`);
    expect(refs).toEqual(["HEB11:1-3", "HEB11:8-10", "GEN12:1-4"]);
    expect(t.links.some((l) => l.type === "published" && l.label === "promise")).toBe(true);
    edit(t.id, (d) => ({ ...d, name: "Renamed" }));
    expect(studioStore.get().studies.find((s) => s.id === t.id)!.name).toBe("Renamed");
  });
  it("follows a curated cross-reference as a published link", () => {
    const s = newStudy("X");
    const from = addPassageCard(s.id, R("Hebrews 11:8-10")).card;
    const xr = crossRefsFor(R("Hebrews 11:8-10")).find((r) => r.other.book === "GEN" && r.other.ch === 12)!;
    expect(xr.x.reason.length).toBeGreaterThan(10);
    const { card, link } = followCrossRef(s.id, from.id, xr.x, xr.other);
    expect(card.ref).toMatchObject({ book: "GEN", ch: 12, v1: 1, v2: 4 });
    expect(link).toMatchObject({ type: "published", label: "promise" });
    expect(crossRefsFor(R("Genesis 12:1-4")).some((r) => r.other.book === "HEB")).toBe(true); // bidirectional
  });
  it("keeps private notes out of the group handout unless included", async () => {
    const s = newStudy("Group");
    addPassageCard(s.id, R("Hebrews 11:1-3"));
    addPromptCard(s.id, "Discuss", "What does faith look like?");
    const n = addNote({ title: "Secret", body: "my private thought", ref: R("Hebrews 11:1"), tags: [] });
    addNoteCard(s.id, n.id);
    const study = studioStore.get().studies[0];
    const without = await groupHandout(study, { includePrivate: false });
    expect(without).toContain("Now faith is assurance of things hoped for");
    expect(without).toContain("What does faith look like?");
    expect(without).not.toContain("my private thought");
    expect(await groupHandout(study, { includePrivate: true })).toContain("my private thought");
  });
});

describe("highlights, bookmarks and plan progress", () => {
  it("toggles and subtracts highlight ranges without losing neighbours", () => {
    toggleHighlight(R("Hebrews 11:1-5"));
    expect(toggleHighlight(R("Hebrews 11:3"))).toBe("removed");
    const rs = libraryStore.get().highlights.map((h) => `${h.ref.v1}-${h.ref.v2 ?? h.ref.v1}`).sort();
    expect(rs).toEqual(["1-2", "4-5"]);
    expect(subtractRange(R("Hebrews 11:1-5"), R("Hebrews 11:1-5"))).toEqual([]);
    expect(toggleHighlight(R("Hebrews 11:3"))).toBe("added");
    expect(toggleBookmark(R("Hebrews 11:1-3"))).toBe("added");
    expect(toggleBookmark(R("Hebrews 11:1-3"))).toBe("removed");
    addHighlight(R("John 3:16")); addBookmark(R("John 3:16"));
    reloadAllStores();
    expect(libraryStore.get().bookmarks).toHaveLength(1);
  });
  it("persists plan progress independently and resumes the next session", () => {
    startPlan("mark-intro");
    setSessionComplete("mark-intro", "m1", true);
    reloadAllStores();
    expect(plansStore.get().progress["mark-intro"].completed).toHaveProperty("m1");
    expect(Object.keys(studioStore.get().studies)).toHaveLength(0); // other stores untouched
    setSessionComplete("mark-intro", "m1", false);
    expect(Object.keys(plansStore.get().progress["mark-intro"].completed)).toHaveLength(0);
  });
});
