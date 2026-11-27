import { describe, expect, it } from "vitest";
import { ELEVEN_MODEL, FREE_MODEL, NARRATORS, buildEleven, buildTts, narratorFor, wordsOf } from "../server/voice";
import { speakable } from "@/components/Narrate";

describe("narrator voice", () => {
  it("always names the model in the request header (without it Fish Audio bills its paid model)", () => {
    const { init } = buildTts("Hello", "k", "voice-1", FREE_MODEL);
    expect(init.headers.model).toBe("s2.1-pro-free");
    expect(JSON.parse(init.body).reference_id).toBe("voice-1");
  });
  it("asks ElevenLabs for each role's own narrator and delivery", () => {
    const intro = buildEleven("Welcome", "k", "intro"), session = buildEleven("Read", "k", "session");
    expect(intro.url).toContain(NARRATORS.intro.voice);
    expect(session.url).toContain(NARRATORS.session.voice);
    expect(intro.init.headers["xi-api-key"]).toBe("k");
    const b = JSON.parse(session.init.body);
    expect(b.model_id).toBe(ELEVEN_MODEL);
    expect(b.voice_settings.stability).toBeGreaterThan(JSON.parse(intro.init.body).voice_settings.stability); // Scripture steadier than the welcome
  });
  it("gives each person a voice that fits them, and people of the same kind different voices", () => {
    const ruth = narratorFor("person:ruth"), esther = narratorFor("person:esther"), naomi = narratorFor("person:naomi"), david = narratorFor("person:david");
    expect(ruth.voice).not.toBe(esther.voice);           // both young women, different voices
    expect(naomi.voice).not.toBe(ruth.voice);            // an older woman sounds older
    expect(new Set([ruth, esther, naomi, david].map((n) => n.voice)).size).toBe(4);
    expect(narratorFor("person:ruth")).toEqual(ruth);    // always the same voice for the same person
  });
  it("lets the voice director add cues but never change the words", () => {
    const text = "In Egypt the governor had me bound before my brothers’ eyes.";
    expect(wordsOf("[quietly] In Egypt the governor had me bound… before my BROTHERS’ eyes.")).toBe(wordsOf(text));
    expect(wordsOf("[quietly] In Egypt the ruler had me bound before my brothers’ eyes.")).not.toBe(wordsOf(text));
    expect(ELEVEN_MODEL).toBe("eleven_v4");
  });
  it("reads plain words, not markdown, links or tags", () => {
    expect(speakable("**Read** [John 3:16](/read/john/3/16) now <suggest>a|b</suggest>")).toBe("Read John 3:16 now");
    // the model sometimes capitalises the tag; it must still never be read out
    expect(speakable("Ruth 4 ends with a genealogy. <Suggest>Why?|Make a plan</Suggest>")).toBe("Ruth 4 ends with a genealogy.");
  });
});
