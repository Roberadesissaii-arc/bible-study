import { beforeAll, describe, expect, it } from "vitest";
import { interpretLocal } from "@/lib/guide/local";
import { RUNNABLE, connectPath, findPerson, runTool } from "@/lib/guide/run";
import { GUIDE_TOOLS, TOOL_NAMES } from "@/lib/guide/spec";
import { checkRequest } from "../server/guide-api";
import { seedAll } from "./helpers";

beforeAll(() => seedAll());
const ctx = { navigate: () => {} };

describe("study guide", () => {
  it("can run every tool the AI is offered, and the server offers only what the page can run", async () => {
    expect([...RUNNABLE].sort()).toEqual([...TOOL_NAMES].sort());
    for (const name of RUNNABLE) expect((await runTool(name, "{}", ctx)).label).not.toMatch(/needs a reload/);
    const old = checkRequest(JSON.stringify({ messages: [{ role: "user", content: "hi" }], tools: ["read_passage", "show_family"] }));
    expect("tools" in old && [...(old.tools ?? [])].sort()).toEqual(["read_passage", "show_family"]);
  });
  it("finds people by name", () => {
    expect(findPerson("Abraham")).toBe("abraham");
    expect(findPerson("abram")).toBe("abraham");
    expect(findPerson("King Saul")).toBe("saul");
    expect(findPerson("Job's wife")).toBe("jobs-wife");
    expect(findPerson("Mary Magdalene")).toBe("mary-magdalene");
    expect(findPerson("Nobody Here")).toBeNull();
  });
  it("connects people through the family data", () => {
    expect(connectPath("ruth", "david")?.map((s) => s.id)).toEqual(["ruth", "x-obed", "x-jesse", "david"]);
    expect(connectPath("abraham", "jacob")?.map((s) => s.id)).toEqual(["abraham", "isaac", "jacob"]);
    expect(connectPath("adam", "abraham")).not.toBeNull();
  });
  it("runs tools against the app’s data", async () => {
    const fam = await runTool("show_family", JSON.stringify({ person: "Abraham" }), ctx);
    expect(fam.ok).toBe(true);
    expect(fam.result).toMatch(/Isaac/);
    const verse = await runTool("read_passage", JSON.stringify({ ref: "John 3:16" }), ctx);
    expect(verse.result).toMatch(/For God so loved the world/);
    const bad = await runTool("open_page", JSON.stringify({ path: "https://example.com" }), ctx);
    expect(bad.ok).toBe(false);
    const prof = await runTool("person_profile", JSON.stringify({ person: "Deborah" }), ctx);
    expect(prof.block).toEqual({ kind: "person", id: "deborah" });
  });
  it("understands common requests without the AI", () => {
    expect(interpretLocal("Draw Abraham’s family").calls[0]).toEqual({ name: "show_family", args: { person: "abraham" } });
    expect(interpretLocal("How are Ruth and David related?").calls[0].name).toBe("connect_people");
    expect(interpretLocal("Explain John 3:16").calls[0]).toEqual({ name: "read_passage", args: { ref: "John 3:16" } });
    expect(interpretLocal("Take me to the family tree").calls[0]).toEqual({ name: "open_page", args: { path: "/library/family" } });
    expect(interpretLocal("Who was Deborah").calls[0].name).toBe("person_profile");
    expect(interpretLocal("Circle John 3:16").calls[0]).toEqual({ name: "mark_verses", args: { ref: "John 3:16", style: "circle", note: "" } });
    expect(interpretLocal("underline Romans 8:28").calls[0].args.style).toBe("underline");
    expect(interpretLocal("Point at Play the route").calls[0]).toMatchObject({ name: "point_at", args: { text: "Play the route" } });
    expect(interpretLocal("click the Names tab").calls[0]).toEqual({ name: "click_on", args: { text: "Names tab" } });
  });
  it("only lets well-formed conversations through to the AI", () => {
    expect(TOOL_NAMES.size).toBe(GUIDE_TOOLS.length);
    expect("error" in checkRequest("not json")).toBe(true);
    expect("error" in checkRequest(JSON.stringify({ messages: [{ role: "system", content: "x" }] }))).toBe(true);
    const ok = checkRequest(JSON.stringify({ messages: [{ role: "user", content: "hi" }, { role: "assistant", content: null, tool_calls: [{ id: "a", function: { name: "rm_rf", arguments: "{}" } }, { id: "b", function: { name: "show_family", arguments: "{}" } }] }], page: "/x" }));
    expect("messages" in ok && ok.messages[1]).toMatchObject({ tool_calls: [{ id: "b" }] });
  });
});
