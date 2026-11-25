import { existsSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { CHARACTERS } from "@/content/characters";
import { PLANS } from "@/content/plans";
import { TEMPLATES } from "@/content/studio-template";
import { getPassage } from "@/lib/corpus";
import { addPersonCard, liveStudies, newStudy, startFromTemplate, studioStore } from "@/lib/studio";
import { seedAll } from "./helpers";

const pub = join(__dirname, "..", "public");
const known = (id: string) => CHARACTERS.some((c) => c.id === id);
beforeAll(() => seedAll());

describe("plans with pictures", () => {
  it("have unique ids, existing covers (full and thumb), known people and real passages", async () => {
    expect(new Set(PLANS.map((p) => p.id)).size).toBe(PLANS.length);
    expect(PLANS.length).toBeGreaterThanOrEqual(34);
    for (const p of PLANS) {
      if (p.image) {
        expect(existsSync(join(pub, p.image)), p.image).toBe(true);
        expect(existsSync(join(pub, p.image.replace(/\/(people|scenes)\//, "/$1/thumb/"))), p.image).toBe(true);
      }
      for (const x of p.people ?? []) expect(known(x), `${p.id}: ${x}`).toBe(true);
      for (const s of p.sessions) expect((await getPassage(s.ref)).length, `${p.id}/${s.id}`).toBeGreaterThan(0);
    }
  });
});

describe("studio examples and person cards", () => {
  it("every example study opens as a new study with its people", async () => {
    for (const t of TEMPLATES) {
      for (const c of t.cards) {
        if (c.kind === "person") expect(known(c.personId!), c.personId).toBe(true);
        if (c.ref) expect((await getPassage(c.ref)).length).toBeGreaterThan(0);
      }
      const before = liveStudies(studioStore.get()).length;
      const s = startFromTemplate(t);
      expect(liveStudies(studioStore.get()).length).toBe(before + 1);
      expect(s.cards.filter((c) => c.kind === "person").every((c) => known(c.personId!))).toBe(true);
      expect(s.links.length).toBe(t.links.length);
    }
  });
  it("adds a person card once", () => {
    const s = newStudy("People test");
    const a = addPersonCard(s.id, "ruth");
    const b = addPersonCard(s.id, "ruth");
    expect(a.id).toBe(b.id);
    const now = studioStore.get().studies.find((x) => x.id === s.id)!;
    expect(now.cards.filter((c) => c.kind === "person")).toHaveLength(1);
  });
});
