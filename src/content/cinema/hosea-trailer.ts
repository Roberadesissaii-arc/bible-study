// The Big Picture — Hosea, "How Can I Give You Up?" (v1, 28 Nov 2026; owner: "continue for the rest of them"). A
// prophet's broken marriage as a picture of God's love: A command → Love again → A child out of Egypt → "How can I give
// you up?" → Return and healing. The trailer gives the LORD his own voice, as every Big Picture does (in Bible Cinema
// Hosea speaks the LORD's words). Every Scripture line is word for word from the WEB (checked by the validator); the
// trailer voice's lines are "dramatized" with the passages they reflect.
import type { Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { TRAILER_FX } from "./trailer-sounds";
import { G, KIT_LOCAL, L, V, closing, env, hush, motif, mus, opening, sc } from "./trailer-kit";

const HOSEA_SOUNDS = [
  motif("mus-hos-motif", 60, "Hosea", "0–15 s: an aching, intimate melody on a solo oud, bittersweet (a prophet told to marry an unfaithful wife). 15–30 s: tender and wounded, warm low strings like a father's lullaby (when Israel was a child, I loved him). 30–45 s: anguished and swelling, strings rising in conflict and longing (how can I give you up?). 45–60 s: healing and gentle, the oud melody returning in a soft major key, like dew at dawn (I will love them freely)."),
];

export const HOSEA_TRAILER: Episode = {
  id: "HOS-0", kind: "trailer", version: 1, title: "How Can I Give You Up?", translation: "WEB", refs: ["HOS 1-14"], genre: "prophecy", status: "published",
  synopsis: "A prophet is told to love an unfaithful wife — a living picture of God's love for a people who keep running away, and a love that will not let them go.",
  setting: "The northern kingdom of Israel in its last years.",
  disclaimer: "How Can I Give You Up? is a dramatized introduction to the book of Hosea, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", lord: "the-lord@cinema", hosea: "hosea@trailer", people: "support:israel" },
  sounds: [...DANIEL_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL, ...HOSEA_SOUNDS],
  mix: { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 },
  scenes: [
    opening("Hosea", "A marriage", "HOS 1-3", "A prophet’s broken home.", "small-house", [env("b1-room", "loc-kt-room", -26, { from: "1.3" }), mus("b1-motif", "mus-hos-motif", -15, { from: "1.3", fadeIn: 3, to: "1.5" })], [
      V("1.3", "[intimate, deliberate] A prophet. An unfaithful wife. And a love that would not quit.", "Reflects Hosea 1:2–3 and 3:1–3.", { gap: 0.5 }),
      G("1.4", "HOS 3:1", "[grave, tender] Go again, love a woman loved by another, and an adulteress, even as the LORD loves the children of Israel,", { gap: 0.6 }),
      L("1.5", "hosea", "HOS 2:19", "[tender, steady] I will betroth you to me forever.", { distance: "close", gap: 1.2 }),
    ]),
    sc("s2", "A child", "HOS 11", "A father teaching his son to walk.", "camp-morning", [mus("b2-motif", "mus-hos-motif", -16, { skip: 15, fadeIn: 1.5, to: "2.2" })], [
      G("2.1", "HOS 11:1", "[warm, remembering] When Israel was a child, then I loved him, and called my son out of Egypt.", { gap: 0.4 }),
      G("2.2", "HOS 11:3", "[sorrowful] Yet I taught Ephraim to walk. I took them by their arms, but they didn’t know that I healed them.", { gap: 1.0 }),
    ]),
    sc("s3", "How can I?", "HOS 11", "The heart of God.", "heavenly", [mus("b3-motif", "mus-hos-motif", -14, { skip: 30, fadeIn: 1.5, to: "3.1" })], [
      G("3.1", "HOS 11:8", "[anguished, rising] How can I give you up, Ephraim? How can I hand you over, Israel?", { gap: 0.5 }),
      G("3.1b", "HOS 11:8", "[broken, tender] My heart is turned within me, my compassion is aroused.", { gap: 0.4 }),
      hush("3.2", 1.0, "Silence after God’s cry (sound design)."),
    ]),
    sc("s4", "Return", "HOS 6-14", "Come back, and be healed.", "camp-morning", [env("b4-wind", "loc-kt-wind", -27), mus("b4-motif", "mus-hos-motif", -13, { skip: 45, fadeIn: 2, tail: 1.5 })], [
      L("4.1", "people", "HOS 6:1", "[hopeful, calling] Come! Let’s return to the LORD; for he has torn us to pieces, and he will heal us;", { distance: "mid", gap: 0.4 }),
      G("4.2", "HOS 6:6", "[gentle, firm] For I desire mercy, and not sacrifice;", { gap: 0.5 }),
      G("4.3", "HOS 14:4", "[warm, healing] I will heal their waywardness. I will love them freely;", { gap: 1.6 }),
    ]),
    closing("s5", "Hosea", "HOS 1-14", "How Can I Give You Up?", "God’s love pursues the unfaithful, and will not let them go.", "The book’s closing statement, reflecting Hosea 3:1 and 11:8."),
  ],
};
