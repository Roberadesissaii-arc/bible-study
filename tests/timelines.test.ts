import { beforeAll, describe, expect, it } from "vitest";
import { CHARACTERS } from "@/content/characters";
import { TIMELINES } from "@/content/timelines";
import { getPassage } from "@/lib/corpus";
import { seedAll } from "./helpers";

beforeAll(() => seedAll());

describe("timelines", () => {
  it("have unique ids, real passages and known people", async () => {
    expect(TIMELINES.length).toBeGreaterThanOrEqual(6);
    expect(new Set(TIMELINES.map((t) => t.id)).size).toBe(TIMELINES.length);
    for (const t of TIMELINES) {
      expect(CHARACTERS.some((c) => c.id === t.cover), t.cover).toBe(true);
      expect(new Set(t.entries.map((e) => e.id)).size, t.id).toBe(t.entries.length);
      for (const e of t.entries) {
        expect((await getPassage(e.ref)).length, `${t.id}/${e.id}`).toBeGreaterThan(0);
        for (const p of e.people ?? []) expect(CHARACTERS.some((c) => c.id === p), `${t.id}/${e.id}: ${p}`).toBe(true);
      }
    }
  });
});
