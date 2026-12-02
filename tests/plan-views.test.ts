import { describe, expect, it } from "vitest";
import { formatViews } from "@/lib/planViews";

describe("formatViews", () => {
  it("keeps small counts as digits and shortens large ones", () => {
    expect(formatViews(0)).toBe("0");
    expect(formatViews(1)).toBe("1");
    expect(formatViews(999)).toBe("999");
    expect(formatViews(1200)).toBe("1.2k");
    expect(formatViews(10000)).toBe("10k");
    expect(formatViews(1_500_000)).toBe("1.5m");
  });
});
