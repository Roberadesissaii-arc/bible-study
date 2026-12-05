import { describe, expect, it } from "vitest";
import { platformOf } from "@/lib/installs";

describe("home-screen install platform", () => {
  it("names the platform from the browser", () => {
    expect(platformOf("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1", false)).toBe("ios");
    expect(platformOf("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15", true)).toBe("ios"); // iPad
    expect(platformOf("Mozilla/5.0 (Linux; Android 15; Pixel 9) Chrome/131.0 Mobile", false)).toBe("android");
    expect(platformOf("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0 Edg/131.0", false)).toBe("desktop");
    expect(platformOf("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15", false)).toBe("desktop");
    expect(platformOf("SomeTV/1.0", false)).toBe("other");
  });
});
