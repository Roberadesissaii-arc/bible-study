// Study plan covers: every plan has a brief in the painter, and every cover the app lists exists with its thumbnail.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PLANS } from "@/content/plans";
import planCovers from "@/data/plan-covers.json";
import { PODCAST_EPISODES, PODCAST_SHOWS, TEACHINGS } from "@/content/teachings";
import planLessons from "@/content/plan-lessons.json";
import lessonScripts from "@/content/plan-lessons-text.json";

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

describe("plan session teachings", () => {
  it("has a recorded lesson for every Introduction to Mark session", () => {
    const mark = PLANS.find((plan) => plan.id === "mark-intro")!;
    for (const session of mark.sessions) {
      expect(planLessons).toHaveProperty(`${mark.id}-${session.id}`);
    }
  });
  it("only lists real sessions with scripts, audio and measured waveforms", () => {
    const sessions = new Set(PLANS.flatMap((plan) => plan.sessions.map((session) => `${plan.id}-${session.id}`)));
    const lessons: Record<string, { seconds: number; peaks: number[] }> = planLessons;
    for (const [id, lesson] of Object.entries(lessons)) {
      expect(sessions.has(id), id).toBe(true);
      expect(lessonScripts, id).toHaveProperty(id);
      expect(existsSync(join(root, "public", "plan-audio", `${id}.mp3`)), id).toBe(true);
      expect(lesson.seconds, id).toBeGreaterThan(0);
      expect(lesson.peaks.length, id).toBeGreaterThan(0);
      expect(lesson.peaks.every((height) => height >= 0 && height <= 100), id).toBe(true);
    }
  });
});

describe("teachings and podcasts", () => {
  const web = (book: string) => {
    const w = JSON.parse(readFileSync(join(root, "public", "data", "web", `${book}.json`), "utf8")) as { chapters: { blocks: { s?: { t: string }[] }[] }[] };
    return w.chapters.flatMap((c) => c.blocks.flatMap((b) => (b.s ?? []).map((x) => x.t))).join(" ").replace(/⟦\d+⟧/g, " ");
  };
  const norm = (s: string) => s.replace(/[“”‘’"]/g, "").replace(/\s+/g, " ").trim();
  it("every teaching has its picture, recording, waveform and labelled notice", () => {
    const plans = new Set(PLANS.map((p) => p.id));
    for (const t of TEACHINGS) {
      expect(t.image && existsSync(join(root, "public", t.image)), t.id).toBe(true);
      expect(existsSync(join(root, "public", "teachings", "thumb", `${t.id}.webp`)), `thumb ${t.id}`).toBe(true);
      expect(t.audio, t.id).toBe(`teachings/${t.id}.mp3`);
      expect(t.seconds, t.id).toBeGreaterThan(60);
      expect(t.peaks?.length, t.id).toBe(60);
      // read by an AI voice, or by a named teacher in their own voice (owner, 1 Dec 2026: Robera's teachings)
      if (t.speakers.every((s) => s.aiVoice)) expect(t.notice, t.id).toMatch(/AI voice/);
      else for (const s of t.speakers) expect(t.notice, t.id).toContain(s.name);
      expect(t.notice, t.id).toMatch(/not Scripture/);
      if (t.planId) expect(plans.has(t.planId), t.planId).toBe(true);
    }
  });
  it("every quotation in a teaching is the WEB word for word", () => {
    for (const t of TEACHINGS) {
      const src = norm(web(t.refs[0].book));
      for (const q of (t.text ?? []).join(" ").matchAll(/“([^”]+)”/g)) expect(src.includes(norm(q[1])), `${t.id}: ${q[1].slice(0, 60)}`).toBe(true);
    }
  });
  it("every teaching has its own publish time, so exactly one is the newest", () => {
    const times = TEACHINGS.map((t) => Date.parse(t.published));
    for (const [i, t] of times.entries()) expect(Number.isFinite(t), TEACHINGS[i].id).toBe(true);
    expect(new Set(times).size).toBe(times.length);
  });
  it("every podcast episode belongs to a show, has a unique id and number, a recording, a waveform and a notice", () => {
    const shows = new Set(PODCAST_SHOWS.map((x) => x.id));
    expect(new Set(PODCAST_EPISODES.map((e) => e.id)).size).toBe(PODCAST_EPISODES.length);
    for (const e of PODCAST_EPISODES) {
      expect(shows.has(e.showId), e.id).toBe(true);
      expect(e.audio, e.id).toBe(`podcasts/${e.id}.mp3`);
      expect(e.peaks?.length, e.id).toBe(60);
      expect(e.notice, e.id).toMatch(/AI/);
      expect(Number.isFinite(Date.parse(e.published)), e.id).toBe(true);
      if (e.image) expect(existsSync(join("public", e.image)), e.image).toBe(true);
    }
    const nums = PODCAST_EPISODES.map((e) => `${e.showId}:${e.season ?? 1}:${e.episode}`);
    expect(new Set(nums).size).toBe(nums.length);
  });
});
