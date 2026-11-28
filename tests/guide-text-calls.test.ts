import { describe, expect, it } from "vitest";
import { splitTextCalls } from "@/lib/guide/textCalls";

describe("tool calls written out as text in a Guide reply", () => {
  const reply = `**Theme:** God hands His people to an empire.

<point_at text="2" note="Babel again — Isaiah 39:6" style="circle"/>
<point_at text="8" note="Settled before the pressure" style="box"/>

<point_at text="Daniel" note="Daniel's profile" style="none"/>

<point_at text="8" note="Settled before the pressure" style="box"/>
<point_at text="2" note="Babel again — Isaiah 39:6" style="circle"/>
<point_at text="8" note="Settled before`;

  it("hides them, including one still streaming in", () => {
    expect(splitTextCalls(reply).body).toBe("**Theme:** God hands His people to an empire.");
  });
  it("keeps each distinct call once, in order", () => {
    expect(splitTextCalls(reply).calls).toEqual([
      { name: "point_at", args: { text: "2", note: "Babel again — Isaiah 39:6", style: "circle" } },
      { name: "point_at", args: { text: "8", note: "Settled before the pressure", style: "box" } },
      { name: "point_at", args: { text: "Daniel", note: "Daniel's profile", style: "none" } },
    ]);
  });
  it("leaves ordinary text and unknown tags alone", () => {
    const t = "Read <b>verse 2</b> and compare a < b with <unknown x=\"1\"/>.";
    expect(splitTextCalls(t)).toEqual({ body: t, calls: [] });
  });
  it("handles other tools and a closing tag", () => {
    expect(splitTextCalls('Look here. <mark_verses ref="DAN 1:8" style="underline"></mark_verses>').calls).toEqual([{ name: "mark_verses", args: { ref: "DAN 1:8", style: "underline" } }]);
  });
});
