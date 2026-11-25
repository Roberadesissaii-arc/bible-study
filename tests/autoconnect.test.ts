import { beforeAll, describe, expect, it } from "vitest";
import { suggestLinks } from "@/lib/autoconnect";
import { FIRST_FAMILY_TEMPLATE } from "@/content/studio-template";
import { startFromTemplate, studioStore } from "@/lib/studio";
import { seedAll } from "./helpers";

beforeAll(() => seedAll());

describe("auto-connect", () => {
  it("finds family links, person–passage links and nothing twice", async () => {
    const s = startFromTemplate(FIRST_FAMILY_TEMPLATE);
    const study = studioStore.get().studies.find((x) => x.id === s.id)!;
    const byKey = (pid: string) => study.cards.find((c) => c.personId === pid)!.id;
    const found = await suggestLinks(study.cards, study.links);
    const pair = (a: string, b: string) => found.find((l) => (l.from === a && l.to === b) || (l.from === b && l.to === a));
    expect(pair(byKey("adam"), byKey("eve"))?.label).toBe("married");
    expect(pair(byKey("cain"), byKey("abel"))?.label).toBe("siblings");
    expect(pair(byKey("adam"), byKey("cain"))?.label).toMatch(/child/);
    const brothers = study.cards.find((c) => c.ref?.book === "GEN" && c.ref.ch === 4)!;
    expect(pair(byKey("cain"), brothers.id)).toBeTruthy();
    const keys = found.map((l) => [l.from, l.to].sort().join("|"));
    expect(new Set(keys).size).toBe(keys.length);
    // a second run over the now-connected study finds nothing new
    const again = await suggestLinks(study.cards, found.map((l, i) => ({ ...l, id: String(i) })));
    expect(again).toHaveLength(0);
  });
});
