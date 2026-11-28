// The Big Picture — Micah, Nahum, Habakkuk, Zephaniah, Haggai, Zechariah and Malachi (v1, 28 Nov 2026; owner:
// "continue for the rest of them"). Short books, so shorter trailers, each with its own motif. Every Scripture line is
// word for word from the WEB (checked by the validator); the trailer voice's lines are "dramatized" with the passages
// they reflect.
import type { Beat, Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { JOB_SOUNDS } from "./job";
import { TRAILER_FX } from "./trailer-sounds";
import { G, KIT_LOCAL, L, S, V, closing, env, fx, hush, motif, mus, opening, sc } from "./trailer-kit";

const exact = (id: string, ref: string, text: string, extra: Partial<Beat> = {}): Beat => ({ id, kind: "narration", who: "narrator", text, cls: "scripture-exact", ref, ...extra });
const BASE = [...DANIEL_SOUNDS, ...JOB_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL];
const MIX = { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 };
const note = (book: string, title: string) => `${title} is a dramatized introduction to the book of ${book}, inspired by Scripture. It is not a word-for-word reading of the Bible.`;

export const MICAH_TRAILER: Episode = {
  id: "MIC-0", kind: "trailer", version: 2, title: "Walk Humbly", translation: "WEB", refs: ["MIC 1-7"], genre: "prophecy", status: "published",
  synopsis: "A country prophet speaks against the powerful, and sees swords beaten into plowshares, a ruler from little Bethlehem, and a God who casts sins into the sea.",
  setting: "Judah and Samaria in the days of Hezekiah.", disclaimer: note("Micah", "Walk Humbly"),
  cast: { narrator: "narrator:trailer", lord: "the-lord@cinema", micah: "micah@trailer" },
  sounds: [...BASE, motif("mus-mic-motif", 60, "Micah", "0–15 s: earthy and plain, a village reed pipe and hand drum, then stern low strings (a country prophet against the powerful). 15–30 s: peaceful and broad, warm strings and a gentle anvil-like chime (swords into plowshares). 30–45 s: small and tender, a quiet lullaby melody (but you, Bethlehem). 45–60 s: deep and merciful, swelling strings like a great sea (who is a God like you?).")],
  mix: MIX,
  scenes: [
    opening("Micah", "Justice", "MIC 6", "What God asks.", "camp-morning", [mus("b1-motif", "mus-mic-motif", -15, { from: "1.3", fadeIn: 2.5, to: "1.3" })], [
      L("1.3", "micah", "MIC 6:8", "[plain, searching] He has shown you, O man, what is good. What does the LORD require of you, but to act justly, to love mercy, and to walk humbly with your God?", { gap: 1.2 }),
    ]),
    sc("s2", "Peace", "MIC 4", "Swords into plowshares.", "open-plain-night", [mus("b2-motif", "mus-mic-motif", -15, { skip: 15, fadeIn: 1.5, to: "2.1" })], [
      L("2.1", "micah", "MIC 4:3", "[warm, rising] They will beat their swords into plowshares, and their spears into pruning hooks. Nation will not lift up sword against nation,", { gap: 1.2 }),
    ]),
    sc("s3", "Bethlehem", "MIC 5", "A ruler from a small town.", "small-house", [mus("b3-motif", "mus-mic-motif", -16, { skip: 30, fadeIn: 1.5, to: "3.1" })], [
      G("3.1", "MIC 5:2", "[tender, majestic] But you, Bethlehem Ephrathah, being small among the clans of Judah, out of you one will come out to me who is to be ruler in Israel;", { gap: 1.2 }),
    ]),
    sc("s4", "Mercy", "MIC 7", "Sins cast into the sea.", "heavenly", [mus("b4-motif", "mus-mic-motif", -13, { skip: 45, fadeIn: 1.5, tail: 1.5 })], [
      L("4.1", "micah", "MIC 7:18", "[wondering] Who is a God like you, who pardons iniquity,", { gap: 0.4 }),
      L("4.2", "micah", "MIC 7:19", "[joyful, sure] You will cast all their sins into the depths of the sea.", { gap: 1.6 }),
    ]),
    closing("s5", "Micah", "MIC 1-7", "Walk Humbly", "Do justice. Love mercy. Walk humbly with your God.", "The book’s closing statement, reflecting Micah 6:8."),
  ],
};

export const NAHUM_TRAILER: Episode = {
  id: "NAM-0", kind: "trailer", version: 1, title: "A Stronghold in the Day of Trouble", translation: "WEB", refs: ["NAM 1-3"], genre: "prophecy", status: "published",
  synopsis: "Nineveh, the cruel capital of Assyria, once spared in Jonah’s day, now hears its doom — and the oppressed hear that the LORD is good, a stronghold in trouble.",
  setting: "Nineveh, about a century after Jonah.", disclaimer: note("Nahum", "A Stronghold in the Day of Trouble"),
  cast: { narrator: "narrator:trailer", lord: "the-lord@cinema", nahum: "nahum@trailer" },
  sounds: [...BASE, motif("mus-nam-motif", 45, "Nahum", "0–15 s: a gathering storm, thunderous drums and brass in a whirlwind (the LORD has his way in the whirlwind). 15–30 s: battle and fall, rushing strings and clashing percussion (chariots burned; a bloody city). 30–45 s: calm after the storm, a warm sheltering melody (the LORD is good, a stronghold)."), fx("nam-chariots", "War chariots racing through city streets at night, wheels rumbling, horses neighing, flames roaring, then a great gate crashing down. No voices, no music.")],
  mix: MIX,
  scenes: [
    opening("Nahum", "The storm", "NAM 1", "God’s patience has an end.", "open-plain-night", [mus("b1-motif", "mus-nam-motif", -15, { from: "1.3", fadeIn: 2, to: "1.3" })], [
      L("1.3", "nahum", "NAM 1:3", "[grave, powerful] The LORD is slow to anger, and great in power, and will by no means leave the guilty unpunished. The LORD has his way in the whirlwind and in the storm,", { gap: 1.0 }),
    ]),
    sc("s2", "Nineveh", "NAM 2-3", "The bloody city.", "city-street-stone", [mus("b2-motif", "mus-nam-motif", -15, { skip: 15, fadeIn: 1, to: "2.2" })], [
      S("2.1", "nam-chariots", "The chariots rage in the streets (2:4).", { distance: "near", gain: -3, seconds: 4.5, gap: 0 }),
      L("2.2", "nahum", "NAM 3:1", "[fierce] Woe to the bloody city! It is all full of lies and robbery", { at: "2.1.start", offset: 2.0, gap: 0.4 }),
      G("2.3", "NAM 2:13", "[immense] Behold, I am against you,", { gap: 1.2 }),
    ]),
    sc("s3", "Refuge", "NAM 1", "Good news on the mountains.", "mountain", [mus("b3-motif", "mus-nam-motif", -13, { skip: 30, fadeIn: 1.5, tail: 1.5 })], [
      L("3.1", "nahum", "NAM 1:7", "[warm, steady] The LORD is good, a stronghold in the day of trouble; and he knows those who take refuge in him.", { gap: 1.6 }),
    ]),
    closing("s4", "Nahum", "NAM 1-3", "A Stronghold in the Day of Trouble", "God is patient, but evil will not have the last word.", "The book’s closing statement, reflecting Nahum 1:3 and 1:7."),
  ],
};

export const HABAKKUK_TRAILER: Episode = {
  id: "HAB-0", kind: "trailer", version: 1, title: "Yet I Will Rejoice", translation: "WEB", refs: ["HAB 1-3"], genre: "prophecy", status: "published",
  synopsis: "A prophet argues with God: how long? God’s answer is harder than he expected — and Habakkuk ends singing, even with empty fields.",
  setting: "Jerusalem, before the Babylonians came.", disclaimer: note("Habakkuk", "Yet I Will Rejoice"),
  cast: { narrator: "narrator:trailer", lord: "the-lord@cinema", habakkuk: "habakkuk@trailer" },
  sounds: [...BASE, motif("mus-hab-motif", 60, "Habakkuk", "0–15 s: troubled and questioning, a restless solo violin over a dark pulse (how long, LORD?). 15–30 s: startling and vast, sudden brass and drums (I am working a work you will not believe). 30–45 s: watchful stillness, a sustained high tone and soft wind (I will stand at my watch; let all the earth be silent). 45–60 s: a song of joy against the odds, lyre and strings rising to a bright, leaping close (yet I will rejoice).")],
  mix: MIX,
  scenes: [
    opening("Habakkuk", "How long?", "HAB 1", "A prophet’s complaint.", "wall-exterior", [env("b1-wind", "loc-kt-wind", -25, { from: "1.3" }), mus("b1-motif", "mus-hab-motif", -15, { from: "1.3", fadeIn: 2.5, to: "1.4" })], [
      L("1.3", "habakkuk", "HAB 1:2", "[anguished] LORD, how long will I cry, and you will not hear? I cry out to you “Violence!” and will you not save?", { distance: "close", gap: 0.5 }),
      G("1.4", "HAB 1:5", "[immense] for I am working a work in your days which you will not believe though it is told you.", { gap: 1.2 }),
    ]),
    sc("s2", "The watch", "HAB 2", "Waiting for an answer.", "wall-exterior", [env("b2-wind", "loc-kt-wind", -26), mus("b2-motif", "mus-hab-motif", -16, { skip: 30, fadeIn: 1.5, to: "2.4" })], [
      L("2.1", "habakkuk", "HAB 2:1", "[quiet, resolved] I will stand at my watch and set myself on the ramparts,", { gap: 0.5 }),
      G("2.2", "HAB 2:4", "[firm] but the righteous will live by his faith.", { gap: 0.5 }),
      G("2.3", "HAB 2:14", "[majestic] For the earth will be filled with the knowledge of the LORD’s glory, as the waters cover the sea.", { gap: 0.4 }),
      G("2.4", "HAB 2:20", "[hushed, immense] But the LORD is in his holy temple. Let all the earth be silent before him!", { gap: 0.2 }),
      hush("2.5", 1.2, "The silence the verse calls for (sound design)."),
    ]),
    sc("s3", "Yet", "HAB 3", "A song with empty fields.", "camp-morning", [mus("b3-motif", "mus-hab-motif", -13, { skip: 45, fadeIn: 1.5, tail: 1.5 })], [
      L("3.1", "habakkuk", "HAB 3:17", "[slow, aching] For even though the fig tree doesn’t flourish, nor fruit be in the vines,", { distance: "close", gap: 0.5 }),
      L("3.2", "habakkuk", "HAB 3:18", "[rising, joyful] yet I will rejoice in the LORD. I will be joyful in the God of my salvation!", { gap: 1.6 }),
    ]),
    closing("s4", "Habakkuk", "HAB 1-3", "Yet I Will Rejoice", "When we cannot see, the righteous live by faith.", "The book’s closing statement, reflecting Habakkuk 2:4 and 3:17–18."),
  ],
};

export const ZEPHANIAH_TRAILER: Episode = {
  id: "ZEP-0", kind: "trailer", version: 1, title: "He Will Rejoice Over You", translation: "WEB", refs: ["ZEP 1-3"], genre: "prophecy", status: "published",
  synopsis: "The great day of the LORD is near and hurrying — but after the fire comes a song: God himself rejoicing over his people with singing.",
  setting: "Jerusalem in the days of King Josiah.", disclaimer: note("Zephaniah", "He Will Rejoice Over You"),
  cast: { narrator: "narrator:trailer", zephaniah: "zephaniah@trailer" },
  sounds: [...BASE, motif("mus-zep-motif", 45, "Zephaniah", "0–15 s: urgent and darkening, a racing low pulse and a distant ram's horn (the great day of the LORD is near). 15–30 s: a turning point, the storm fading into a soft, hopeful melody (sing, daughter of Zion). 30–45 s: tender and joyful, a lullaby that grows into a radiant song (he will rejoice over you with singing).")],
  mix: MIX,
  scenes: [
    opening("Zephaniah", "The day", "ZEP 1", "Near, and hurrying.", "open-plain-night", [mus("b1-motif", "mus-zep-motif", -15, { from: "1.3", fadeIn: 2, to: "1.3" })], [
      L("1.3", "zephaniah", "ZEP 1:14", "[urgent, grave] The great day of the LORD is near. It is near and hurries greatly,", { gap: 0.4 }),
      S("1.4", "trailer-boom", "The day of the LORD (1:14–18).", { distance: "near", gain: -3, gap: 1.0 }),
    ]),
    sc("s2", "Sing", "ZEP 3", "After the fire, a song.", "city-street-stone", [mus("b2-motif", "mus-zep-motif", -15, { skip: 15, fadeIn: 1.5, tail: 1.5 })], [
      L("2.1", "zephaniah", "ZEP 3:14", "[joyful, calling] Sing, daughter of Zion! Shout, Israel!", { gap: 0.5 }),
      L("2.2", "zephaniah", "ZEP 3:17", "[tender, wondering] The LORD, your God, is among you, a mighty one who will save. He will rejoice over you with joy. He will calm you in his love. He will rejoice over you with singing.", { distance: "close", gap: 1.6 }),
    ]),
    closing("s3", "Zephaniah", "ZEP 1-3", "He Will Rejoice Over You", "The God who judges is the God who sings over his people.", "The book’s closing statement, reflecting Zephaniah 3:17."),
  ],
};

export const HAGGAI_TRAILER: Episode = {
  id: "HAG-0", kind: "trailer", version: 1, title: "Consider Your Ways", translation: "WEB", refs: ["HAG 1-2"], genre: "prophecy", status: "published",
  synopsis: "Home from exile, the people build their own houses and leave God’s house in ruins. A prophet’s challenge, a people who obey, and a promise of greater glory.",
  setting: "Jerusalem, 520 BC, beside the unfinished temple.", disclaimer: note("Haggai", "Consider Your Ways"),
  cast: { narrator: "narrator:trailer", lord: "the-lord@cinema", haggai: "haggai@trailer" },
  sounds: [...BASE, motif("mus-hag-motif", 45, "Haggai", "0–15 s: sober and probing, a plain, steady melody over a slow pulse (consider your ways). 15–30 s: rising resolve, builders' rhythm in hand drums and strings (be strong, and work). 30–45 s: radiant and expectant, warm choir and strings (the latter glory will be greater)."), fx("hag-building", "Builders at work on a stone temple: chisels on stone, stones hauled and set, cedar beams lifted, workers' steady rhythm. No clear words, no music.")],
  mix: MIX,
  scenes: [
    opening("Haggai", "Ruins", "HAG 1", "Paneled houses and a ruined temple.", "city-street-stone", [mus("b1-motif", "mus-hag-motif", -15, { from: "1.3", fadeIn: 2, to: "1.4" })], [
      G("1.3", "HAG 1:4", "[probing] Is it a time for you yourselves to dwell in your paneled houses, while this house lies waste?", { gap: 0.4 }),
      L("1.4", "haggai", "HAG 1:5", "[firm] Consider your ways.", { gap: 1.2 }),
    ]),
    sc("s2", "Build", "HAG 2", "A people who obey.", "city-street-stone", [env("b2-build", "hag-building", -22, { to: "2.1" }), mus("b2-motif", "mus-hag-motif", -15, { skip: 15, fadeIn: 1.5, to: "2.1" })], [
      G("2.1", "HAG 2:4", "[warm, deliberate] and work, for I am with you,", { gap: 1.0 }),
    ]),
    sc("s3", "Glory", "HAG 2", "A greater glory.", "heavenly", [mus("b3-motif", "mus-hag-motif", -13, { skip: 30, fadeIn: 1.5, tail: 1.5 })], [
      G("3.1", "HAG 2:9", "[radiant] The latter glory of this house will be greater than the former,", { gap: 1.6 }),
    ]),
    closing("s4", "Haggai", "HAG 1-2", "Consider Your Ways", "Put God first, and he will be with you.", "The book’s closing statement, reflecting Haggai 1:4–8 and 2:4."),
  ],
};

export const ZECHARIAH_TRAILER: Episode = {
  id: "ZEC-0", kind: "trailer", version: 1, title: "Your King Comes", translation: "WEB", refs: ["ZEC 1-14"], genre: "prophecy", status: "published",
  synopsis: "Night visions for a discouraged people: not by might but by God’s Spirit, a city full of children playing, a humble king on a donkey, and one who was pierced.",
  setting: "Jerusalem, as the temple is rebuilt.", disclaimer: note("Zechariah", "Your King Comes"),
  cast: { narrator: "narrator:trailer", lord: "the-lord@cinema", zechariah: "zechariah@trailer" },
  sounds: [...BASE, motif("mus-zec-motif", 60, "Zechariah", "0–15 s: mysterious night visions, shimmering strings and a soft glow of choir (lampstands, horses among myrtles). 15–30 s: playful and warm, light flutes like children in the streets (boys and girls playing). 30–45 s: joyful and humble, a festive melody with a donkey-step rhythm (rejoice greatly; your King comes, riding on a donkey). 45–60 s: grieving then majestic, a lament turning into a vast, kingly close (they will look to me whom they have pierced; the LORD will be King over all the earth)."), fx("zec-children", "Children laughing and playing games in the stone streets of a city, running footsteps, a ball, old people chatting on benches. No clear words, no music.")],
  mix: MIX,
  scenes: [
    opening("Zechariah", "By my Spirit", "ZEC 4", "A word for a weary builder.", "open-plain-night", [mus("b1-motif", "mus-zec-motif", -15, { from: "1.3", fadeIn: 2.5, to: "1.3" })], [
      G("1.3", "ZEC 4:6", "[calm, immense] Not by might, nor by power, but by my Spirit,", { gap: 1.2 }),
    ]),
    sc("s2", "A city", "ZEC 8", "Children in the streets.", "city-street-stone", [env("b2-children", "zec-children", -22), mus("b2-motif", "mus-zec-motif", -16, { skip: 15, fadeIn: 1.5, to: "2.1" })], [
      G("2.1", "ZEC 8:5", "[warm, smiling] The streets of the city will be full of boys and girls playing in its streets.", { gap: 1.2 }),
    ]),
    sc("s3", "Your King", "ZEC 9", "Humble, on a donkey.", "city-street-stone", [mus("b3-motif", "mus-zec-motif", -14, { skip: 30, fadeIn: 1.5, to: "3.1" })], [
      L("3.1", "zechariah", "ZEC 9:9", "[joyful, ringing] Rejoice greatly, daughter of Zion! Shout, daughter of Jerusalem! Behold, your King comes to you! He is righteous, and having salvation; lowly, and riding on a donkey,", { gap: 1.2 }),
    ]),
    sc("s4", "Pierced", "ZEC 12-14", "Mourning, and a King over all the earth.", "heavenly", [mus("b4-motif", "mus-zec-motif", -13, { skip: 45, fadeIn: 1.5, tail: 1.5 })], [
      G("4.1", "ZEC 12:10", "[grave, tender] They will look to me whom they have pierced; and they shall mourn for him as one mourns for his only son,", { gap: 0.6 }),
      exact("4.2", "ZEC 14:9", "[majestic] The LORD will be King over all the earth.", { gap: 1.6 }),
    ]),
    closing("s5", "Zechariah", "ZEC 1-14", "Your King Comes", "Not by might, nor by power — God’s King is coming.", "The book’s closing statement, reflecting Zechariah 4:6 and 9:9."),
  ],
};

export const MALACHI_TRAILER: Episode = {
  id: "MAL-0", kind: "trailer", version: 1, title: "The Sun of Righteousness", translation: "WEB", refs: ["MAL 1-4"], genre: "prophecy", status: "published",
  synopsis: "The last voice of the Old Testament: a God who loves, a people who question him, a messenger to prepare the way — and the sun of righteousness rising with healing.",
  setting: "Jerusalem, after the return from exile.", disclaimer: note("Malachi", "The Sun of Righteousness"),
  cast: { narrator: "narrator:trailer", lord: "the-lord@cinema", malachi: "malachi@trailer" },
  sounds: [...BASE, motif("mus-mal-motif", 60, "Malachi", "0–15 s: tender and wounded, a quiet melody on a solo ney (I have loved you; how have you loved us?). 15–30 s: expectant and stirring, a herald's horn over rising strings (behold, I send my messenger). 30–45 s: warm sunrise, golden strings and a choir glowing (the sun of righteousness with healing in its wings). 45–60 s: a long, hushed, unresolved ending fading into silence, as if waiting (Elijah before the day of the LORD; four hundred years of silence).")],
  mix: MIX,
  scenes: [
    opening("Malachi", "Love", "MAL 1", "A God who loves, a people who doubt.", "palace-hall", [mus("b1-motif", "mus-mal-motif", -15, { from: "1.3", fadeIn: 2.5, to: "1.4" })], [
      G("1.3", "MAL 1:2", "[tender, wounded] I have loved you,", { gap: 0.4 }),
      L("1.4", "malachi", "MAL 1:2", "[quiet, sorrowful] Yet you say, “How have you loved us?”", { gap: 0.5 }),
      G("1.5", "MAL 3:6", "[steady] For I, the LORD, don’t change;", { gap: 1.2 }),
    ]),
    sc("s2", "A messenger", "MAL 3", "One to prepare the way.", "palace-hall", [mus("b2-motif", "mus-mal-motif", -15, { skip: 15, fadeIn: 1.5, to: "2.1" })], [
      G("2.1", "MAL 3:1", "[stirring, majestic] Behold, I send my messenger, and he will prepare the way before me! The Lord, whom you seek, will suddenly come to his temple.", { gap: 1.2 }),
    ]),
    sc("s3", "Sunrise", "MAL 4", "Healing in its wings.", "camp-morning", [mus("b3-motif", "mus-mal-motif", -14, { skip: 30, fadeIn: 1.5, to: "3.1" })], [
      G("3.1", "MAL 4:2", "[radiant, warm] But to you who fear my name shall the sun of righteousness arise with healing in its wings. You will go out and leap like calves of the stall.", { gap: 1.2 }),
    ]),
    sc("s4", "Waiting", "MAL 4", "The last words of the Old Testament.", "dry", [mus("b4-motif", "mus-mal-motif", -14, { skip: 45, fadeIn: 1.5, tail: 1.5 })], [
      G("4.1", "MAL 4:5", "[grave, promising] Behold, I will send you Elijah the prophet before the great and terrible day of the LORD comes.", { gap: 0.6 }),
      V("4.2", "[low, hushed] And then… four hundred years of silence.", "Reflects the time between Malachi and the Gospels.", { gap: 1.6 }),
    ]),
    closing("s5", "Malachi", "MAL 1-4", "The Sun of Righteousness", "The Old Testament ends waiting — for the One who is coming.", "The book’s closing statement, reflecting Malachi 3:1 and 4:2–5."),
  ],
};
