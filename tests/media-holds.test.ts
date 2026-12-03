import { describe, expect, it } from "vitest";
import { DRAMAS } from "@/content/dramas";
import { TEACHINGS } from "@/content/teachings";
import { HELD_DRAMAS, HELD_EPISODES, HELD_TEACHINGS, isHeldEpisode } from "@/content/media-holds";
import TEXT from "@/content/teachings-text.json";

describe("media held back until their rights are confirmed", () => {
  it("names only recordings that exist (no typos that would release something by mistake)", () => {
    const ids = new Set(DRAMAS.map((d) => d.id));
    for (const id of HELD_DRAMAS) expect(ids.has(id), id).toBe(true);
    for (const id of HELD_TEACHINGS) expect(Object.keys(TEXT)).toContain(id);
  });
  it("holds exactly the Scripture Audio chapters recorded with Fish's free model", () => {
    const free = DRAMAS.filter((d) => d.engine === "fish" && !d.model).map((d) => d.id).sort();
    expect([...HELD_DRAMAS].sort()).toEqual(free);
  });
  it("leaves held teachings out of the released list", () => {
    for (const t of TEACHINGS) expect(HELD_TEACHINGS.has(t.id), t.id).toBe(false);
    expect(TEACHINGS.length).toBeGreaterThan(0);
  });
});

describe("Bible Cinema held back until its rights are confirmed", () => {
  it("names only episodes that exist", async () => {
    const { EPISODES } = await import("@/content/cinema");
    const ids = new Set(EPISODES.map((e) => e.id));
    for (const id of HELD_EPISODES) expect(ids.has(id), id).toBe(true);
  });
  it("holds every trailer while The Big Picture is off, and no ordinary episode by accident", async () => {
    const { EPISODES, BIG_PICTURE } = await import("@/content/cinema");
    expect(BIG_PICTURE).toBe(false); // releasing The Big Picture means remaking Daniel's free-plan assets first
    for (const e of EPISODES) expect(isHeldEpisode(e.id), e.id).toBe(e.kind === "trailer" || HELD_EPISODES.has(e.id));
  });
});
