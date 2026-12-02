// The Cinema audio helpers must load without FFmpeg (CI has none), and fail clearly when a step really needs it.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("Cinema audio without FFmpeg", () => {
  const savedPath = process.env.PATH;
  let empty: string;
  beforeEach(() => {
    empty = mkdtempSync(join(tmpdir(), "no-ffmpeg-"));
    process.env.PATH = empty; // nothing to find here
    vi.resetModules(); // a fresh copy, so no version is cached from another test
  });
  afterEach(() => {
    process.env.PATH = savedPath;
    rmSync(empty, { recursive: true, force: true });
  });

  it("imports, and its pure helpers work", async () => {
    const audio = await import("../scripts/cinema/audio");
    expect(audio.hash("x")).toHaveLength(20);
  });

  it("an FFmpeg step fails with a clear, actionable message", async () => {
    const audio = await import("../scripts/cinema/audio");
    expect(() => audio.filterFile("graph.txt")).toThrow(/FFmpeg is needed.*wasn't found on PATH.*Install FFmpeg 7 or later/);
  });
});

describe("ffMajorFrom", async () => {
  const { ffMajorFrom } = await import("../scripts/cinema/audio");
  it("reads release and development builds", () => {
    expect(ffMajorFrom("ffmpeg version 9.0.2-full_build-www.gyan.dev Copyright (c) 2000-2026")).toBe(9);
    expect(ffMajorFrom("ffmpeg version 6.1.1-3ubuntu5 Copyright")).toBe(6);
    expect(ffMajorFrom("ffmpeg version N-118000-g1234abcd Copyright")).toBe(99);
  });
  it("refuses a program that isn't FFmpeg", () => {
    expect(() => ffMajorFrom("usage: something else")).toThrow(/didn't report an FFmpeg version.*Install FFmpeg 7 or later/);
  });
});
