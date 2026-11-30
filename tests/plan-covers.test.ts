// Study plan covers: every plan has a brief in the painter, and every cover the app lists exists with its thumbnail.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PLANS } from "@/content/plans";
import planCovers from "@/data/plan-covers.json";
import { PODCAST_EPISODES, PODCAST_SHOWS, TEACHINGS } from "@/content/teachings";

const root = join(__dirname, "..");
const painter = readFileSync(join(root, "scripts", "paint-missing.mjs"), "utf8");

describe("plan covers", () => {
  it("every plan has its own cover brief", () => {
    for (const p of PLANS) expect(painter.includes(`PL("${p.id}"`) || painter.includes(`id: "${p.id}", kind: "plans"`), p.id).toBe(true);
  });
  it("every listed cover is a real plan with its picture and thumbnail", () => {
    const ids = new Set(PLANS.map((p) => p.id));
    for (const id of planCovers as string[]) {
      expect(ids.has(id), id).toBe(true);
      expect(existsSync(join(root, "public", "plans", `${id}.webp`)), id).toBe(true);
      expect(existsSync(join(root, "public", "plans", "thumb", `${id}.webp`)), `thumb ${id}`).toBe(true);
    }
  });
});

describe("teachings and podcasts", () => {
  // nothing is listed until a real recording exists and the owner has approved it (see src/content/teachings.ts)
  it("list nothing yet", () => { expect([TEACHINGS.length, PODCAST_SHOWS.length, PODCAST_EPISODES.length]).toEqual([0, 0, 0]); });
});
