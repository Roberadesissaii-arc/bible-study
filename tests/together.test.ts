// Study together: two people changing the same study at once (merge3) and undo that respects the other person.
import { beforeEach, describe, expect, it } from "vitest";
import { R } from "@/lib/refs";
import { reloadAllStores } from "@/lib/store";
import { addPassageCard, addPromptCard, applyRemoteDoc, docOf, edit, merge3, moveCard, newStudy, redo, studioStore, undo, updateCard, type Card, type Doc } from "@/lib/studio";
import { seedAll } from "./helpers";

beforeEach(() => { localStorage.clear(); reloadAllStores(); seedAll(); });

const card = (id: string, extra: Partial<Card> = {}): Card => ({ id, kind: "prompt", x: 0, y: 0, w: 300, text: id, ...extra });
const doc = (cards: Card[], links: Doc["links"] = [], name = "Study"): Doc => ({ name, cards, links });
const byId = (d: Doc, id: string) => d.cards.find((c) => c.id === id);

describe("merging two people's changes", () => {
  const base = doc([card("a"), card("b")], [{ id: "l1", from: "a", to: "b", type: "personal" }]);

  it("keeps cards added on both sides", () => {
    const m = merge3(base, doc([...base.cards, card("mine")], base.links), doc([...base.cards, card("theirs")], base.links));
    expect(m.cards.map((c) => c.id).sort()).toEqual(["a", "b", "mine", "theirs"]);
  });
  it("merges different changes to the same card field by field", () => {
    const local = doc([card("a", { x: 400 }), card("b")], base.links);        // I moved it
    const remote = doc([card("a", { text: "edited" }), card("b")], base.links); // they rewrote it
    expect(byId(merge3(base, local, remote), "a")).toMatchObject({ x: 400, text: "edited" });
  });
  it("when both change the same field, this side wins", () => {
    const m = merge3(base, doc([card("a", { x: 10 }), card("b")]), doc([card("a", { x: 99 }), card("b")]));
    expect(byId(m, "a")!.x).toBe(10);
  });
  it("a card removed on one side stays removed unless the other side changed it", () => {
    const removed = doc([card("b")], []);
    expect(byId(merge3(base, removed, base), "a")).toBeUndefined();
    expect(byId(merge3(base, removed, doc([card("a", { text: "kept" }), card("b")], base.links)), "a")).toMatchObject({ text: "kept" });
  });
  it("drops connections whose card is gone, and merges the name", () => {
    const m = merge3(base, doc([card("b")], base.links), doc(base.cards, base.links, "Renamed"));
    expect(m.links).toHaveLength(0);
    expect(m.name).toBe("Renamed");
  });
  it("a change made on only one side comes through unchanged", () => {
    const remote = doc([card("a", { y: 50 }), card("b")], base.links);
    expect(merge3(base, base, remote)).toEqual(remote);
    expect(merge3(base, remote, base)).toEqual(remote);
  });
});

describe("undo in a shared study", () => {
  it("merges simultaneous drawings and undoes only my stroke", () => {
    const study = newStudy("Shared canvas");
    const base = docOf(study);
    const mine = { id: "mine", tool: "pen" as const, points: [[10, 20] as [number, number]] };
    const theirs = { ...mine, id: "theirs", tool: "highlighter" as const };
    edit(study.id, (d) => ({ ...d, strokes: [mine] }));
    const merged = merge3(base, { ...base, strokes: [mine] }, { ...base, strokes: [theirs] });
    expect(merged.strokes).toHaveLength(2);
    applyRemoteDoc(study.id, merged);
    undo(study.id);
    expect(studioStore.get().studies[0].strokes).toEqual([theirs]);
  });
  it("undoing my change keeps what someone else added meanwhile, and redo brings mine back", () => {
    const s = newStudy("Together");
    const mine = addPassageCard(s.id, R("Hebrews 11:1")).card;
    const now = studioStore.get().studies.find((x) => x.id === s.id)!;
    applyRemoteDoc(s.id, { ...docOf(now), cards: [...now.cards, card("theirs")] }); // arrives from the other person
    undo(s.id);
    let ids = studioStore.get().studies.find((x) => x.id === s.id)!.cards.map((c) => c.id);
    expect(ids).toEqual(["theirs"]);
    redo(s.id);
    ids = studioStore.get().studies.find((x) => x.id === s.id)!.cards.map((c) => c.id).sort();
    expect(ids).toEqual([mine.id, "theirs"].sort());
  });
  it("undoing a move leaves the other person's text change on the same card", () => {
    const s = newStudy("Together");
    const p = addPromptCard(s.id, "Discuss", "first");
    moveCard(s.id, p.id, 500, 500);
    const now = studioStore.get().studies.find((x) => x.id === s.id)!;
    applyRemoteDoc(s.id, { ...docOf(now), cards: now.cards.map((c) => (c.id === p.id ? { ...c, text: "their words" } : c)) });
    undo(s.id);
    const c = studioStore.get().studies.find((x) => x.id === s.id)!.cards.find((x) => x.id === p.id)!;
    expect(c.text).toBe("their words");
    expect(c.x).not.toBe(500);
  });
  it("in a study nobody else touches, undo and redo behave exactly as before", () => {
    const s = newStudy("Solo");
    const p = addPromptCard(s.id, "Reflect", "one");
    updateCard(s.id, p.id, { text: "two" });
    undo(s.id);
    expect(studioStore.get().studies.find((x) => x.id === s.id)!.cards[0].text).toBe("one");
    undo(s.id);
    expect(studioStore.get().studies.find((x) => x.id === s.id)!.cards).toHaveLength(0);
    redo(s.id); redo(s.id);
    expect(studioStore.get().studies.find((x) => x.id === s.id)!.cards[0].text).toBe("two");
  });
});

