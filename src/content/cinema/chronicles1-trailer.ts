// The Big Picture — 1 Chronicles, "A House for His Name" (v1, 28 Nov 2026; owner: "create for all of the books").
// Names from Adam → A prayer → A king → The ark comes home with music → A promise → A charge and a song of praise.
// Every Scripture line is word for word from the WEB (checked by the validator); the trailer voice's lines are
// "dramatized" with the passages they reflect.
import type { Beat, Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { TRAILER_FX } from "./trailer-sounds";
import { SAMUEL2_TRAILER } from "./samuel2-trailer";
import { G, KIT_LOCAL, L, S, V, closing, env, fx, motif, mus, opening, sc } from "./trailer-kit";

const CHRONICLES1_SOUNDS = [
  motif("mus-1ch-motif", 60, "1 Chronicles", "0–15 s: a quiet, steady melody on lyre over a soft pulse, like a long list being read with reverence (the generations from Adam). 15–30 s: noble and rising, warm horns (David made king). 30–45 s: a joyful temple song, harps, cymbals and a humming choir (the ark comes home with music). 45–60 s: majestic and grateful, full strings and choir swelling to a radiant close (Yours, LORD, is the greatness)."),
  fx("1ch-scroll", "An old scroll slowly unrolled on a wooden table in a quiet stone room, a reed pen scratching name after name, a lamp flickering. No voices, no music."),
];
const exact = (id: string, ref: string, text: string, extra: Partial<Beat> = {}): Beat => ({ id, kind: "narration", who: "narrator", text, cls: "scripture-exact", ref, ...extra });

export const CHRONICLES1_TRAILER: Episode = {
  id: "1CH-0", kind: "trailer", version: 1, title: "A House for His Name", translation: "WEB", refs: ["1CH 1-29"], genre: "historical-narrative", status: "published",
  synopsis: "Name after name from Adam to David, a prayer for blessing, the ark carried home with music — and God’s promise of a house and a throne forever.",
  setting: "Hebron and Jerusalem, told to a people home from exile.",
  disclaimer: "A House for His Name is a dramatized introduction to the book of 1 Chronicles, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", lord: "the-lord@cinema", jabez: "support:jabez", levites: "support:levites", david: "david@king" },
  sounds: [...DANIEL_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL, ...SAMUEL2_TRAILER.sounds.filter((s) => s.id === "2sa-dance"), ...CHRONICLES1_SOUNDS],
  mix: { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 },
  scenes: [
    opening("1 Chronicles", "Names", "1CH 1-9", "The generations from Adam.", "small-house", [env("b1-room", "loc-kt-room", -26, { from: "1.3" }), mus("b1-motif", "mus-1ch-motif", -15, { from: "1.3", fadeIn: 3, to: "1.5" })], [
      S("1.3", "1ch-scroll", "The genealogies, from Adam onward (1:1–9:44).", { distance: "near", gain: -8, seconds: 4.0, gap: 0 }),
      exact("1.4", "1CH 1:1", "[slow, reverent] Adam, Seth, Enosh,", { at: "1.3.start", offset: 1.2, gap: 0.4 }),
      V("1.5", "[low, warm] Name after name… a family God never forgot.", "Reflects the genealogies of 1 Chronicles 1–9.", { gap: 0.6 }),
      L("1.6", "jabez", "1CH 4:10", "[earnest, praying] Oh that you would bless me indeed, and enlarge my border!", { distance: "close", gap: 1.2 }),
    ]),
    sc("s2", "A king", "1CH 11", "All Israel at Hebron.", "open-plain-night", [mus("b2-motif", "mus-1ch-motif", -15, { skip: 15, fadeIn: 1.5, to: "2.1" })], [
      exact("2.1", "1CH 11:3", "[noble, rising] They anointed David king over Israel, according to the LORD’s word by Samuel.", { gap: 1.2 }),
    ]),
    sc("s3", "The ark comes home", "1CH 15-16", "Shouting, trumpets, cymbals and a song.", "city-street-stone", [mus("b3-motif", "mus-1ch-motif", -15, { skip: 30, fadeIn: 1.5, from: "3.2", to: "3.2" })], [
      S("3.1", "2sa-dance", "All Israel brought the ark up with shouting and trumpets (15:28).", { distance: "mid", gain: -4, seconds: 5.0, gap: 0 }),
      exact("3.2", "1CH 15:28", "[joyful] Thus all Israel brought the ark of the LORD’s covenant up with shouting, with sound of the cornet, with trumpets, and with cymbals,", { at: "3.1.start", offset: 1.8, gap: 0.4 }),
      L("3.3", "levites", "1CH 16:34", "[singing, joyful] Oh give thanks to the LORD, for he is good, for his loving kindness endures forever.", { distance: "mid", space: "palace-hall", gap: 1.2 }),
    ]),
    sc("s4", "A promise", "1CH 17", "A house and a throne forever.", "palace-hall", [mus("b4-mus", "mus-job-court", -17)], [
      G("4.1", "1CH 17:12", "[majestic, tender] He will build me a house, and I will establish his throne forever.", { gap: 0.8 }),
      L("4.2", "david", "1CH 17:16", "[humbled, quiet] Who am I, LORD God, and what is my house, that you have brought me this far?", { distance: "close", gap: 1.2 }),
    ]),
    sc("s5", "A charge", "1CH 28", "An old king to his son.", "palace-hall", [], [
      L("5.1", "david", "1CH 28:20", "[aged, firm, loving] Be strong and courageous, and do it. Don’t be afraid, nor be dismayed, for the LORD God, even my God, is with you.", { distance: "close", gap: 1.0 }),
    ]),
    sc("s6", "Praise", "1CH 29", "A king’s blessing before all the assembly.", "palace-hall", [mus("b6-motif", "mus-1ch-motif", -13, { skip: 45, fadeIn: 2, tail: 1.5 })], [
      L("6.1", "david", "1CH 29:11", "[exultant, lifted] Yours, LORD, is the greatness, the power, the glory, the victory, and the majesty!", { gap: 0.5 }),
      L("6.2", "david", "1CH 29:14", "[warm, humble] For all things come from you, and we have given you of your own.", { distance: "close", gap: 1.6 }),
    ]),
    closing("s7", "1 Chronicles", "1CH 1-29", "A House for His Name", "From Adam to David, God remembers every name and keeps every promise.", "The book’s closing statement, reflecting 1 Chronicles 1–9 and 17:11–14."),
  ],
};
