import { beforeAll, describe, expect, it } from "vitest";
import { CHARACTERS } from "@/content/characters";
import { CHILDREN, CONTINUES, FAMILY_TREES, KIN, MARRIAGES, OTHERS, buildForest, getTree, relativesOf, treeMembers, treeOf } from "@/content/family";
import { CARD_H, CARD_W, layoutForest } from "@/lib/familyLayout";
import { getPassage } from "@/lib/corpus";
import { splitDays } from "@/pages/Tools";
import words from "@/data/word-counts.json";
import { seedAll } from "./helpers";

beforeAll(() => seedAll());
const known = (id: string) => CHARACTERS.some((c) => c.id === id) || OTHERS.some((o) => o.id === id);

describe("family trees", () => {
  it("every link names known people and cites a real passage", async () => {
    expect(new Set(OTHERS.map((o) => o.id)).size).toBe(OTHERS.length);
    for (const o of OTHERS) expect(o.id.startsWith("x-") && !CHARACTERS.some((c) => c.id === o.id), o.id).toBe(true);
    const ids = [...CHILDREN.flatMap((c) => [c.child, c.father, c.mother]), ...MARRIAGES.flatMap((m) => [m.a, m.b]), ...KIN.flatMap((k) => [k.a, k.b]), ...CONTINUES.flatMap((c) => [c.from, c.person])].filter((x): x is string => !!x);
    for (const id of ids) expect(known(id), id).toBe(true);
    for (const r of [...CHILDREN, ...MARRIAGES, ...KIN, ...CONTINUES].map((x) => x.ref)) expect((await getPassage(r)).length).toBeGreaterThan(0);
    for (const c of CONTINUES) expect(getTree(c.tree), c.tree).toBeTruthy();
  });

  it("each tree draws everyone once, with no overlapping cards", () => {
    for (const t of FAMILY_TREES) {
      const m = treeMembers(t);
      expect(new Set(m).size, t.id).toBe(m.length);
      const L = layoutForest(buildForest(t));
      expect(L.cards.length, t.id).toBe(m.length);
      for (const a of L.cards) for (const b of L.cards) {
        if (a === b) continue;
        const overlap = Math.abs(a.x - b.x) < CARD_W && Math.abs(a.y - b.y) < CARD_H;
        expect(overlap, `${t.id}: ${a.id} overlaps ${b.id}`).toBe(false);
      }
    }
  });

  it("knows the main families", () => {
    expect(relativesOf("jacob").children.length).toBe(13);
    expect(relativesOf("judah").siblings.map((s) => s.id)).toEqual(expect.arrayContaining(["joseph", "benjamin", "reuben"]));
    expect(relativesOf("solomon").parents.map((p) => p.id).sort()).toEqual(["bathsheba", "david"]);
    expect(treeOf("jacob")?.id).toBe("jacob");
    expect(treeOf("absalom")?.id).toBe("david");
    expect(treeOf("lazarus")?.id).toBe("gospels");
    expect(CHARACTERS.filter((c) => treeOf(c.id)).length).toBeGreaterThanOrEqual(60);
  });
});

describe("reading planner", () => {
  it("splits chapters into the requested days without losing any", () => {
    const W = words as Record<string, number[]>;
    expect(W.PSA.length).toBe(150);
    const chs = W.MRK.map((w, i) => ({ book: "MRK", ch: i + 1, w }));
    for (const d of [1, 3, 7, 16]) {
      const plan = splitDays(chs, d);
      expect(plan.length).toBe(d);
      expect(plan.flat().length).toBe(16);
    }
  });
});
