// Bible Cinema — the book of Daniel in brief ("The Big Picture").
//   v1 "Daniel in Babylon" (28 Nov 2026): published. Its script is kept at .data/cinema/DAN-0/daniel-trailer.v1.ts
//       and its render in .data/cinema/DAN-0/v1/ — restore it if the owner keeps v1.
//   v2 "Faith Before Kings" (28 Nov 2026, the owner's revised brief): a trailer, not a reading. The collection's
//       standard opening (signature sound, "The Book of Daniel.", a pause, the book's own hook) and closing (the book's
//       name, its title, its closing statement, "Experience the story. Discover the Word.", the closing signature);
//       the story in seven sequences — Loss → Mystery → Courage → Judgment → Danger → Hope → Eternity — each in its own
//       place, with its own sounds and acoustics; one Daniel motif score at the start and the climax; no spoken notice
//       (the player shows it as a permanent label). Approved for production by the owner (28 Nov 2026), with the final
//       refinements: one shared signature, the dream as two moments, the decree line, and the dead awakened (12:2). Every Scripture line is checked word for word against the WEB;
//       a shortened quotation is marked "scripture-paraphrase"; the trailer voice's lines are "dramatized" and name the
//       passages they reflect. Lines and sounds identical to earlier recordings come from the cache.
import type { Beat, Bed, Episode, Scene, Sound } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { TRAILER_FX } from "./trailer-sounds";

const fx = (id: string, prompt: string): Sound => ({ id, layer: "sfx", provenance: "elevenlabs", model: "eleven_text_to_sound_v3", prompt, cls: "action-interpreted" });
const local = (id: string, layer: Sound["layer"], recipe: string, seconds: number, note: string, loop = false): Sound => ({ id, layer, provenance: "local", recipe, seconds, loop, cls: "atmosphere", note });
const DANIEL_TRAILER_SOUNDS: Sound[] = [
  // the Daniel motif: one score whose melody grows from exile to majesty (used at the opening and at the climax)
  { id: "mus-dan-motif", layer: "music", provenance: "elevenlabs", model: "music_v2_5", seconds: 90, cls: "atmosphere",
    prompt: "Original cinematic trailer score for the book of Daniel, instrumental only, built on ONE recurring five-note ney flute melody of exile. 0–25 s: the melody alone and uncertain over a low drone (loss). 25–50 s: the same melody in low strings over a slow frame-drum pulse with a hint of imperial brass (grandeur, courage). 50–65 s: sparse and tense, the melody in fragments (judgment, danger). 65–90 s: the melody rises in full strings and horns to a majestic, hopeful climax and resolves on a broad final chord (sovereignty, eternity). Ancient Near Eastern colour (ney, oud, frame drum, low strings), no vocals, no pop drums, not imitating any existing film score." },
  fx("dan-march", "Soldiers of an ancient army marching closer on a dusty road: many sandalled feet in step, spears and bronze armour rattling, a captain's short call without clear words, wind. No music."),
  fx("dan-crown", "A heavy gold crown set down slowly on a stone table in a vast quiet hall, a soft metallic ring that fades. No voices, no music."),
  fx("dan-wine", "Wine poured from a silver jug into gold cups at a royal banquet, cups clinking, close. No clear words, no music."),
  local("loc-dt-wind", "environment", "wind", 30, "Distant wind over open land.", true),
  local("loc-dt-room", "environment", "room-tone", 20, "A quiet stone room.", true),
  local("loc-dt-steps", "sfx", "roof-steps", 3.2, "Footsteps on a stone floor."),
  local("loc-dt-away", "sfx", "steps-away", 3.5, "Footsteps walking away."),
  local("loc-dt-cloth", "sfx", "cloth", 1.4, "Fabric moving; a man kneeling."),
  local("loc-dt-shutter", "sfx", "shutter", 2.0, "A wooden window shutter opened."),
];

type Extra = Partial<Beat>;
/** the trailer voice's own line (not Scripture): the passage it reflects is given in `why` */
const V = (id: string, text: string, why: string, extra: Extra = {}): Beat => ({ id, kind: "narration", who: "narrator", text, cls: "dramatized", why, ...extra });
const L = (id: string, who: string, ref: string, text: string, extra: Extra = {}): Beat => ({ id, kind: "line", who, text, cls: "scripture-exact", ref, distance: "near", ...extra });
const S = (id: string, sound: string, why: string, extra: Extra = {}): Beat => ({ id, kind: "sfx", sound, cls: "action-interpreted", why, distance: "mid", ...extra });
const env = (id: string, sound: string, gain = -24, extra: Partial<Bed> = {}): Bed => ({ id, layer: "environment", sound, gain, lead: 0.5, fadeIn: 1.0, fadeOut: 1.0, duck: true, loop: true, ...extra });
const mus = (id: string, sound: string, gain = -14, extra: Partial<Bed> = {}): Bed => ({ id, layer: "music", sound, gain, fadeIn: 1.5, fadeOut: 1.5, duck: true, ...extra });
const sc = (id: string, title: string, ref: string, purpose: string, preset: string, beds: Bed[], beats: Beat[]): Scene => ({ id, title, ref, purpose, preset, beds, beats });
const hush = (id: string, seconds: number, why: string): Beat => ({ id, kind: "silence", seconds, cls: "dramatized", why });

