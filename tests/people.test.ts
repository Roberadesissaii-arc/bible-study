import { existsSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { CHARACTERS, charactersFor, speakersIn } from "@/content/characters";
import { JOURNEYS } from "@/content/journeys";
import { getPlan } from "@/content/plans";
import { PROFILES } from "@/content/profiles";
import { getPassage, joinVerses } from "@/lib/corpus";
import { R } from "@/lib/refs";
import { seedAll } from "./helpers";

const pub = join(__dirname, "..", "public");
beforeAll(() => seedAll());

describe("people of the Bible", () => {
  it("every person has a portrait, valid passages and unique id", async () => {
    expect(new Set(CHARACTERS.map((c) => c.id)).size).toBe(CHARACTERS.length);
    for (const c of CHARACTERS) {
      expect(existsSync(join(pub, "people", `${c.id}.webp`)), c.id).toBe(true);
      expect(existsSync(join(pub, "people", "thumb", `${c.id}.webp`)), c.id).toBe(true);
      for (const r of [...c.keyRefs.map((k) => k.ref), ...c.storyFrom]) expect((await getPassage(r)).length, `${c.id} ${JSON.stringify(r)}`).toBeGreaterThan(0);
      if (c.plan) expect(getPlan(c.plan), c.plan).toBeTruthy();
      if (c.journey) expect(JOURNEYS.some((j) => j.id === c.journey)).toBe(true);
    }
  });
  it("each speech range really contains that person’s words in the WEB text", async () => {
    for (const c of CHARACTERS) for (const s of c.speaks) {
      const t = joinVerses(await getPassage(s.ref)).toLowerCase();
      expect(t, `${c.id} ${s.evidence}`).toContain(s.evidence.toLowerCase());
    }
  });
  it("every person has a profile with real passages and known related people", async () => {
    for (const c of CHARACTERS) {
      const p = PROFILES[c.id];
      expect(p, c.id).toBeTruthy();
      expect(p.life.length, c.id).toBeGreaterThanOrEqual(4);
      for (const e of p.life) expect((await getPassage(e.ref)).length, `${c.id} ${e.what}`).toBeGreaterThan(0);
      for (const r of p.related) expect(CHARACTERS.some((x) => x.id === r), `${c.id} -> ${r}`).toBe(true);
    }
    expect(Object.keys(PROFILES).length).toBe(CHARACTERS.length);
  });
  it("finds the people and speakers of a chapter", () => {
    expect(charactersFor(R("Genesis 12:1-4")).map((c) => c.id)).toContain("abraham");
    expect(speakersIn("1SA", 17).map((s) => s.c.id)).toContain("david");
    expect(speakersIn("LUK", 1)[0]).toMatchObject({ from: 46, to: 55 });
  });
});

describe("journeys", () => {
  it("have map art, stops inside the image and valid passages", async () => {
    for (const j of JOURNEYS) {
      expect(existsSync(join(pub, j.map.src)), j.map.src).toBe(true);
      expect(j.stops.length).toBeGreaterThanOrEqual(5);
      for (const s of j.stops) {
        expect(s.x).toBeGreaterThan(0); expect(s.x).toBeLessThan(100);
        expect(s.y).toBeGreaterThan(0); expect(s.y).toBeLessThan(100);
        expect((await getPassage(s.ref)).length, `${j.id}/${s.id}`).toBeGreaterThan(0);
      }
      expect(CHARACTERS.some((c) => c.id === j.person)).toBe(true);
    }
  });
});
