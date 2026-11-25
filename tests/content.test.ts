import { beforeAll, describe, expect, it } from "vitest";
import { QUESTIONS, shuffled } from "@/content/practice";
import { PLANS, planStats } from "@/content/plans";
import { XREFS } from "@/content/crossrefs";
import { GUIDES, GLOSSARY } from "@/content/library";
import { ACTS16_PLACES, HEB11_TIMELINE } from "@/content/atlas";
import { HEBREWS_TEMPLATE } from "@/content/studio-template";
import { DAILY } from "@/content/daily";
import { getPassage, joinVerses } from "@/lib/corpus";
import { seedAll } from "./helpers";

beforeAll(() => seedAll());
const text = async (r: Parameters<typeof getPassage>[0]) => joinVerses(await getPassage(r)).toLowerCase();

describe("authored content", () => {
  it("every authored reference resolves to real verses", async () => {
    const refs = [
      ...XREFS.flatMap((x) => [x.a, x.b]), ...PLANS.flatMap((p) => p.sessions.map((s) => s.ref)), ...QUESTIONS.flatMap((q) => [q.ref, ...(q.support ?? [])]),
      ...ACTS16_PLACES.map((p) => p.ref), ...HEB11_TIMELINE.flatMap((t) => [t.ref, ...(t.story ? [t.story] : [])]), ...DAILY,
      ...HEBREWS_TEMPLATE.cards.flatMap((c) => (c.ref ? [c.ref] : [])),
      ...GUIDES.flatMap((g) => [...g.outline.map((o) => o.ref), ...g.keyRefs.map((k) => k.ref), ...g.themes.flatMap((t) => t.refs)]), ...GLOSSARY.flatMap((g) => g.refs ?? []),
    ];
    for (const r of refs) expect((await getPassage(r)).length, JSON.stringify(r)).toBeGreaterThan(0);
  });
  it("has the required plans, guides and question counts", () => {
    expect(PLANS.slice(0, 3).map((p) => p.sessions.length)).toEqual([7, 3, 5]);
    expect(PLANS.length).toBeGreaterThanOrEqual(20);
    expect(new Set(PLANS.map((p) => p.id)).size).toBe(PLANS.length);
    expect(new Set(PLANS.flatMap((p) => p.sessions.map((x) => p.id + "/" + x.id))).size).toBe(PLANS.reduce((n, p) => n + p.sessions.length, 0));
    expect(PLANS.every((p) => p.sessions.every((s) => s.objective && s.prompt && s.ref))).toBe(true);
    expect(["GEN", "PSA", "MRK", "JHN", "ACT", "ROM", "HEB"].every((id) => GUIDES.some((g) => g.book === id))).toBe(true);
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(20);
    expect(new Set(QUESTIONS.map((q) => q.type))).toEqual(new Set(["choice", "order", "match", "reflect"]));
  });
  it("grounds each objective question in the cited passage wording (edition-keyed)", async () => {
    for (const q of QUESTIONS) {
      if (!q.evidence) continue;
      expect(q.ref.ed).toBe("eng-webp");
      const t = await text(q.ref);
      for (const ev of q.evidence) expect(t, `${q.id}: “${ev}”`).toContain(ev.toLowerCase());
      if (q.type === "choice") { expect(q.answer).toBeGreaterThanOrEqual(0); expect(q.options!.length).toBeGreaterThan(q.answer!); }
    }
  });
  it("shuffles ordering items deterministically and never in solved order", () => {
    for (const q of QUESTIONS.filter((x) => x.type === "order")) {
      const s = shuffled(q.items!, q.id);
      expect([...s].sort()).toEqual([...q.items!].sort());
      expect(s).not.toEqual(q.items);
      expect(shuffled(q.items!, q.id)).toEqual(s);
    }
  });
  it("derives plan progress from definitions and completion state only", () => {
    const p = PLANS[0];
    expect(planStats(p, undefined)).toMatchObject({ done: 0, total: 7, pct: 0, next: { id: "m1" }, complete: false });
    const two = planStats(p, { m1: 1, m2: 2 });
    expect(two).toMatchObject({ done: 2, pct: 29, next: { id: "m3" } });
    expect(planStats(p, { m1: 1, m3: 1 }).next?.id).toBe("m2");
    expect(planStats(p, Object.fromEntries(p.sessions.map((s) => [s.id, 1]))).complete).toBe(true);
    expect(planStats(p, { bogus: 1 }).done).toBe(0);
  });
});
