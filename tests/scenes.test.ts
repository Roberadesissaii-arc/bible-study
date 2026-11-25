import { existsSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { CHARACTERS } from "@/content/characters";
import { SCENES, SCENE_GROUPS, scenesFor } from "@/content/scenes";
import { getPassage } from "@/lib/corpus";
import { R } from "@/lib/refs";
import { seedAll } from "./helpers";

const pub = join(__dirname, "..", "public");
beforeAll(() => seedAll());

describe("scenes", () => {
  it("each scene has every view built, a valid passage and known people", async () => {
    expect(new Set(SCENES.map((s) => s.id)).size).toBe(SCENES.length);
    for (const s of SCENES) {
      expect(SCENE_GROUPS.some((g) => g.id === s.group)).toBe(true);
      for (let k = 1; k <= s.views; k++) {
        const f = `${s.id}${k > 1 ? `-${k}` : ""}.webp`;
        expect(existsSync(join(pub, "scenes", f)), f).toBe(true);
        expect(existsSync(join(pub, "scenes", "thumb", f)), f).toBe(true);
      }
      expect(existsSync(join(pub, "scenes", `${s.id}-${s.views + 1}.webp`)), `${s.id} has an unlisted view`).toBe(false);
      expect((await getPassage(s.ref)).length, s.id).toBeGreaterThan(0);
      for (const p of s.people ?? []) expect(CHARACTERS.some((c) => c.id === p), p).toBe(true);
    }
  });
  it("finds scenes for a chapter", () => {
    expect(scenesFor(R("Revelation 4")).map((s) => s.id)).toContain("throne-room");
    expect(scenesFor(R("Luke 15")).map((s) => s.id)).toEqual(expect.arrayContaining(["lost-sheep", "lost-coin", "prodigal-son"]));
  });
});
