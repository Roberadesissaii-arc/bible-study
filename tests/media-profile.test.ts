import { describe, expect, it } from "vitest";
import { DRAMAS } from "@/content/dramas";
import { CREDITS, HELD_DRAMAS, HELD_EPISODES, HELD_TEACHINGS, PRIVATE_DRAMAS, PRIVATE_EPISODES, isHeldDrama, isHeldEpisode } from "@/content/media-holds";
import { readFileSync, readdirSync } from "node:fs";
import { profileFrom } from "../server/media-profile";

const ADRIAN = "bf322df2096a46f18c579d0baa36f41d"; // Fish Audio official voice
const ACCESS = { ACCESS_TEAM_DOMAIN: "https://bibletest.cloudflareaccess.com", ACCESS_AUD: "aud-tag-1" };

describe("media profiles: public (bibleever.com) keeps every hold", () => {
  it("holds every held chapter, episode and trailer, as before", async () => {
    for (const id of HELD_DRAMAS) expect(isHeldDrama(id), id).toBe(true);
    for (const id of HELD_EPISODES) expect(isHeldEpisode(id), id).toBe(true);
    expect(isHeldDrama("GEN-1")).toBe(false);
    const { EPISODES } = await import("@/content/cinema");
    for (const e of EPISODES) expect(isHeldEpisode(e.id, "public"), e.id).toBe(e.kind === "trailer" || HELD_EPISODES.has(e.id));
  });
  it("is what the server uses unless private-personal is asked for AND Cloudflare Access is configured", () => {
    expect(profileFrom({}).profile).toBe("public");
    expect(profileFrom({ ...ACCESS }).profile).toBe("public");
    expect(profileFrom({ MEDIA_PROFILE: "private-personal" })).toMatchObject({ profile: "public", warning: expect.stringContaining("Access") });
    expect(profileFrom({ MEDIA_PROFILE: "private-personal", ACCESS_TEAM_DOMAIN: ACCESS.ACCESS_TEAM_DOMAIN }).profile).toBe("public");
    expect(profileFrom({ MEDIA_PROFILE: "private-personal", ACCESS_TEAM_DOMAIN: "http://x.example", ACCESS_AUD: "a" }).profile).toBe("public");
    expect(profileFrom({ MEDIA_PROFILE: "everything", ...ACCESS })).toMatchObject({ profile: "public", warning: expect.any(String) });
    expect(profileFrom({ MEDIA_PROFILE: "private-personal", ...ACCESS })).toEqual({ profile: "private-personal" });
  });
});

describe("media profiles: private-personal (owner-only install) releases only what personal use allows", () => {
  it("releases only free-model chapters read by Fish's official voice Adrian", () => {
    for (const id of PRIVATE_DRAMAS) {
      const d = DRAMAS.find((x) => x.id === id)!;
      expect(HELD_DRAMAS.has(id), id).toBe(true);
      expect(d.engine, id).toBe("fish");
      expect(d.model, id).toBeUndefined();
      expect(d.narrator.voice, id).toBe(ADRIAN);
      expect(isHeldDrama(id, "private-personal"), id).toBe(false);
    }
  });
  it("keeps every chapter read by a community voice held", () => {
    const still = [...HELD_DRAMAS].filter((id) => isHeldDrama(id, "private-personal"));
    expect(still.length).toBe(HELD_DRAMAS.size - PRIVATE_DRAMAS.size);
    for (const id of still) expect(DRAMAS.find((x) => x.id === id)!.narrator.voice, id).not.toBe(ADRIAN);
    for (const book of ["1SA", "2SA", "DAN"]) expect(still.some((id) => id.startsWith(book + "-")), book).toBe(true);
  });
  it("keeps the teachings and every trailer held", async () => {
    expect(HELD_TEACHINGS.size).toBe(4);
    const { EPISODES } = await import("@/content/cinema");
    for (const e of EPISODES.filter((x) => x.kind === "trailer")) expect(isHeldEpisode(e.id, "private-personal"), e.id).toBe(true);
  });
  it("releases the free-plan-sound episodes only with their attribution", () => {
    for (const id of PRIVATE_EPISODES) {
      expect(isHeldEpisode(id, "private-personal"), id).toBe(false);
      expect(CREDITS[id], id).toMatch(/ElevenLabs.*non-commercial/);
    }
  });
});

describe("media profiles: the two deployments stay independent", () => {
  it("private-personal is never a default: Render, CI and a self-hosted install all start public", () => {
    for (const f of readdirSync(".").filter((n) => /^render.*\.ya?ml$/.test(n))) expect(readFileSync(f, "utf8"), f).not.toMatch(/MEDIA_PROFILE/);
    for (const f of readdirSync(".github/workflows"))
      expect(readFileSync(`.github/workflows/${f}`, "utf8"), f).not.toMatch(/MEDIA_PROFILE/);
    // the self-host stack takes the profile from the server's own .env, empty (public) unless someone sets it
    const compose = readFileSync("deploy/selfhost/docker-compose.yml", "utf8");
    expect(compose).toMatch(/MEDIA_PROFILE: \$\{MEDIA_PROFILE:-\}/);
    expect(compose).not.toMatch(/private-personal\s*$/m);
    expect(readFileSync("deploy/selfhost/.env.example", "utf8")).toMatch(/^MEDIA_PROFILE=$/m);
    // and its command refuses it on a public site, and a bundle built for another profile
    const cli = readFileSync("deploy/selfhost/bibleever", "utf8");
    expect(cli).toMatch(/MEDIA_PROFILE=\$MEDIA_PROFILE is only for SITE_MODE=private/);
    expect(cli).toMatch(/the bundle was built for media profile/);
    // the private bundle is built only on request, by name
    expect(readFileSync(".github/workflows/selfhost-bundle.yml", "utf8")).toMatch(/bundle --profile private-personal/);
  });
});