describe("the Study Guide in a shared or empty study", () => {
  const ctx = { navigate: () => {} };
  const onStudio = () => window.history.replaceState(null, "", "/studio");
  it("fills the shared study that is open instead of making a new one", async () => {
    const { runTool } = await import("@/lib/guide/run");
    onStudio();
    const s = newStudy("My study");
    studioStore.set((st) => ({ ...st, studies: st.studies.map((x) => (x.id === s.id ? { ...x, shared: { role: "owner" as const, ownerId: "me" } } : x)) }));
    const before = studioStore.get().studies.length;
    await runTool("add_to_study", JSON.stringify({ title: "Four women in Jesus' genealogy", people: ["Rahab", "Ruth"], passages: ["Matthew 1:1-6"] }), ctx);
    const st = studioStore.get();
    expect(st.studies.length).toBe(before);           // no new study
    expect(st.activeId).toBe(s.id);                    // still on the shared one
    const shared = st.studies.find((x) => x.id === s.id)!;
    expect(shared.cards.length).toBeGreaterThanOrEqual(3);
    expect(shared.name).toBe("Four women in Jesus' genealogy"); // a default name takes the topic
    expect(shared.shared?.role).toBe("owner");
  });
  it("adds to a shared study that already has cards without moving them", async () => {
    const { runTool } = await import("@/lib/guide/run");
    onStudio();
    const s = newStudy("Group study");
    const p = addPromptCard(s.id, "Discuss", "placed by a friend");
    moveCard(s.id, p.id, 777, 333);
    studioStore.set((st) => ({ ...st, studies: st.studies.map((x) => (x.id === s.id ? { ...x, shared: { role: "editor" as const, ownerId: "friend" } } : x)) }));
    await runTool("add_to_study", JSON.stringify({ title: "Something else", passages: ["John 3:16"] }), ctx);
    const shared = studioStore.get().studies.find((x) => x.id === s.id)!;
    expect(studioStore.get().activeId).toBe(s.id);
    expect(shared.name).toBe("Group study");
    expect(shared.cards.find((c) => c.id === p.id)).toMatchObject({ x: 777, y: 333 });
    expect(shared.cards.length).toBe(2);
  });
  it("an open empty private study is filled too; a private study with cards is left alone", async () => {
    const { runTool } = await import("@/lib/guide/run");
    onStudio();
    const blank = newStudy("Untitled study");
    await runTool("add_to_study", JSON.stringify({ title: "Faith", passages: ["Hebrews 11:1"] }), ctx);
    expect(studioStore.get().activeId).toBe(blank.id);
    const busy = newStudy("Busy"); addPromptCard(busy.id, "Read", "x");
    await runTool("add_to_study", JSON.stringify({ title: "Hope", passages: ["Romans 8:24"] }), ctx);
    // the guide goes back to the canvas it is building in this conversation, never into "Busy"
    expect(studioStore.get().activeId).toBe(blank.id);
    expect(studioStore.get().studies.find((x) => x.id === busy.id)!.cards).toHaveLength(1);
  });
});
