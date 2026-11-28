// The Big Picture — Matthew, Mark, Luke, John and Acts (v1, 28 Nov 2026; owner: "continue for the rest of them").
// Jesus has his own voice (`jesus@trailer`, proposed), the same in every book; the Father’s voice from heaven uses the
// LORD’s voice. Every Scripture line is word for word from the WEB (checked by the validator); the trailer voice's
// lines are "dramatized" with the passages they reflect.
import type { Beat, Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { JOB_SOUNDS } from "./job";
import { TRAILER_FX } from "./trailer-sounds";
import { JONAH_TRAILER } from "./minor1-trailers";
import { G, KIT_LOCAL, L, S, bedSound, closing, env, fx, hush, motif, mus, opening, sc } from "./trailer-kit";

const exact = (id: string, ref: string, text: string, extra: Partial<Beat> = {}): Beat => ({ id, kind: "narration", who: "narrator", text, cls: "scripture-exact", ref, ...extra });
const NT_FX = [
  bedSound("nt-hillside", "A grassy hillside above the Sea of Galilee: a large crowd sitting quietly, wind in the grass, birds, a child murmuring, distant water lapping."),
  fx("nt-stone", "A huge round stone rolled away from the entrance of a rock tomb at dawn: grinding, scraping stone, then a soft rush of air and birds beginning to sing. No voices, no music."),
];
const BASE = [...DANIEL_SOUNDS, ...JOB_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL, ...NT_FX];
const MIX = { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 };
const note = (book: string, title: string) => `${title} is a dramatized introduction to the book of ${book}, inspired by Scripture. It is not a word-for-word reading of the Bible.`;

export const MATTHEW_TRAILER: Episode = {
  id: "MAT-0", kind: "trailer", version: 2, title: "The King Has Come", translation: "WEB", refs: ["MAT 1-28"], genre: "gospel-narrative", status: "published",
  synopsis: "The promised King is born — Immanuel, God with us. He teaches on a mountain, calls the weary to rest, dies forsaken, rises, and sends his followers to all nations.",
  setting: "Bethlehem, Galilee and Jerusalem.", disclaimer: note("Matthew", "The King Has Come"),
  cast: { narrator: "narrator:trailer", lord: "the-lord@cinema", jesus: "jesus@trailer", peter: "peter@trailer", angel: "support:heavenly" },
  sounds: [...BASE, motif("mus-mat-motif", 60, "Matthew", "0–15 s: regal and expectant, a noble horn melody over soft strings (a King born; Immanuel). 15–30 s: warm and teaching, a gentle melody on oud and strings over a hillside (blessed are the poor in spirit; come to me). 30–45 s: dark and grieving, a slow lament and a single tolling drum (my God, why have you forsaken me?). 45–60 s: triumphant resurrection, full choir and brass rising, ending with confident hope (he has risen; I am with you always).")],
  mix: MIX,
  scenes: [
    opening("Matthew", "Immanuel", "MAT 1-3", "A King born, a voice from heaven.", "small-house", [mus("b1-motif", "mus-mat-motif", -15, { from: "1.3", fadeIn: 2.5, to: "1.4" })], [
      exact("1.3", "MAT 1:23", "[warm, wondering] They shall call his name Immanuel, which is, being interpreted, God with us.", { gap: 0.6 }),
      G("1.4", "MAT 3:17", "[majestic, tender] This is my beloved Son, with whom I am well pleased.", { gap: 1.2 }),
    ]),
    sc("s2", "The mountain", "MAT 5-11", "A King who teaches.", "mountain", [env("b2-hill", "nt-hillside", -24), mus("b2-motif", "mus-mat-motif", -16, { skip: 15, fadeIn: 1.5, to: "2.2" })], [
      L("2.1", "jesus", "MAT 5:3", "[gentle, clear] Blessed are the poor in spirit, for theirs is the Kingdom of Heaven.", { gap: 0.6 }),
      L("2.2", "jesus", "MAT 11:28", "[warm, inviting] Come to me, all you who labor and are heavily burdened, and I will give you rest.", { distance: "close", gap: 1.2 }),
    ]),
    sc("s3", "Who?", "MAT 16", "A question, and an answer.", "open-plain-night", [env("b3-wind", "loc-kt-wind", -27)], [
      L("3.1", "jesus", "MAT 16:15", "[quiet, searching] But who do you say that I am?", { distance: "close", gap: 0.5 }),
      L("3.2", "peter", "MAT 16:16", "[bold, certain] You are the Christ, the Son of the living God.", { gap: 1.2 }),
    ]),
    sc("s4", "The cross", "MAT 27", "Forsaken.", "dry", [mus("b4-motif", "mus-mat-motif", -15, { skip: 30, fadeIn: 1.5, to: "4.1" })], [
      L("4.1", "jesus", "MAT 27:46", "[crying out, anguished] My God, my God, why have you forsaken me?", { distance: "mid", gap: 0.4 }),
      S("4.2", "trailer-boom", "Jesus yielded up his spirit; the earth quaked (27:50–51).", { distance: "near", gain: -3, gap: 0.2 }),
      hush("4.3", 1.4, "Silence after the cross (sound design)."),
    ]),
    sc("s5", "Risen", "MAT 28", "An empty tomb and a commission.", "camp-morning", [mus("b5-motif", "mus-mat-motif", -13, { skip: 45, fadeIn: 1.5, tail: 1.5 })], [
      S("5.1", "nt-stone", "The angel rolled away the stone (28:2).", { distance: "near", gain: -4, seconds: 4.0, gap: 0 }),
      L("5.2", "angel", "MAT 28:6", "[luminous, joyful] He is not here, for he has risen, just like he said.", { at: "5.1.start", offset: 2.0, gap: 0.6 }),
      L("5.3", "jesus", "MAT 28:20", "[warm, sure] Behold, I am with you always, even to the end of the age.", { distance: "close", gap: 1.6 }),
    ]),
    closing("s6", "Matthew", "MAT 1-28", "The King Has Come", "The promised King has come — and he is with us always.", "The book’s closing statement, reflecting Matthew 1:23 and 28:20."),
  ],
};

export const MARK_TRAILER: Episode = {
  id: "MRK-0", kind: "trailer", version: 2, title: "The Servant King", translation: "WEB", refs: ["MRK 1-16"], genre: "gospel-narrative", status: "published",
  synopsis: "The shortest, fastest Gospel: Jesus on the move — healing, calming a storm, asking who he is — then serving to the end, giving his life, and rising.",
  setting: "Galilee and Jerusalem.", disclaimer: note("Mark", "The Servant King"),
  cast: { narrator: "narrator:trailer", jesus: "jesus@trailer", disciples: "support:israel", centurion: "support:centurion", angel: "support:heavenly" },
  sounds: [...BASE, ...JONAH_TRAILER.sounds.filter((s) => s.id === "jon-storm"), motif("mus-mrk-motif", 60, "Mark", "0–15 s: urgent and driving, quick frame drums and rushing strings (immediately; the time is fulfilled). 15–30 s: a storm and a sudden calm, crashing percussion stopping dead into a held, shimmering chord (Peace! Be still!). 30–45 s: humble and solemn, a slow, servant-like melody darkening (to give his life as a ransom). 45–60 s: astonished joy, a bright, rising theme ending abruptly on a hopeful chord (he has risen!).")],
  mix: MIX,
  scenes: [
    opening("Mark", "Good News", "MRK 1", "The time is fulfilled.", "open-plain-night", [mus("b1-motif", "mus-mrk-motif", -15, { from: "1.3", fadeIn: 1.5, to: "1.4" })], [
      exact("1.3", "MRK 1:1", "[urgent, clear] The beginning of the Good News of Jesus Christ, the Son of God.", { gap: 0.3 }),
      L("1.4", "jesus", "MRK 1:15", "[calling] The time is fulfilled, and God’s Kingdom is at hand! Repent, and believe in the Good News.", { gap: 1.0 }),
    ]),
    sc("s2", "The storm", "MRK 4", "Wind and waves obey.", "open-plain-night", [mus("b2-motif", "mus-mrk-motif", -15, { skip: 15, fadeIn: 1, to: "2.3" })], [
      S("2.1", "jon-storm", "A great windstorm arose on the sea (4:37).", { distance: "near", gain: -3, seconds: 4.0, gap: 0 }),
      L("2.2", "jesus", "MRK 4:39", "[commanding, calm] Peace! Be still!", { at: "2.1.end", offset: -0.6, gap: 0 }),
      hush("2.3", 1.2, "The great calm (4:39; sound design)."),
      L("2.4", "disciples", "MRK 4:41", "[awed, whispering] Who then is this, that even the wind and the sea obey him?", { distance: "close", gap: 1.0 }),
    ]),
    sc("s3", "To serve", "MRK 8-10", "A ransom for many.", "dry", [mus("b3-motif", "mus-mrk-motif", -15, { skip: 30, fadeIn: 1.5, to: "3.1" })], [
      L("3.1", "jesus", "MRK 10:45", "[quiet, resolute] For the Son of Man also came not to be served but to serve, and to give his life as a ransom for many.", { distance: "close", gap: 0.6 }),
      S("3.2", "trailer-boom", "Jesus breathed his last (15:37).", { distance: "near", gain: -3, gap: 0.3 }),
      L("3.3", "centurion", "MRK 15:39", "[stunned, low] Truly this man was the Son of God!", { gap: 1.2 }),
    ]),
    sc("s4", "Risen", "MRK 16", "An empty tomb.", "camp-morning", [mus("b4-motif", "mus-mrk-motif", -13, { skip: 45, fadeIn: 1.5, tail: 1.5 })], [
      S("4.1", "nt-stone", "The stone was rolled back (16:4).", { distance: "near", gain: -5, seconds: 3.5, gap: 0 }),
      L("4.2", "angel", "MRK 16:6", "[luminous] Don’t be amazed. You seek Jesus, the Nazarene, who has been crucified. He has risen! He is not here.", { at: "4.1.start", offset: 1.8, gap: 1.6 }),
    ]),
    closing("s5", "Mark", "MRK 1-16", "The Servant King", "The King who came to serve gave his life for many.", "The book’s closing statement, reflecting Mark 10:45."),
  ],
};

export const LUKE_TRAILER: Episode = {
  id: "LUK-0", kind: "trailer", version: 2, title: "To Seek and to Save", translation: "WEB", refs: ["LUK 1-24"], genre: "gospel-narrative", status: "published",
  synopsis: "A young woman says yes, angels sing to shepherds, and a Savior welcomes the poor, the lost and the dying — then walks beside two grieving friends on the road.",
  setting: "Nazareth, Bethlehem, Galilee, Jerusalem and the road to Emmaus.", disclaimer: note("Luke", "To Seek and to Save"),
  cast: { narrator: "narrator:trailer", mary: "mary@trailer", angel: "support:heavenly", host: "support:women-singers", jesus: "jesus@trailer", thief: "support:thief" },
  sounds: [...BASE, motif("mus-luk-motif", 60, "Luke", "0–15 s: tender and luminous, a soft lullaby on harp and flute (Mary's yes; a child in a manger). 15–30 s: joyful and heavenly, a radiant choir over strings (glory to God in the highest). 30–45 s: compassionate and warm, a father's homecoming melody, then a hush of sorrow (the lost son; Father, forgive them). 45–60 s: a burning, hopeful dawn, strings warming into a glowing close (weren't our hearts burning within us?).")],
  mix: MIX,
  scenes: [
    opening("Luke", "Yes", "LUK 1-2", "A young woman, and a Savior born.", "small-house", [mus("b1-motif", "mus-luk-motif", -15, { from: "1.3", fadeIn: 2.5, to: "1.4" })], [
      L("1.3", "mary", "LUK 1:38", "[young, trusting] Behold, the servant of the Lord; let it be done to me according to your word.", { distance: "close", gap: 0.6 }),
      L("1.4", "angel", "LUK 2:10-11", "[luminous, joyful] Don’t be afraid, for behold, I bring you good news of great joy which will be to all the people. For there is born to you today, in David’s city, a Savior, who is Christ the Lord.", { space: "open-plain-night", gap: 0.4 }),
      L("1.5", "host", "LUK 2:14", "[singing, radiant] Glory to God in the highest, on earth peace, good will toward men.", { distance: "mid", space: "heavenly", gap: 1.2 }),
    ]),
    sc("s2", "The lost", "LUK 15-19", "A father running, a Savior seeking.", "camp-morning", [mus("b2-motif", "mus-luk-motif", -16, { skip: 30, fadeIn: 1.5, to: "2.2" })], [
      L("2.1", "jesus", "LUK 15:24", "[joyful, moved] for this, my son, was dead and is alive again. He was lost and is found.", { gap: 0.6 }),
      L("2.2", "jesus", "LUK 19:10", "[warm, sure] For the Son of Man came to seek and to save that which was lost.", { distance: "close", gap: 1.2 }),
    ]),
    sc("s3", "The cross", "LUK 23", "Forgiveness, and a promise.", "dry", [env("b3-wind", "loc-kt-wind", -25)], [
      L("3.1", "jesus", "LUK 23:34", "[broken, tender] Father, forgive them, for they don’t know what they are doing.", { distance: "mid", gap: 0.6 }),
      L("3.2", "thief", "LUK 23:42", "[weak, pleading] Lord, remember me when you come into your Kingdom.", { distance: "close", gap: 0.4 }),
      L("3.3", "jesus", "LUK 23:43", "[gentle, sure] Assuredly I tell you, today you will be with me in Paradise.", { distance: "close", gap: 1.2 }),
    ]),
    sc("s4", "The road", "LUK 24", "Burning hearts.", "camp-morning", [env("b4-steps", "loc-kt-steps", -20, { to: "4.1" }), mus("b4-motif", "mus-luk-motif", -13, { skip: 45, fadeIn: 1.5, tail: 1.5 })], [
      exact("4.1", "LUK 24:32", "[wondering, warm] Weren’t our hearts burning within us while he spoke to us along the way, and while he opened the Scriptures to us?", { gap: 1.6 }),
    ]),
    closing("s5", "Luke", "LUK 1-24", "To Seek and to Save", "No one is too lost for the Savior who came looking.", "The book’s closing statement, reflecting Luke 15 and 19:10."),
  ],
};

export const JOHN_TRAILER: Episode = {
  id: "JHN-0", kind: "trailer", version: 2, title: "The Word Became Flesh", translation: "WEB", refs: ["JHN 1-21"], genre: "gospel-narrative", status: "published",
  synopsis: "In the beginning was the Word. He became flesh, called himself bread, light, shepherd, resurrection — called a dead friend out of a tomb, finished his work, and called Mary by name.",
  setting: "Galilee, Bethany and Jerusalem.", disclaimer: note("John", "The Word Became Flesh"),
  cast: { narrator: "narrator:trailer", jesus: "jesus@trailer", mary: "mary-magdalene@trailer", thomas: "thomas@trailer" },
  sounds: [...BASE, motif("mus-jhn-motif", 60, "John", "0–15 s: cosmic and serene, a vast, slow opening like light breaking into darkness (in the beginning was the Word). 15–30 s: a warm, recurring melody stated again and again with growing glory (I am the bread of life, the light, the shepherd, the resurrection). 30–45 s: hushed and sacrificial, strings thinning to a single sustained note (it is finished). 45–60 s: an intimate dawn, a tender melody blossoming into worship (Mary; my Lord and my God).")],
  mix: MIX,
  scenes: [
    opening("John", "The Word", "JHN 1", "Light in the darkness.", "heavenly", [mus("b1-motif", "mus-jhn-motif", -15, { from: "1.3", fadeIn: 3, to: "1.4" })], [
      exact("1.3", "JHN 1:1", "[slow, cosmic] In the beginning was the Word, and the Word was with God, and the Word was God.", { gap: 0.8 }),
      exact("1.4", "JHN 1:14", "[warm, wondering] The Word became flesh and lived among us.", { gap: 1.2 }),
    ]),
    sc("s2", "I am", "JHN 6-14", "Who he says he is.", "palace-hall", [mus("b2-motif", "mus-jhn-motif", -15, { skip: 15, fadeIn: 1.5, to: "2.5" })], [
      L("2.1", "jesus", "JHN 6:35", "[warm, clear] I am the bread of life.", { gap: 0.4 }),
      L("2.2", "jesus", "JHN 8:12", "[ringing] I am the light of the world.", { gap: 0.4 }),
      L("2.3", "jesus", "JHN 10:11", "[tender] I am the good shepherd. The good shepherd lays down his life for the sheep.", { gap: 0.4 }),
      L("2.4", "jesus", "JHN 11:25", "[strong, close] I am the resurrection and the life.", { distance: "close", gap: 0.6 }),
      L("2.5", "jesus", "JHN 11:43", "[crying out] Lazarus, come out!", { space: "wall-exterior", gap: 1.2 }),
    ]),
    sc("s3", "Finished", "JHN 19", "The cross.", "dry", [mus("b3-motif", "mus-jhn-motif", -16, { skip: 30, fadeIn: 1.5, to: "3.1" })], [
      L("3.1", "jesus", "JHN 19:30", "[quiet, complete] It is finished!", { distance: "close", gap: 0.4 }),
      hush("3.2", 1.6, "Silence after the cross (sound design)."),
    ]),
    sc("s4", "Morning", "JHN 20", "A name spoken in a garden.", "camp-morning", [mus("b4-motif", "mus-jhn-motif", -13, { skip: 45, fadeIn: 1.5, tail: 1.5 })], [
      L("4.1", "jesus", "JHN 20:16", "[gentle] Mary.", { distance: "close", gap: 0.4 }),
      L("4.2", "mary", "JHN 20:16", "[tearful, overjoyed] Rabboni!", { distance: "close", gap: 0.8 }),
      L("4.3", "thomas", "JHN 20:28", "[overwhelmed] My Lord and my God!", { gap: 0.6 }),
      exact("4.4", "JHN 20:31", "[warm, deliberate] but these are written that you may believe that Jesus is the Christ, the Son of God, and that believing you may have life in his name.", { gap: 1.6 }),
    ]),
    closing("s5", "John", "JHN 1-21", "The Word Became Flesh", "Believe, and have life in his name.", "The book’s closing statement, reflecting John 20:31."),
  ],
};

export const ACTS_TRAILER: Episode = {
  id: "ACT-0", kind: "trailer", version: 2, title: "To the Ends of the Earth", translation: "WEB", refs: ["ACT 1-28"], genre: "historical-narrative", status: "published",
  synopsis: "Wind and fire in Jerusalem, a lame man walking, a martyr who sees heaven open, an enemy blinded by light — and the good news carried to the ends of the earth.",
  setting: "Jerusalem, Damascus, Philippi and Rome.", disclaimer: note("Acts", "To the Ends of the Earth"),
  cast: { narrator: "narrator:trailer", jesus: "jesus@trailer", peter: "peter@trailer", stephen: "stephen@trailer", saul: "paul@trailer" },
  sounds: [...BASE, motif("mus-act-motif", 60, "Acts", "0–15 s: expectant, then a rushing wind of strings and choir (you will receive power; Pentecost). 15–30 s: bold and joyful, driving frame drums and a confident melody (in the name of Jesus, get up and walk). 30–45 s: blinding and dramatic, a sudden bright swell then a hush (Saul, Saul, why do you persecute me?). 45–60 s: an outward journey, a sea-wide, adventurous theme rising to a bold, open close (to the ends of the earth)."), fx("act-wind", "A sudden roaring sound like a mighty rushing wind filling a house, flames flickering and crackling overhead, then many voices beginning to speak at once without clear words. No music."), fx("act-quake", "Midnight in a stone prison: a great earthquake rumbling, walls shaking, iron doors bursting open and chains falling to the floor. No voices, no music.")],
  mix: MIX,
  scenes: [
    opening("Acts", "Power", "ACT 1-2", "A promise, and wind and fire.", "palace-hall", [mus("b1-motif", "mus-act-motif", -15, { from: "1.3", fadeIn: 2, to: "1.5" })], [
      L("1.3", "jesus", "ACT 1:8", "[warm, commissioning] But you will receive power when the Holy Spirit has come upon you. You will be witnesses to me in Jerusalem, in all Judea and Samaria, and to the uttermost parts of the earth.", { gap: 0.4 }),
      S("1.4", "act-wind", "A sound like the rushing of a mighty wind, and tongues like fire (2:2–3).", { distance: "near", gain: -3, seconds: 5.0, gap: 0 }),
      exact("1.5", "ACT 2:4", "[awed, rising] They were all filled with the Holy Spirit and began to speak with other languages,", { at: "1.4.start", offset: 2.4, gap: 1.0 }),
    ]),
    sc("s2", "Boldness", "ACT 3-7", "A lame man walks; a martyr sees heaven.", "city-street-stone", [mus("b2-motif", "mus-act-motif", -15, { skip: 15, fadeIn: 1.5, to: "2.3" })], [
      L("2.1", "peter", "ACT 3:6", "[bold, warm] I have no silver or gold, but what I have, that I give you. In the name of Jesus Christ of Nazareth, get up and walk!", { gap: 0.4 }),
      L("2.2", "peter", "ACT 4:20", "[defiant] for we can’t help telling the things which we saw and heard.", { gap: 0.6 }),
      L("2.3", "stephen", "ACT 7:56", "[radiant, dying] Behold, I see the heavens opened and the Son of Man standing at the right hand of God!", { gap: 1.0 }),
    ]),
    sc("s3", "Damascus", "ACT 9", "A light from the sky.", "open-plain-night", [mus("b3-motif", "mus-act-motif", -14, { skip: 30, fadeIn: 1, to: "3.3" })], [
      S("3.1", "trailer-riser", "A light from the sky shone around him (9:3).", { distance: "near", gain: -4, gap: 0 }),
      L("3.2", "jesus", "ACT 9:4", "[immense, sorrowful] Saul, Saul, why do you persecute me?", { space: "heavenly", gap: 0.4 }),
      L("3.3", "saul", "ACT 9:5", "[trembling] Who are you, Lord?", { distance: "close", gap: 0.3 }),
      L("3.4", "jesus", "ACT 9:5", "[grave, close] I am Jesus, whom you are persecuting.", { space: "heavenly", gap: 1.0 }),
    ]),
    sc("s4", "The ends of the earth", "ACT 16-28", "A prison at midnight, and Rome.", "small-house", [mus("b4-motif", "mus-act-motif", -13, { skip: 45, fadeIn: 1.5, tail: 1.5 })], [
      S("4.1", "act-quake", "A great earthquake; all the doors were opened (16:26).", { distance: "near", gain: -3, seconds: 4.0, gap: 0.4 }),
      L("4.2", "saul", "ACT 16:31", "[urgent, kind] Believe in the Lord Jesus Christ, and you will be saved, you and your household.", { gap: 0.6 }),
      exact("4.3", "ACT 28:31", "[ringing, open] with all boldness, without hindrance.", { gap: 1.6 }),
    ]),
    closing("s5", "Acts", "ACT 1-28", "To the Ends of the Earth", "Nothing can stop the good news of Jesus.", "The book’s closing statement, reflecting Acts 1:8 and 28:31."),
  ],
};