export const DANIEL_TRAILER: Episode = {
  id: "DAN-0", kind: "trailer", version: 2, title: "Faith Before Kings", translation: "WEB", refs: ["DAN 1-12"], genre: "historical-narrative", status: "published",
  synopsis: "An exile in Babylon who will not bow. A king’s dream, a furnace, a hand on the wall, a night with the lions — and visions of a kingdom that will never pass away.",
  setting: "Babylon and Persia in the sixth century BC: the road into exile, the palace, the plain of Dura, the banquet hall, Daniel’s room, the lions’ den, and the visions.",
  disclaimer: "Faith Before Kings is a dramatized introduction to the book of Daniel, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", daniel: "daniel@youth", elder: "daniel@old", king: "nebuchadnezzar@cinema", herald: "support:herald", mishael: "mishael", azariah: "azariah", darius: "darius" },
  sounds: [...DANIEL_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...DANIEL_TRAILER_SOUNDS],
  // the music stays present but under the voices; dynamics and silence do the rest
  mix: { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 },
  scenes: [
    // 01 · THE EXILE — Loss (Daniel 1). The collection's standard opening, then the book's own hook.
    sc("s1", "The exile", "DAN 1", "Carried away from home, renamed — but not changed.", "open-plain-night", [env("b1-wind", "loc-dt-wind", -22), { id: "b1-sig", layer: "music", sound: "sig-bc", gain: -6, to: "1.2", tail: 2.0, fadeIn: 0.1, fadeOut: 1.0, duck: true }, mus("b1-motif", "mus-dan-motif", -15, { from: "1.3", fadeIn: 3, to: "1.8" })], [
      hush("1.1", 2.2, "The collection’s signature plays alone before the book’s name (sound design)."),
      V("1.2", "[deep, slow] The book of Daniel.", "The book’s name: the collection’s standard opening.", { gap: 1.6 }),
      S("1.3", "dan-march", "Soldiers bring the young men of Judah to Babylon (1:1–4).", { at: "1.2.end", offset: 0.4, distance: "far", gain: -6, seconds: 5 }),
      V("1.4", "[intimate, deliberate] They could take him from his homeland.", "Reflects Daniel 1:1–6: young men of Judah taken to Babylon.", { at: "1.3.start", offset: 1.2, gap: 0.4 }),
      S("1.5", "loc-dt-cloth", "Fabric moving as the young men are brought into the king’s court (1:3–5).", { at: "1.4.end", offset: -0.2, distance: "near", gain: -8 }),
      V("1.6", "[intimate] They could give him a different name.", "Reflects Daniel 1:7: Daniel was given the name Belteshazzar.", { gap: 0.4 }),
      S("1.7", "dan-doors", "The palace doors of Babylon open (staging).", { distance: "mid", gain: -5, seconds: 3.0, space: "palace-hall", gap: 0 }),
      V("1.8", "[quiet, resolute] But they could not change whom he worshiped.", "Reflects Daniel 1:8: Daniel resolved not to defile himself.", { at: "1.7.start", offset: 0.9, gap: 1.4 }),
    ]),
    // 02 · THE KING'S DREAM — Mystery (Daniel 2)
    sc("s2", "The king’s dream", "DAN 2", "A troubled king, and a God who reveals secrets.", "palace-hall", [env("b2-night", "dan-night-palace", -22), mus("b2-mus", "mus-job-court", -16)], [
      S("2.1", "loc-dt-steps", "Footsteps in the palace at night (staging).", { distance: "mid", gain: -8, seconds: 2.2, gap: 0 }),
      L("2.2", "king", "DAN 2:9", "[troubled, demanding] Tell me the dream.", { distance: "mid", gap: 0.6 }),
      hush("2.6", 1.0, "A pause: the demand and Daniel’s answer are separate moments in the chapter (2:5–11, 2:27–28)."),
      S("2.7", "loc-dt-steps", "Arioch brings Daniel in before the king in haste (2:25).", { distance: "mid", gain: -7, seconds: 2.2, gap: 0.3 }),
      L("2.3", "daniel", "DAN 2:28", "[steady] There is a God in heaven who reveals secrets.", { distance: "close", gap: 0.6 }),
      V("2.4", "[low] A mystery no earthly wisdom could unlock.", "Reflects Daniel 2:10–11, 27: no wise man of Babylon could tell the dream.", { gap: 0.4 }),
      S("2.5", "trailer-riser", "A deep musical pulse into the next sequence (sound design).", { distance: "close", gain: -6, seconds: 2.5, gap: 0 }),
    ]),
    // 03 · THE TEST OF FAITH — Courage (Daniel 3)
    sc("s3", "The test of faith", "DAN 3", "Bow to the image — or the furnace.", "open-plain-night", [env("b3-crowd", "dan-plain", -22, { to: "3.4" }), mus("b3-mus", "mus-job-calamity", -15, { from: "3.4", to: "3.6" })], [
      S("3.1", "dan-horns", "The music that called all peoples to bow to the golden image (3:5).", { gain: -4, seconds: 3.0, gap: 0 }),
      L("3.2", "herald", "DAN 3:5", "[commanding, loud] Fall down and worship!", { at: "3.1.start", offset: 2.0, distance: "mid", gap: 2.2 }),
      S("3.3", "dan-crowd-bow", "Thousands fall down before the golden image (3:7).", { at: "3.2.end", offset: 0.1, distance: "far", gain: -4, seconds: 3.5 }),
      L("3.4", "king", "DAN 3:15", "[furious] Who is that god who will deliver you out of my hands?", { gap: 0.5 }),
      L("3.5", "mishael", "DAN 3:17", "[steady, strong] Our God whom we serve is able to deliver us.", { gap: 0.4 }),
      { id: "3.6", kind: "line", who: "azariah", text: "[firm] But if not… we will not serve your gods.", cls: "scripture-paraphrase", ref: "DAN 3:18", why: "A shortened quotation of Daniel 3:18 (WEB: “But if not, let it be known to you, O king, that we will not serve your gods or worship the golden image which you have set up.”).", distance: "near", gap: 0.6 },
      S("3.7", "dan-furnace", "The burning fiery furnace (3:19–23); the music drops out for it.", { distance: "near", gain: -2, seconds: 5.5, space: "wall-exterior", gap: 0 }),
      S("3.8", "dan-whoosh-fire", "The furnace flares as the three are thrown in (3:21–22).", { at: "3.7.start", offset: 0.8, distance: "near", gain: -3, seconds: 3.0 }),
      L("3.9", "king", "DAN 3:24", "[astonished, rising] Didn’t we cast three men bound into the middle of the fire?", { at: "3.7.start", offset: 2.6, gap: 0 }),
      hush("3.10", 1.0, "Cut to silence: the outcome is left for the listener to discover (sound design)."),
    ]),
    // 04 · A KING HUMBLED — Judgment (Daniel 4)
    sc("s4", "A king humbled", "DAN 4", "The pride of kings, and how quickly their glory can go.", "palace-hall", [env("b4-palace", "dan-night-palace", -26, { to: "4.2" }), env("b4-field", "job-field", -24, { from: "4.3" }), mus("b4-mus", "mus-job-court", -17)], [
      V("4.1", "[low, ominous] He would witness the pride of kings…", "Reflects Daniel 4:29–30: Nebuchadnezzar’s boast over Babylon.", { gap: 0.1 }),
      S("4.2", "dan-crown", "A crown set down: the kingdom taken from him (4:31).", { at: "4.1.end", offset: -0.4, distance: "near", gain: -5, seconds: 2.5 }),
      V("4.3", "[low] …and learn how quickly their glory could disappear.", "Reflects Daniel 4:31–33: driven from men to live with the animals of the field.", { space: "camp-morning", gap: 0.6 }),
      L("4.4", "king", "DAN 4:3", "[humbled, quiet] His kingdom is an everlasting kingdom.", { distance: "close", space: "camp-morning", gap: 1.0 }),
    ]),
    // 05 · THE WRITING ON THE WALL — Judgment (Daniel 5)
    sc("s5", "The writing on the wall", "DAN 5", "A feast, a hand, and a kingdom weighed.", "palace-hall", [env("b5-feast", "dan-feast", -20, { to: "5.3" }), mus("b5-mus", "mus-job-court", -17, { from: "5.3" })], [
      S("5.1", "dan-wine", "Wine poured at Belshazzar’s feast (5:1–4).", { distance: "near", gain: -5, seconds: 3.0, gap: 0 }),
      V("5.2", "[low] Then came a night when an empire’s future was weighed.", "Reflects Daniel 5:1–5, 27: the feast, the writing, “weighed in the balances”.", { at: "5.1.start", offset: 0.8, gap: 0.2 }),
      S("5.3", "dan-hand-writes", "A hand writes on the plaster; a cup falls; the hall goes silent (5:5–6).", { distance: "near", gain: -3, seconds: 3.8, gap: 0.2 }),
      L("5.4", "elder", "DAN 5:25", "[grave, slow] MENE, MENE, TEKEL, UPHARSIN.", { distance: "close", gap: 1.6 }),
    ]),
    // 06 · THE LIONS' DEN — Danger (Daniel 6)
    sc("s6", "The lions’ den", "DAN 6", "Prayer made a crime; a stone over the den.", "small-house", [env("b6-room", "loc-dt-room", -26, { to: "6.4" }), env("b6-den", "dan-den", -20, { from: "6.5" }), mus("b6-mus", "mus-job-worship", -18, { to: "6.5" })], [
      S("6.1", "loc-dt-shutter", "Daniel’s windows open toward Jerusalem (6:10).", { distance: "near", gain: -6, gap: 0 }),
      S("6.2", "loc-dt-cloth", "He kneels to pray, as he always had (6:10).", { at: "6.1.end", offset: -0.6, distance: "near", gain: -8 }),
      V("6.3", "[quiet] Even when a king’s decree forbade him to pray to his God…", "Reflects Daniel 6:7–10: the decree, and Daniel praying anyway.", { at: "6.1.start", offset: 1.4, gap: 0.2 }),
      S("6.4", "loc-dt-steps", "His accusers come (6:11).", { at: "6.3.end", offset: -0.3, distance: "mid", gain: -5, seconds: 2.4 }),
      V("6.5", "[firm] …he would not turn away.", "Reflects Daniel 6:10–13.", { at: "6.4.start", offset: 1.0, gap: 0.5 }),
      L("6.6", "darius", "DAN 6:16", "[anguished, low] Your God whom you serve continually, he will deliver you.", { distance: "close", space: "palace-hall", gap: 0.3 }),
      S("6.7", "dan-stone-seal", "A stone was laid on the mouth of the den and sealed (6:17).", { distance: "near", gain: -3, seconds: 3.2, space: "palace-hall", gap: 0 }),
      S("6.8", "loc-dt-away", "The king goes back to his palace (6:18).", { at: "6.7.start", offset: 2.0, distance: "mid", gain: -7, space: "palace-hall" }),
      hush("6.9", 2.6, "Only the lions’ breathing in the dark; the outcome is left for the listener (sound design)."),
    ]),
    // 07 · BEYOND EARTHLY KINGDOMS — Hope → Eternity (Daniel 7–12), arranged by the book’s structure, not in time order
    sc("s7", "Beyond earthly kingdoms", "DAN 7-12", "Visions of kingdoms rising and falling, and one that will never pass away.", "mountain", [env("b7-sea", "dan-sea-storm", -21), mus("b7-motif", "mus-dan-motif", -12, { skip: 62, fadeIn: 2.5, tail: 1.5 })], [
      V("7.1", "[rising] But Daniel’s story reaches far beyond Babylon.", "Introduces Daniel’s visions, chapters 7–12 (some were given before chapter 6, in the reign of Belshazzar).", { gap: 0.8 }),
      V("7.2", "[building] He saw kingdoms rise. Empires fall. The dead awakened. And a kingdom that would never pass away.", "Reflects Daniel 2:44, 7:14 and 12:2.", { gap: 0.6 }),
      L("7.3", "elder", "DAN 7:13", "[reverent] I saw in the night visions, and behold, there came with the clouds of the sky one like a son of man.", { distance: "close", gap: 1.2 }),
    ]),
    // 08 · FINAL TITLE — the collection's standard closing
    sc("s8", "Faith Before Kings", "DAN 1-12", "The book’s name, its message, and the collection’s signature.", "dry", [{ id: "b8-sig", layer: "music", sound: "sig-bc", gain: -7, from: "8.4", lead: 0.6, skip: 6, tail: 3.4, fadeIn: 0.3, fadeOut: 2.4, duck: true }], [
      V("8.1", "[deep, slow] The book of Daniel.", "The book’s name again: the collection’s standard closing.", { gap: 0.5 }),
      V("8.2", "[dignified] Faith Before Kings.", "The trailer’s title.", { gap: 0.9 }),
      V("8.3", "[full, certain] Earthly kingdoms pass away. God’s kingdom endures forever.", "The book’s closing statement, reflecting Daniel 2:44 and 7:14.", { gap: 0.8 }),
      // owner, 28 Nov 2026: "add this every time in the ending, like before" — the same recording as the earlier trailers
      V("8.5", "[low, warm] Listen now… in Scripture Audio and Bible Cinema.", "Points to the book’s chapters in this app (part of every trailer’s closing).", { gap: 0.9 }),
      V("8.4", "[warm, resolute] Experience the story. Discover the Word.", "The collection’s permanent closing phrase (one recording, reused by every trailer).", { gap: 0 }),
    ]),
  ],
};
