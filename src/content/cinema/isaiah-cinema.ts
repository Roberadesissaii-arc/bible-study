// Bible Cinema — Isaiah 41–45 (v1, 30 Nov 2026; owner: "generate Bible Cinema for chapter like 41 to 45"). Generated
// by .data/cinema/tools/gen.py from plan_isa.py and the WEB text: every verse word for word. George narrates; the LORD
// speaks his own words with the divine treatment; the idol makers and the nations speak their quoted words.
import type { Episode, Sound } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_SOUNDS } from "./job";
import { TRAILER_FX } from "./trailer-sounds";
import { HOSEA_SOUNDS } from "./hosea";
import { KIT_LOCAL } from "./trailer-kit";
import { SAMUEL1_EPISODES } from "./samuel1-cinema";
import { SAMUEL2_EPISODES } from "./samuel2-cinema";
import { KINGS1_EPISODES } from "./kings1-cinema";
import { GENESIS_EPISODES } from "./genesis-cinema";
import { GENESIS_TRAILER } from "./genesis-trailer";
import { JOB_TRAILER } from "./job-trailer";
import { EXODUS_TRAILER } from "./exodus-trailer";
import { ISAIAH_TRAILER } from "./isaiah-trailer";
import { REVELATION_TRAILER } from "./letters3-trailers";
import { NEHEMIAH_TRAILER } from "./nehemiah-trailer";
import { PSALMS_TRAILER } from "./psalms-trailer";
import { JEREMIAH_TRAILER } from "./jeremiah-trailer";

const NEW: Sound[] = [
];
const POOL: Sound[] = [...NEW, ...DANIEL_SOUNDS, ...JOB_SOUNDS, ...TRAILER_FX, ...HOSEA_SOUNDS, ...KIT_LOCAL, ...[GENESIS_TRAILER, JOB_TRAILER, EXODUS_TRAILER, ISAIAH_TRAILER, REVELATION_TRAILER, NEHEMIAH_TRAILER, PSALMS_TRAILER, JEREMIAH_TRAILER].flatMap((e) => e.sounds), ...SAMUEL1_EPISODES.flatMap((e) => e.sounds), ...SAMUEL2_EPISODES.flatMap((e) => e.sounds), ...KINGS1_EPISODES.flatMap((e) => e.sounds), ...GENESIS_EPISODES.flatMap((e) => e.sounds)];
const pick = (ids: string[]): Sound[] => ids.map((id) => { const s = POOL.find((x) => x.id === id); if (!s) throw new Error(`Bible Cinema: unknown sound ${id}`); return s; });

export const SISA_41: Episode = {
 "id": "ISA-41",
 "version": 1,
 "title": "Do Not Be Afraid",
 "translation": "WEB",
 "refs": [
  "ISA 41:1-29"
 ],
 "genre": "historical-narrative",
 "status": "script-approved",
 "synopsis": "The LORD calls the islands to court: who raised up the conqueror from the east? The idol makers encourage one another, but Israel, the servant, need not fear: “I will help you.” Let the idols announce what is to come, if they can.",
 "setting": "A great court of the nations before the LORD.",
 "disclaimer": "Do Not Be Afraid is a dramatized adaptation inspired by Isaiah chapter 41. It is not a word-for-word reading of the Bible.",
 "sounds": pick(["hos-wilderness", "job-court", "jos-river", "mus-hos-hope", "mus-isa-motif", "mus-job-court", "mus-psa-motif", "sam-forge", "sng-spring"]),
 "cast": {
  "narrator": "narrator:george",
  "idol": "support:idol-maker",
  "lord": "the-lord@cinema"
 },
 "mix": {
  "duckMusic": 9,
  "duckEnvironment": 9,
  "musicGain": 9,
  "environmentGain": 5,
  "duckSfx": 8
 },
 "scenes": [
  {
   "id": "s1",
   "title": "The islands summoned",
   "ref": "ISA 41:1-7",
   "purpose": "The nations are called to court; the craftsmen hurry to make their idols.",
   "preset": "heavenly",
   "beds": [
    {
     "id": "b1-mus",
     "layer": "music",
     "sound": "mus-isa-motif",
     "gain": -18,
     "fadeIn": 3,
     "fadeOut": 3,
     "duck": true,
     "lead": 1.0
    },
    {
     "id": "b1-env",
     "layer": "environment",
     "sound": "job-court",
     "gain": -14,
     "lead": 0.5,
     "fadeIn": 1.5,
     "fadeOut": 1.5,
     "duck": true,
     "loop": true
    }
   ],
   "beats": [
    {
     "id": "1.0",
     "kind": "narration",
     "who": "narrator",
     "text": "[warm, inviting] Do Not Be Afraid. A dramatized adaptation, inspired by Isaiah chapter forty-one.",
     "cls": "dramatized",
     "why": "Required disclaimer, read as the title in a full voice, not whispered (owner, 29 Nov 2026).",
     "gap": 1.6
    },
    {
     "id": "1.1",
     "kind": "line",
     "who": "lord",
     "text": "[majestic, summoning] Keep silent before me, islands, and let the peoples renew their strength. Let them come near, then let them speak. Let’s meet together for judgment. Who has raised up one from the east? Who called him to his feet in righteousness? He hands over nations to him and makes him rule over kings. He gives them like the dust to his sword, like the driven stubble to his bow.",
     "cls": "scripture-exact",
     "ref": "ISA 41:1-2",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.7
    },
    {
     "id": "1.2",
     "kind": "line",
     "who": "lord",
     "text": "[majestic, summoning] He pursues them and passes by safely, even by a way that he had not gone with his feet. Who has worked and done it, calling the generations from the beginning? I, the LORD, the first, and with the last, I am he.",
     "cls": "scripture-exact",
     "ref": "ISA 41:3-4",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.5
    },
    {
     "id": "1.3",
     "kind": "narration",
     "who": "narrator",
     "text": "The islands have seen, and fear. The ends of the earth tremble. They approach, and come. Everyone helps his neighbor. They say to their brothers,",
     "cls": "scripture-exact",
     "ref": "ISA 41:5-6",
     "gap": 0.5
    },
    {
     "id": "1.4",
     "kind": "line",
     "who": "idol",
     "text": "[eager, encouraging] Be strong!",
     "cls": "scripture-exact",
     "ref": "ISA 41:6",
     "distance": "near",
     "gap": 0.5
    },
    {
     "id": "1.5",
     "kind": "narration",
     "who": "narrator",
     "text": "So the carpenter encourages the goldsmith. He who smooths with the hammer encourages him who strikes the anvil,",
     "cls": "scripture-exact",
     "ref": "ISA 41:7",
     "gap": 0.5
    },
    {
     "id": "1.fx1",
     "kind": "sfx",
     "sound": "sam-forge",
     "cls": "action-interpreted",
     "why": "The craftsman encourages the goldsmith; he who smooths with the hammer him who strikes the anvil (41:7).",
     "distance": "near",
     "gain": -4,
     "seconds": 5.0,
     "at": "1.5.start",
     "offset": 1.0
    },
    {
     "id": "1.6",
     "kind": "line",
     "who": "idol",
     "text": "[satisfied] It is good;",
     "cls": "scripture-exact",
     "ref": "ISA 41:7",
     "distance": "near",
     "gap": 0.5
    },
    {
     "id": "1.7",
     "kind": "narration",
     "who": "narrator",
     "text": "and he fastens it with nails, that it might not totter.",
     "cls": "scripture-exact",
     "ref": "ISA 41:7",
     "gap": 1.4
    }
   ]
  },
  {
   "id": "s2",
   "title": "My servant, whom I have chosen",
   "ref": "ISA 41:8-16",
   "purpose": "Israel, the offspring of Abraham, held by the LORD's right hand.",
   "preset": "camp-morning",
   "beds": [
    {
     "id": "b2-mus",
     "layer": "music",
     "sound": "mus-hos-hope",
     "gain": -18,
     "fadeIn": 3,
     "fadeOut": 3,
     "duck": true,
     "from": "2.2"
    },
    {
     "id": "b2-env",
     "layer": "environment",
     "sound": "hos-wilderness",
     "gain": -15,
     "lead": 0.5,
     "fadeIn": 1.5,
     "fadeOut": 1.5,
     "duck": true,
     "loop": true
    }
   ],
   "beats": [
    {
     "id": "2.1",
     "kind": "line",
     "who": "lord",
     "text": "[tender, warm] But you, Israel, my servant, Jacob whom I have chosen, the offspring of Abraham my friend, you whom I have taken hold of from the ends of the earth, and called from its corners, and said to you, ‘You are my servant. I have chosen you and have not cast you away.’",
     "cls": "scripture-exact",
     "ref": "ISA 41:8-9",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.7
    },
    {
     "id": "2.2",
     "kind": "line",
     "who": "lord",
     "text": "[tender, warm] Don’t you be afraid, for I am with you. Don’t be dismayed, for I am your God. I will strengthen you. Yes, I will help you. Yes, I will uphold you with the right hand of my righteousness. Behold, all those who are incensed against you will be disappointed and confounded. Those who strive with you will be like nothing, and shall perish.",
     "cls": "scripture-exact",
     "ref": "ISA 41:10-11",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.7
    },
    {
     "id": "2.3",
     "kind": "line",
     "who": "lord",
     "text": "[tender, warm] You will seek them, and won’t find them, even those who contend with you. Those who war against you will be as nothing, as a nonexistent thing. For I, the LORD your God, will hold your right hand, saying to you, ‘Don’t be afraid. I will help you.’ Don’t be afraid, you worm Jacob, and you men of Israel. I will help you,",
     "cls": "scripture-exact",
     "ref": "ISA 41:12-14",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.5
    },
    {
     "id": "2.4",
     "kind": "narration",
     "who": "narrator",
     "text": "says the LORD.",
     "cls": "scripture-exact",
     "ref": "ISA 41:14",
     "gap": 0.5
    },
    {
     "id": "2.5",
     "kind": "line",
     "who": "lord",
     "text": "[tender, reassuring] Your Redeemer is the Holy One of Israel. Behold, I have made you into a new sharp threshing instrument with teeth. You will thresh the mountains, and beat them small, and will make the hills like chaff. You will winnow them, and the wind will carry them away, and the whirlwind will scatter them. You will rejoice in the LORD. You will glory in the Holy One of Israel.",
     "cls": "scripture-exact",
     "ref": "ISA 41:14-16",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 1.4
    }
   ]
  },
  {
   "id": "s3",
   "title": "Rivers on the bare heights",
   "ref": "ISA 41:17-20",
   "purpose": "Water in the desert, trees in the wilderness.",
   "preset": "camp-morning",
   "beds": [
    {
     "id": "b3-mus",
     "layer": "music",
     "sound": "mus-psa-motif",
     "gain": -18,
     "fadeIn": 3,
     "fadeOut": 3,
     "duck": true,
     "from": "3.2"
    },
    {
     "id": "b3-env",
     "layer": "environment",
     "sound": "hos-wilderness",
     "gain": -15,
     "lead": 0.5,
     "fadeIn": 1.5,
     "fadeOut": 1.5,
     "duck": true,
     "loop": true,
     "from": "3.1",
     "to": "3.1"
    },
    {
     "id": "b3-env2",
     "layer": "environment",
     "sound": "sng-spring",
     "gain": -14,
     "lead": 0.5,
     "fadeIn": 1.5,
     "fadeOut": 1.5,
     "duck": true,
     "loop": true,
     "from": "3.2"
    }
   ],
   "beats": [
    {
     "id": "3.1",
     "kind": "line",
     "who": "lord",
     "text": "[tender, reassuring] The poor and needy seek water, and there is none. Their tongue fails for thirst. I, the LORD, will answer them. I, the God of Israel, will not forsake them.",
     "cls": "scripture-exact",
     "ref": "ISA 41:17",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.7
    },
    {
     "id": "3.2",
     "kind": "line",
     "who": "lord",
     "text": "[tender, reassuring] I will open rivers on the bare heights, and springs in the middle of the valleys. I will make the wilderness a pool of water, and the dry land springs of water. I will put cedar, acacia, myrtle, and oil trees in the wilderness. I will set cypress trees, pine, and box trees together in the desert;",
     "cls": "scripture-exact",
     "ref": "ISA 41:18-19",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.7
    },
    {
     "id": "3.fx1",
     "kind": "sfx",
     "sound": "jos-river",
     "cls": "action-interpreted",
     "why": "I will open rivers on the bare heights, and springs in the middle of the valleys (41:18).",
     "distance": "near",
     "gain": -5,
     "seconds": 6.0,
     "at": "3.2.start",
     "offset": 1.0
    },
    {
     "id": "3.3",
     "kind": "line",
     "who": "lord",
     "text": "[tender, reassuring] that they may see, know, consider, and understand together, that the LORD’s hand has done this, and the Holy One of Israel has created it.",
     "cls": "scripture-exact",
     "ref": "ISA 41:20",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 1.4
    }
   ]
  },
  {
   "id": "s4",
   "title": "Bring out your reasons",
   "ref": "ISA 41:21-29",
   "purpose": "The idols are challenged to tell the future, and they are nothing.",
   "preset": "heavenly",
   "beds": [
    {
     "id": "b4-mus",
     "layer": "music",
     "sound": "mus-job-court",
     "gain": -18,
     "fadeIn": 3,
     "fadeOut": 4,
     "duck": true,
     "tail": 3,
     "from": "4.2"
    },
    {
     "id": "b4-env",
     "layer": "environment",
     "sound": "job-court",
     "gain": -14,
     "lead": 0.5,
     "fadeIn": 1.5,
     "fadeOut": 1.5,
     "duck": true,
     "loop": true
    }
   ],
   "beats": [
    {
     "id": "4.1",
     "kind": "line",
     "who": "lord",
     "text": "[tender, reassuring] Produce your cause,",
     "cls": "scripture-exact",
     "ref": "ISA 41:21",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.5
    },
    {
     "id": "4.2",
     "kind": "narration",
     "who": "narrator",
     "text": "says the LORD.",
     "cls": "scripture-exact",
     "ref": "ISA 41:21",
     "gap": 0.5
    },
    {
     "id": "4.3",
     "kind": "line",
     "who": "lord",
     "text": "[challenging] Bring out your strong reasons!",
     "cls": "scripture-exact",
     "ref": "ISA 41:21",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.5
    },
    {
     "id": "4.4",
     "kind": "narration",
     "who": "narrator",
     "text": "says the King of Jacob.",
     "cls": "scripture-exact",
     "ref": "ISA 41:21",
     "gap": 0.5
    },
    {
     "id": "4.5",
     "kind": "line",
     "who": "lord",
     "text": "[challenging, scornful] Let them announce and declare to us what will happen! Declare the former things, what they are, that we may consider them, and know the latter end of them; or show us things to come. Declare the things that are to come hereafter, that we may know that you are gods. Yes, do good, or do evil, that we may be dismayed, and see it together.",
     "cls": "scripture-exact",
     "ref": "ISA 41:22-23",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.7
    },
    {
     "id": "4.6",
     "kind": "line",
     "who": "lord",
     "text": "[challenging, scornful] Behold, you are nothing, and your work is nothing. He who chooses you is an abomination. I have raised up one from the north, and he has come, from the rising of the sun, one who calls on my name, and he shall come on rulers as on mortar, and as the potter treads clay.",
     "cls": "scripture-exact",
     "ref": "ISA 41:24-25",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.7
    },
    {
     "id": "4.7",
     "kind": "line",
     "who": "lord",
     "text": "[challenging, scornful] Who has declared it from the beginning, that we may know? and before, that we may say, ‘He is right’? Surely, there is no one who declares. Surely, there is no one who shows. Surely, there is no one who hears your words. I am the first to say to Zion, ‘Behold, look at them;’ and I will give one who brings good news to Jerusalem.",
     "cls": "scripture-exact",
     "ref": "ISA 41:26-27",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.7
    },
    {
     "id": "4.8",
     "kind": "line",
     "who": "lord",
     "text": "[challenging, scornful] When I look, there is no man, even among them there is no counselor who, when I ask, can answer a word. Behold, all of their deeds are vanity and nothing. Their molten images are wind and confusion.",
     "cls": "scripture-exact",
     "ref": "ISA 41:28-29",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 3.0
    }
   ]
  }
 ]
};

export const SISA_42: Episode = {
 "id": "ISA-42",
 "version": 1,
 "title": "My Servant",
 "translation": "WEB",
 "refs": [
  "ISA 42:1-25"
 ],
 "genre": "historical-narrative",
 "status": "script-approved",
 "synopsis": "Behold the servant in whom the LORD delights: he will not break a bruised reed, and he brings justice to the nations. Sing a new song! The LORD goes out like a mighty man, and leads the blind by a way they do not know.",
 "setting": "Before the nations, from the ends of the earth to the desert cities.",
 "disclaimer": "My Servant is a dramatized adaptation inspired by Isaiah chapter 42. It is not a word-for-word reading of the Bible.",
 "sounds": pick(["hos-wilderness", "job-thunder", "job-wind", "mus-hos-hope", "mus-hos-judgment", "mus-isa-motif", "mus-job-whirlwind", "sng-spring"]),
 "cast": {
  "narrator": "narrator:george",
  "lord": "the-lord@cinema"
 },
 "mix": {
  "duckMusic": 9,
  "duckEnvironment": 9,
  "musicGain": 9,
  "environmentGain": 5,
  "duckSfx": 8
 },
 "scenes": [
  {
   "id": "s1",
   "title": "Behold, my servant",
   "ref": "ISA 42:1-9",
   "purpose": "A bruised reed he will not break; a light for the nations.",
   "preset": "camp-morning",
   "beds": [
    {
     "id": "b1-mus",
     "layer": "music",
     "sound": "mus-isa-motif",
     "gain": -18,
     "fadeIn": 3,
     "fadeOut": 3,
     "duck": true,
     "skip": 15,
     "lead": 1.0
    },
    {
     "id": "b1-env",
     "layer": "environment",
     "sound": "sng-spring",
     "gain": -15,
     "lead": 0.5,
     "fadeIn": 1.5,
     "fadeOut": 1.5,
     "duck": true,
     "loop": true
    }
   ],
   "beats": [
    {
     "id": "1.0",
     "kind": "narration",
     "who": "narrator",
     "text": "[warm, inviting] My Servant. A dramatized adaptation, inspired by Isaiah chapter forty-two.",
     "cls": "dramatized",
     "why": "Required disclaimer, read as the title in a full voice, not whispered (owner, 29 Nov 2026).",
     "gap": 1.6
    },
    {
     "id": "1.1",
     "kind": "line",
     "who": "lord",
     "text": "[warm, presenting] Behold, my servant, whom I uphold, my chosen, in whom my soul delights: I have put my Spirit on him. He will bring justice to the nations. He will not shout, nor raise his voice, nor cause it to be heard in the street. He won’t break a bruised reed. He won’t quench a dimly burning wick. He will faithfully bring justice.",
     "cls": "scripture-exact",
     "ref": "ISA 42:1-3",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.7
    },
    {
     "id": "1.2",
     "kind": "line",
     "who": "lord",
     "text": "[warm, presenting] He will not fail nor be discouraged, until he has set justice on the earth, and the islands wait for his law.",
     "cls": "scripture-exact",
     "ref": "ISA 42:4",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.5
    },
    {
     "id": "1.3",
     "kind": "narration",
     "who": "narrator",
     "text": "God the LORD, he who created the heavens and stretched them out, he who spread out the earth and that which comes out of it, he who gives breath to its people and spirit to those who walk in it,",
     "cls": "scripture-exact",
     "ref": "ISA 42:5",
     "gap": 0.5
    },
    {
     "id": "1.4",
     "kind": "line",
     "who": "lord",
     "text": "[solemn, commissioning] I, the LORD, have called you in righteousness. I will hold your hand. I will keep you, and make you a covenant for the people, as a light for the nations, to open the blind eyes, to bring the prisoners out of the dungeon, and those who sit in darkness out of the prison. I am the LORD. That is my name. I will not give my glory to another, nor my praise to engraved images.",
     "cls": "scripture-exact",
     "ref": "ISA 42:6-8",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.7
    },
    {
     "id": "1.5",
     "kind": "line",
     "who": "lord",
     "text": "[solemn, commissioning] Behold, the former things have happened and I declare new things. I tell you about them before they come up.",
     "cls": "scripture-exact",
     "ref": "ISA 42:9",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 1.4
    }
   ]
  },
  {
   "id": "s2",
   "title": "A new song",
   "ref": "ISA 42:10-13",
   "purpose": "The ends of the earth sing; the LORD goes out like a mighty man.",
   "preset": "mountain",
   "beds": [
    {
     "id": "b2-mus",
     "layer": "music",
     "sound": "mus-hos-hope",
     "gain": -18,
     "fadeIn": 3,
     "fadeOut": 3,
     "duck": true,
     "from": "2.2"
    },
    {
     "id": "b2-env",
     "layer": "environment",
     "sound": "job-wind",
     "gain": -15,
     "lead": 0.5,
     "fadeIn": 1.5,
     "fadeOut": 1.5,
     "duck": true,
     "loop": true
    }
   ],
   "beats": [
    {
     "id": "2.1",
     "kind": "narration",
     "who": "narrator",
     "text": "[warm] Sing to the LORD a new song, and his praise from the end of the earth, you who go down to the sea, and all that is therein, the islands and their inhabitants. Let the wilderness and its cities raise their voices, with the villages that Kedar inhabits. Let the inhabitants of Sela sing. Let them shout from the top of the mountains! Let them give glory to the LORD, and declare his praise in the islands.",
     "cls": "scripture-exact",
     "ref": "ISA 42:10-12",
     "gap": 0.7
    },
    {
     "id": "2.2",
     "kind": "narration",
     "who": "narrator",
     "text": "The LORD will go out like a mighty man. He will stir up zeal like a man of war. He will raise a war cry. Yes, he will shout aloud. He will triumph over his enemies.",
     "cls": "scripture-exact",
     "ref": "ISA 42:13",
     "gap": 1.4
    },
    {
     "id": "2.fx1",
     "kind": "sfx",
     "sound": "job-thunder",
     "cls": "action-interpreted",
     "why": "The LORD will go out like a mighty man… He will shout, yes, he will roar (42:13).",
     "distance": "near",
     "gain": -5,
     "seconds": 5.0,
     "at": "2.2.start",
     "offset": 1.0
    }
   ]
  },
  {
   "id": "s3",
   "title": "Like a woman in labor",
   "ref": "ISA 42:14-17",
   "purpose": "Silent a long time, now the LORD cries out and makes the dark places light.",
   "preset": "open-plain-night",
   "beds": [
    {
     "id": "b3-mus",
     "layer": "music",
     "sound": "mus-job-whirlwind",
     "gain": -18,
     "fadeIn": 3,
     "fadeOut": 3,
     "duck": true,
     "from": "3.2"
    },
    {
     "id": "b3-env",
     "layer": "environment",
     "sound": "job-wind",
     "gain": -14,
     "lead": 0.5,
     "fadeIn": 1.5,
     "fadeOut": 1.5,
     "duck": true,
     "loop": true
    }
   ],
   "beats": [
    {
     "id": "3.1",
     "kind": "line",
     "who": "lord",
     "text": "[intense, building] I have been silent a long time. I have been quiet and restrained myself. Now I will cry out like a travailing woman. I will both gasp and pant. I will destroy mountains and hills, and dry up all their herbs. I will make the rivers islands, and will dry up the pools.",
     "cls": "scripture-exact",
     "ref": "ISA 42:14-15",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.7
    },
    {
     "id": "3.2",
     "kind": "line",
     "who": "lord",
     "text": "[intense, building] I will bring the blind by a way that they don’t know. I will lead them in paths that they don’t know. I will make darkness light before them, and crooked places straight. I will do these things, and I will not forsake them. Those who trust in engraved images, who tell molten images, ‘You are our gods,’ will be turned back. They will be utterly disappointed.",
     "cls": "scripture-exact",
     "ref": "ISA 42:16-17",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 1.4
    }
   ]
  },
  {
   "id": "s4",
   "title": "Hear, you deaf",
   "ref": "ISA 42:18-25",
   "purpose": "A people robbed and plundered, because they would not walk in his ways.",
   "preset": "city-street-stone",
   "beds": [
    {
     "id": "b4-mus",
     "layer": "music",
     "sound": "mus-hos-judgment",
     "gain": -18,
     "fadeIn": 3,
     "fadeOut": 4,
     "duck": true,
     "tail": 3,
     "from": "4.2"
    },
    {
     "id": "b4-env",
     "layer": "environment",
     "sound": "hos-wilderness",
     "gain": -14,
     "lead": 0.5,
     "fadeIn": 1.5,
     "fadeOut": 1.5,
     "duck": true,
     "loop": true
    }
   ],
   "beats": [
    {
     "id": "4.1",
     "kind": "line",
     "who": "lord",
     "text": "[intense, building] Hear, you deaf, and look, you blind, that you may see. Who is blind, but my servant? Or who is as deaf as my messenger whom I send? Who is as blind as he who is at peace, and as blind as the LORD’s servant? You see many things, but don’t observe. His ears are open, but he doesn’t listen. It pleased the LORD, for his righteousness’ sake, to magnify the law and make it honorable.",
     "cls": "scripture-exact",
     "ref": "ISA 42:18-21",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.7
    },
    {
     "id": "4.2",
     "kind": "line",
     "who": "lord",
     "text": "[intense, building] But this is a robbed and plundered people. All of them are snared in holes, and they are hidden in prisons. They have become captives, and no one delivers, and a plunder, and no one says, ‘Restore them!’ Who is there among you who will give ear to this? Who will listen and hear for the time to come?",
     "cls": "scripture-exact",
     "ref": "ISA 42:22-23",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.7
    },
    {
     "id": "4.3",
     "kind": "line",
     "who": "lord",
     "text": "[intense, building] Who gave Jacob as plunder, and Israel to the robbers? Didn’t the LORD, he against whom we have sinned? For they would not walk in his ways, and they disobeyed his law. Therefore he poured the fierceness of his anger on him, and the strength of battle. It set him on fire all around, but he didn’t know. It burned him, but he didn’t take it to heart.",
     "cls": "scripture-exact",
     "ref": "ISA 42:24-25",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 3.0
    }
   ]
  }
 ]
};

export const SISA_43: Episode = {
 "id": "ISA-43",
 "version": 1,
 "title": "You Are Mine",
 "translation": "WEB",
 "refs": [
  "ISA 43:1-28"
 ],
 "genre": "historical-narrative",
 "status": "script-approved",
 "synopsis": "“Don't be afraid, for I have redeemed you. I have called you by your name. You are mine.” Through the waters and the fire, the LORD is with his people. They are his witnesses, and he makes a way in the wilderness.",
 "setting": "Israel, called by name, between the waters and the fire.",
 "disclaimer": "You Are Mine is a dramatized adaptation inspired by Isaiah chapter 43. It is not a word-for-word reading of the Bible.",
 "sounds": pick(["dan-whoosh-fire", "exo-sea", "hos-village", "job-court", "jos-river", "mus-hos-love", "mus-job-court", "mus-job-worship", "mus-psa-motif", "rev-waters", "sng-spring"]),
 "cast": {
  "narrator": "narrator:george",
  "lord": "the-lord@cinema",
  "nations": "support:nations"
 },
 "mix": {
  "duckMusic": 9,
  "duckEnvironment": 9,
  "musicGain": 9,
  "environmentGain": 5,
  "duckSfx": 8
 },
 "scenes": [
  {
   "id": "s1",
   "title": "I have called you by name",
   "ref": "ISA 43:1-7",
   "purpose": "Through the waters and the fire, you are mine.",
   "preset": "camp-morning",
   "beds": [
    {
     "id": "b1-mus",
     "layer": "music",
     "sound": "mus-hos-love",
     "gain": -18,
     "fadeIn": 3,
     "fadeOut": 3,
     "duck": true,
     "lead": 1.0
    },
    {
     "id": "b1-env",
     "layer": "environment",
     "sound": "sng-spring",
     "gain": -15,
     "lead": 0.5,
     "fadeIn": 1.5,
     "fadeOut": 1.5,
     "duck": true,
     "loop": true
    }
   ],
   "beats": [
    {
     "id": "1.0",
     "kind": "narration",
     "who": "narrator",
     "text": "[warm, inviting] You Are Mine. A dramatized adaptation, inspired by Isaiah chapter forty-three.",
     "cls": "dramatized",
     "why": "Required disclaimer, read as the title in a full voice, not whispered (owner, 29 Nov 2026).",
     "gap": 1.6
    },
    {
     "id": "1.1",
     "kind": "narration",
     "who": "narrator",
     "text": "[slow, deliberate] But now the LORD who created you, Jacob, and he who formed you, Israel,",
     "cls": "scripture-exact",
     "ref": "ISA 43:1",
     "gap": 0.5
    },
    {
     "id": "1.2",
     "kind": "line",
     "who": "lord",
     "text": "[tender, protective] Don’t be afraid, for I have redeemed you. I have called you by your name. You are mine. When you pass through the waters, I will be with you, and through the rivers, they will not overflow you. When you walk through the fire, you will not be burned, and flame will not scorch you. For I am the LORD your God, the Holy One of Israel, your Savior. I have given Egypt as your ransom, Ethiopia and Seba in your place.",
     "cls": "scripture-exact",
     "ref": "ISA 43:1-3",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.7
    },
    {
     "id": "1.fx2",
     "kind": "sfx",
     "sound": "dan-whoosh-fire",
     "cls": "action-interpreted",
     "why": "When you walk through the fire, you will not be burned (43:2).",
     "distance": "near",
     "gain": -5,
     "seconds": 4.0,
     "at": "1.2.start",
     "offset": 4.0
    },
    {
     "id": "1.fx1",
     "kind": "sfx",
     "sound": "rev-waters",
     "cls": "action-interpreted",
     "why": "When you pass through the waters, I will be with you (43:2).",
     "distance": "near",
     "gain": -6,
     "seconds": 5.0,
     "at": "1.2.start",
     "offset": 1.0
    },
    {
     "id": "1.3",
     "kind": "line",
     "who": "lord",
     "text": "[tender, protective] Since you have been precious and honored in my sight, and I have loved you, therefore I will give people in your place, and nations instead of your life. Don’t be afraid, for I am with you. I will bring your offspring from the east, and gather you from the west. I will tell the north, ‘Give them up!’ and tell the south, ‘Don’t hold them back! Bring my sons from far away, and my daughters from the ends of the earth—",
     "cls": "scripture-exact",
     "ref": "ISA 43:4-6",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.7
    },
    {
     "id": "1.4",
     "kind": "line",
     "who": "lord",
     "text": "[tender, protective] everyone who is called by my name, and whom I have created for my glory, whom I have formed, yes, whom I have made.’",
     "cls": "scripture-exact",
     "ref": "ISA 43:7",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 1.4
    }
   ]
  },
  {
   "id": "s2",
   "title": "You are my witnesses",
   "ref": "ISA 43:8-13",
   "purpose": "The nations gather; Israel testifies that there is no other Savior.",
   "preset": "heavenly",
   "beds": [
    {
     "id": "b2-mus",
     "layer": "music",
     "sound": "mus-job-court",
     "gain": -18,
     "fadeIn": 3,
     "fadeOut": 3,
     "duck": true,
     "from": "2.2"
    },
    {
     "id": "b2-env",
     "layer": "environment",
     "sound": "job-court",
     "gain": -14,
     "lead": 0.5,
     "fadeIn": 1.5,
     "fadeOut": 1.5,
     "duck": true,
     "loop": true
    }
   ],
   "beats": [
    {
     "id": "2.1",
     "kind": "narration",
     "who": "narrator",
     "text": "[warm] Bring out the blind people who have eyes, and the deaf who have ears. Let all the nations be gathered together, and let the peoples be assembled. Who among them can declare this, and show us former things? Let them bring their witnesses, that they may be justified, or let them hear, and say,",
     "cls": "scripture-exact",
     "ref": "ISA 43:8-9",
     "gap": 0.5
    },
    {
     "id": "2.2",
     "kind": "line",
     "who": "nations",
     "text": "[grudging] That is true.",
     "cls": "scripture-exact",
     "ref": "ISA 43:9",
     "distance": "near",
     "gap": 0.5
    },
    {
     "id": "2.3",
     "kind": "line",
     "who": "lord",
     "text": "[firm, solemn] You are my witnesses,",
     "cls": "scripture-exact",
     "ref": "ISA 43:10",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.7
    },
    {
     "id": "2.4",
     "kind": "line",
     "who": "lord",
     "text": "[firm, solemn] With my servant whom I have chosen; that you may know and believe me, and understand that I am he. Before me there was no God formed, neither will there be after me. I myself am the LORD. Besides me, there is no savior. I have declared, I have saved, and I have shown, and there was no strange god among you. Therefore you are my witnesses",
     "cls": "scripture-exact",
     "ref": "ISA 43:10-12",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.7
    },
    {
     "id": "2.5",
     "kind": "line",
     "who": "lord",
     "text": "[firm] and I am God. Yes, since the day was, I am he. There is no one who can deliver out of my hand. I will work, and who can hinder it?",
     "cls": "scripture-exact",
     "ref": "ISA 43:12-13",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 1.4
    }
   ]
  },
  {
   "id": "s3",
   "title": "A way in the wilderness",
   "ref": "ISA 43:14-21",
   "purpose": "As once through the sea, now a new thing: rivers in the desert.",
   "preset": "mountain",
   "beds": [
    {
     "id": "b3-mus",
     "layer": "music",
     "sound": "mus-psa-motif",
     "gain": -18,
     "fadeIn": 3,
     "fadeOut": 3,
     "duck": true,
     "from": "3.2"
    },
    {
     "id": "b3-env",
     "layer": "environment",
     "sound": "exo-sea",
     "gain": -15,
     "lead": 0.5,
     "fadeIn": 1.5,
     "fadeOut": 1.5,
     "duck": true,
     "loop": true,
     "from": "3.1",
     "to": "3.3"
    },
    {
     "id": "b3-env2",
     "layer": "environment",
     "sound": "sng-spring",
     "gain": -14,
     "lead": 0.5,
     "fadeIn": 1.5,
     "fadeOut": 1.5,
     "duck": true,
     "loop": true,
     "from": "3.4"
    }
   ],
   "beats": [
    {
     "id": "3.1",
     "kind": "narration",
     "who": "narrator",
     "text": "[warm] The LORD, your Redeemer,",
     "cls": "scripture-exact",
     "ref": "ISA 43:14",
     "gap": 0.5
    },
    {
     "id": "3.2",
     "kind": "line",
     "who": "lord",
     "text": "[strong] For your sake, I have sent to Babylon, and I will bring all of them down as fugitives, even the Chaldeans, in the ships of their rejoicing. I am the LORD, your Holy One, the Creator of Israel, your King.",
     "cls": "scripture-exact",
     "ref": "ISA 43:14-15",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.5
    },
    {
     "id": "3.3",
     "kind": "narration",
     "who": "narrator",
     "text": "The LORD, who makes a way in the sea, and a path in the mighty waters, who brings out the chariot and horse, the army and the mighty man (they lie down together, they shall not rise; they are extinct, they are quenched like a wick)",
     "cls": "scripture-exact",
     "ref": "ISA 43:16-17",
     "gap": 0.5
    },
    {
     "id": "3.4",
     "kind": "line",
     "who": "lord",
     "text": "[wondering, new] Don’t remember the former things, and don’t consider the things of old. Behold, I will do a new thing. It springs out now. Don’t you know it? I will even make a way in the wilderness, and rivers in the desert. The animals of the field, the jackals and the ostriches, shall honor me, because I give water in the wilderness and rivers in the desert, to give drink to my people, my chosen,",
     "cls": "scripture-exact",
     "ref": "ISA 43:18-20",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.7
    },
    {
     "id": "3.fx1",
     "kind": "sfx",
     "sound": "jos-river",
     "cls": "action-interpreted",
     "why": "I will even make a way in the wilderness, and rivers in the desert (43:19).",
     "distance": "near",
     "gain": -5,
     "seconds": 6.0,
     "at": "3.4.start",
     "offset": 1.0
    },
    {
     "id": "3.5",
     "kind": "line",
     "who": "lord",
     "text": "[wondering, new] the people which I formed for myself, that they might declare my praise.",
     "cls": "scripture-exact",
     "ref": "ISA 43:21",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 1.4
    }
   ]
  },
  {
   "id": "s4",
   "title": "I blot out your transgressions",
   "ref": "ISA 43:22-28",
   "purpose": "Israel grew weary of him, but he forgives for his own sake.",
   "preset": "small-house",
   "beds": [
    {
     "id": "b4-mus",
     "layer": "music",
     "sound": "mus-job-worship",
     "gain": -18,
     "fadeIn": 3,
     "fadeOut": 4,
     "duck": true,
     "tail": 3,
     "from": "4.2"
    },
    {
     "id": "b4-env",
     "layer": "environment",
     "sound": "hos-village",
     "gain": -15,
     "lead": 0.5,
     "fadeIn": 1.5,
     "fadeOut": 1.5,
     "duck": true,
     "loop": true
    }
   ],
   "beats": [
    {
     "id": "4.1",
     "kind": "line",
     "who": "lord",
     "text": "[wondering, new] Yet you have not called on me, Jacob; but you have been weary of me, Israel. You have not brought me any of your sheep for burnt offerings, neither have you honored me with your sacrifices. I have not burdened you with offerings, nor wearied you with frankincense.",
     "cls": "scripture-exact",
     "ref": "ISA 43:22-23",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.7
    },
    {
     "id": "4.2",
     "kind": "line",
     "who": "lord",
     "text": "[wondering, new] You have bought me no sweet cane with money, nor have you filled me with the fat of your sacrifices, but you have burdened me with your sins. You have wearied me with your iniquities. I, even I, am he who blots out your transgressions for my own sake; and I will not remember your sins. Put me in remembrance. Let us plead together. Declare your case, that you may be justified.",
     "cls": "scripture-exact",
     "ref": "ISA 43:24-26",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.7
    },
    {
     "id": "4.3",
     "kind": "line",
     "who": "lord",
     "text": "[wondering, new] Your first father sinned, and your teachers have transgressed against me. Therefore I will profane the princes of the sanctuary; and I will make Jacob a curse, and Israel an insult.",
     "cls": "scripture-exact",
     "ref": "ISA 43:27-28",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 3.0
    }
   ]
  }
 ]
};

export const SISA_44: Episode = {
 "id": "ISA-44",
 "version": 1,
 "title": "I Am the First and the Last",
 "translation": "WEB",
 "refs": [
  "ISA 44:1-28"
 ],
 "genre": "historical-narrative",
 "status": "script-approved",
 "synopsis": "The LORD pours his Spirit on Jacob's children. Besides him there is no God. The craftsman burns half a tree to warm himself and bows down to the other half. But the LORD has blotted out Israel's sins, and he says of Cyrus, “He is my shepherd.”",
 "setting": "Jacob's descendants; a carpenter's workshop; Jerusalem to be rebuilt.",
 "disclaimer": "I Am the First and the Last is a dramatized adaptation inspired by Isaiah chapter 44. It is not a word-for-word reading of the Bible.",
 "sounds": pick(["dan-whoosh-fire", "hos-rain", "hos-village", "job-court", "job-wind", "mus-hos-hope", "mus-isa-motif", "mus-jer-motif", "neh-building", "sam-forge", "sng-spring"]),
 "cast": {
  "narrator": "narrator:george",
  "idol": "support:idol-maker",
  "lord": "the-lord@cinema"
 },
 "mix": {
  "duckMusic": 9,
  "duckEnvironment": 9,
  "musicGain": 9,
  "environmentGain": 5,
  "duckSfx": 8
 },
 "scenes": [
  {
   "id": "s1",
   "title": "I will pour my Spirit",
   "ref": "ISA 44:1-8",
   "purpose": "Water on the thirsty; besides me there is no God.",
   "preset": "camp-morning",
   "beds": [
    {
     "id": "b1-mus",
     "layer": "music",
     "sound": "mus-hos-hope",
     "gain": -18,
     "fadeIn": 3,
     "fadeOut": 3,
     "duck": true,
     "lead": 1.0
    },
    {
     "id": "b1-env",
     "layer": "environment",
     "sound": "sng-spring",
     "gain": -15,
     "lead": 0.5,
     "fadeIn": 1.5,
     "fadeOut": 1.5,
     "duck": true,
     "loop": true
    }
   ],
   "beats": [
    {
     "id": "1.0",
     "kind": "narration",
     "who": "narrator",
     "text": "[warm, inviting] I Am the First and the Last. A dramatized adaptation, inspired by Isaiah chapter forty-four.",
     "cls": "dramatized",
     "why": "Required disclaimer, read as the title in a full voice, not whispered (owner, 29 Nov 2026).",
     "gap": 1.6
    },
    {
     "id": "1.1",
     "kind": "narration",
     "who": "narrator",
     "text": "[slow, deliberate] Yet listen now, Jacob my servant, and Israel, whom I have chosen. This is what the LORD who made you, and formed you from the womb,",
     "cls": "scripture-exact",
     "ref": "ISA 44:1-2",
     "gap": 0.5
    },
    {
     "id": "1.2",
     "kind": "line",
     "who": "lord",
     "text": "[gentle, reassuring] Don’t be afraid, Jacob my servant; and you, Jeshurun, whom I have chosen. For I will pour water on him who is thirsty, and streams on the dry ground. I will pour my Spirit on your descendants, and my blessing on your offspring; and they will spring up among the grass, as willows by the watercourses.",
     "cls": "scripture-exact",
     "ref": "ISA 44:2-4",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.7
    },
    {
     "id": "1.fx1",
     "kind": "sfx",
     "sound": "hos-rain",
     "cls": "action-interpreted",
     "why": "I will pour water on him who is thirsty (44:3).",
     "distance": "near",
     "gain": -5,
     "seconds": 5.0,
     "at": "1.2.start",
     "offset": 1.0
    },
    {
     "id": "1.3",
     "kind": "line",
     "who": "lord",
     "text": "[gentle, reassuring] One will say, ‘I am the LORD’s.’ Another will be called by the name of Jacob; and another will write with his hand ‘to the LORD,’ and honor the name of Israel.",
     "cls": "scripture-exact",
     "ref": "ISA 44:5",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.5
    },
    {
     "id": "1.4",
     "kind": "narration",
     "who": "narrator",
     "text": "This is what the LORD, the King of Israel, and his Redeemer, the LORD of Armies,",
     "cls": "scripture-exact",
     "ref": "ISA 44:6",
     "gap": 0.5
    },
    {
     "id": "1.5",
     "kind": "line",
     "who": "lord",
     "text": "[majestic] I am the first, and I am the last; and besides me there is no God. Who is like me? Who will call, and will declare it, and set it in order for me, since I established the ancient people? Let them declare the things that are coming, and that will happen.",
     "cls": "scripture-exact",
     "ref": "ISA 44:6-7",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.7
    },
    {
     "id": "1.6",
     "kind": "line",
     "who": "lord",
     "text": "[majestic] Don’t fear, neither be afraid. Haven’t I declared it to you long ago, and shown it? You are my witnesses. Is there a God besides me? Indeed, there is not. I don’t know any other Rock.",
     "cls": "scripture-exact",
     "ref": "ISA 44:8",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 1.4
    }
   ]
  },
  {
   "id": "s2",
   "title": "Half of it in the fire",
   "ref": "ISA 44:9-20",
   "purpose": "The carpenter makes a god from the wood he cooks with.",
   "preset": "small-house",
   "beds": [
    {
     "id": "b2-mus",
     "layer": "music",
     "sound": "mus-jer-motif",
     "gain": -18,
     "fadeIn": 3,
     "fadeOut": 3,
     "duck": true,
     "from": "2.2"
    },
    {
     "id": "b2-env",
     "layer": "environment",
     "sound": "hos-village",
     "gain": -15,
     "lead": 0.5,
     "fadeIn": 1.5,
     "fadeOut": 1.5,
     "duck": true,
     "loop": true
    }
   ],
   "beats": [
    {
     "id": "2.1",
     "kind": "narration",
     "who": "narrator",
     "text": "[warm] Everyone who makes a carved image is vain. The things that they delight in will not profit. Their own witnesses don’t see, nor know, that they may be disappointed. Who has fashioned a god, or molds an image that is profitable for nothing? Behold, all his fellows will be disappointed; and the workmen are mere men. Let them all be gathered together. Let them stand up. They will fear. They will be put to shame together.",
     "cls": "scripture-exact",
     "ref": "ISA 44:9-11",
     "gap": 0.7
    },
    {
     "id": "2.2",
     "kind": "narration",
     "who": "narrator",
     "text": "The blacksmith takes an ax, works in the coals, fashions it with hammers, and works it with his strong arm. He is hungry, and his strength fails; he drinks no water, and is faint. The carpenter stretches out a line. He marks it out with a pencil. He shapes it with planes. He marks it out with compasses, and shapes it like the figure of a man, with the beauty of a man, to reside in a house.",
     "cls": "scripture-exact",
     "ref": "ISA 44:12-13",
     "gap": 0.7
    },
    {
     "id": "2.fx1",
     "kind": "sfx",
     "sound": "sam-forge",
     "cls": "action-interpreted",
     "why": "The blacksmith takes an axe, works in the coals, and fashions it with hammers (44:12).",
     "distance": "near",
     "gain": -4,
     "seconds": 5.0,
     "at": "2.2.start",
     "offset": 1.0
    },
    {
     "id": "2.3",
     "kind": "narration",
     "who": "narrator",
     "text": "He cuts down cedars for himself, and takes the cypress and the oak, and strengthens for himself one among the trees of the forest. He plants a cypress tree, and the rain nourishes it. Then it will be for a man to burn; and he takes some of it and warms himself. Yes, he burns it and bakes bread. Yes, he makes a god and worships it; he makes it a carved image, and falls down to it.",
     "cls": "scripture-exact",
     "ref": "ISA 44:14-15",
     "gap": 0.7
    },
    {
     "id": "2.4",
     "kind": "narration",
     "who": "narrator",
     "text": "He burns part of it in the fire. With part of it, he eats meat. He roasts a roast and is satisfied. Yes,",
     "cls": "scripture-exact",
     "ref": "ISA 44:16",
     "gap": 0.5
    },
    {
     "id": "2.fx2",
     "kind": "sfx",
     "sound": "dan-whoosh-fire",
     "cls": "action-interpreted",
     "why": "He burns part of it in the fire (44:16).",
     "distance": "near",
     "gain": -6,
     "seconds": 3.0,
     "at": "2.4.start",
     "offset": 1.0
    },
    {
     "id": "2.5",
     "kind": "line",
     "who": "idol",
     "text": "[contented, foolish] Aha! I am warm. I have seen the fire.",
     "cls": "scripture-exact",
     "ref": "ISA 44:16",
     "distance": "near",
     "gap": 0.5
    },
    {
     "id": "2.6",
     "kind": "narration",
     "who": "narrator",
     "text": "The rest of it he makes into a god, even his engraved image. He bows down to it and worships, and prays to it,",
     "cls": "scripture-exact",
     "ref": "ISA 44:17",
     "gap": 0.5
    },
    {
     "id": "2.7",
     "kind": "line",
     "who": "idol",
     "text": "[desperate, pleading] Deliver me, for you are my god!",
     "cls": "scripture-exact",
     "ref": "ISA 44:17",
     "distance": "near",
     "gap": 0.5
    },
    {
     "id": "2.8",
     "kind": "narration",
     "who": "narrator",
     "text": "They don’t know, neither do they consider, for he has shut their eyes, that they can’t see, and their hearts, that they can’t understand. No one thinks, neither is there knowledge nor understanding to say,",
     "cls": "scripture-exact",
     "ref": "ISA 44:18-19",
     "gap": 0.5
    },
    {
     "id": "2.9",
     "kind": "line",
     "who": "idol",
     "text": "[slowly realizing] I have burned part of it in the fire. Yes, I have also baked bread on its coals. I have roasted meat and eaten it. Shall I make the rest of it into an abomination? Shall I bow down to a tree trunk?",
     "cls": "scripture-exact",
     "ref": "ISA 44:19",
     "distance": "near",
     "gap": 0.5
    },
    {
     "id": "2.10",
     "kind": "narration",
     "who": "narrator",
     "text": "He feeds on ashes. A deceived heart has turned him aside; and he can’t deliver his soul, nor say,",
     "cls": "scripture-exact",
     "ref": "ISA 44:20",
     "gap": 0.5
    },
    {
     "id": "2.11",
     "kind": "line",
     "who": "idol",
     "text": "[questioning] Isn’t there a lie in my right hand?",
     "cls": "scripture-exact",
     "ref": "ISA 44:20",
     "distance": "near",
     "gap": 1.4
    }
   ]
  },
  {
   "id": "s3",
   "title": "Return to me",
   "ref": "ISA 44:21-23",
   "purpose": "Sing, you heavens, for the LORD has redeemed Jacob.",
   "preset": "mountain",
   "beds": [
    {
     "id": "b3-mus",
     "layer": "music",
     "sound": "mus-hos-hope",
     "gain": -18,
     "fadeIn": 3,
     "fadeOut": 3,
     "duck": true,
     "from": "3.2"
    },
    {
     "id": "b3-env",
     "layer": "environment",
     "sound": "job-wind",
     "gain": -15,
     "lead": 0.5,
     "fadeIn": 1.5,
     "fadeOut": 1.5,
     "duck": true,
     "loop": true
    }
   ],
   "beats": [
    {
     "id": "3.1",
     "kind": "narration",
     "who": "narrator",
     "text": "[warm] Remember these things, Jacob and Israel, for you are my servant. I have formed you. You are my servant. Israel, you will not be forgotten by me. I have blotted out, as a thick cloud, your transgressions, and, as a cloud, your sins. Return to me, for I have redeemed you.",
     "cls": "scripture-exact",
     "ref": "ISA 44:21-22",
     "gap": 0.7
    },
    {
     "id": "3.2",
     "kind": "narration",
     "who": "narrator",
     "text": "Sing, you heavens, for the LORD has done it! Shout, you lower parts of the earth! Break out into singing, you mountains, O forest, all of your trees, for the LORD has redeemed Jacob, and will glorify himself in Israel.",
     "cls": "scripture-exact",
     "ref": "ISA 44:23",
     "gap": 1.4
    }
   ]
  },
  {
   "id": "s4",
   "title": "He is my shepherd",
   "ref": "ISA 44:24-28",
   "purpose": "The Maker of all things says Jerusalem will be inhabited, and Cyrus will build.",
   "preset": "heavenly",
   "beds": [
    {
     "id": "b4-mus",
     "layer": "music",
     "sound": "mus-isa-motif",
     "gain": -18,
     "fadeIn": 3,
     "fadeOut": 4,
     "duck": true,
     "skip": 45,
     "tail": 3,
     "from": "4.2"
    },
    {
     "id": "b4-env",
     "layer": "environment",
     "sound": "job-court",
     "gain": -15,
     "lead": 0.5,
     "fadeIn": 1.5,
     "fadeOut": 1.5,
     "duck": true,
     "loop": true
    }
   ],
   "beats": [
    {
     "id": "4.1",
     "kind": "narration",
     "who": "narrator",
     "text": "[warm] The LORD, your Redeemer,",
     "cls": "scripture-exact",
     "ref": "ISA 44:24",
     "gap": 0.5
    },
    {
     "id": "4.2",
     "kind": "line",
     "who": "lord",
     "text": "[majestic, sweeping] I am the LORD, who makes all things; who alone stretches out the heavens; who spreads out the earth by myself; who frustrates the signs of the liars, and makes diviners mad; who turns wise men backward, and makes their knowledge foolish;",
     "cls": "scripture-exact",
     "ref": "ISA 44:24-25",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.7
    },
    {
     "id": "4.3",
     "kind": "line",
     "who": "lord",
     "text": "[majestic, sweeping] who confirms the word of his servant, and performs the counsel of his messengers; who says of Jerusalem, ‘She will be inhabited;’ and of the cities of Judah, ‘They will be built,’ and ‘I will raise up its waste places;’ who says to the deep, ‘Be dry,’ and ‘I will dry up your rivers,’",
     "cls": "scripture-exact",
     "ref": "ISA 44:26-27",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.7
    },
    {
     "id": "4.4",
     "kind": "line",
     "who": "lord",
     "text": "[majestic, sweeping] who says of Cyrus, ‘He is my shepherd, and shall perform all my pleasure,’ even saying of Jerusalem, ‘She will be built;’ and of the temple, ‘Your foundation will be laid.’",
     "cls": "scripture-exact",
     "ref": "ISA 44:28",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 1.4
    },
    {
     "id": "4.fx1",
     "kind": "sfx",
     "sound": "neh-building",
     "cls": "action-interpreted",
     "why": "Of the temple, ‘Your foundation will be laid’ (44:28).",
     "distance": "near",
     "gain": -6,
     "seconds": 5.0,
     "at": "4.4.start",
     "offset": 3.0,
     "gap": 3.0
    }
   ]
  }
 ]
};

export const SISA_45: Episode = {
 "id": "ISA-45",
 "version": 1,
 "title": "There Is No Other",
 "translation": "WEB",
 "refs": [
  "ISA 45:1-25"
 ],
 "genre": "historical-narrative",
 "status": "script-approved",
 "synopsis": "The LORD holds Cyrus by the right hand and goes before him. He forms the light and creates darkness. Woe to the clay that argues with the potter! “Turn to me and be saved, all the ends of the earth; for I am God, and there is no other.”",
 "setting": "Before Cyrus, the potter's wheel, and all the ends of the earth.",
 "disclaimer": "There Is No Other is a dramatized adaptation inspired by Isaiah chapter 45. It is not a word-for-word reading of the Bible.",
 "sounds": pick(["dan-doors", "hos-village", "job-court", "job-wind", "mus-isa-motif", "mus-jer-motif", "mus-job-court", "mus-psa-motif"]),
 "cast": {
  "narrator": "narrator:george",
  "lord": "the-lord@cinema"
 },
 "mix": {
  "duckMusic": 9,
  "duckEnvironment": 9,
  "musicGain": 9,
  "environmentGain": 5,
  "duckSfx": 8
 },
 "scenes": [
  {
   "id": "s1",
   "title": "To Cyrus, my anointed",
   "ref": "ISA 45:1-8",
   "purpose": "Doors of bronze broken; the LORD forms light and creates darkness.",
   "preset": "palace-hall",
   "beds": [
    {
     "id": "b1-mus",
     "layer": "music",
     "sound": "mus-isa-motif",
     "gain": -18,
     "fadeIn": 3,
     "fadeOut": 3,
     "duck": true,
     "lead": 1.0
    },
    {
     "id": "b1-env",
     "layer": "environment",
     "sound": "job-court",
     "gain": -15,
     "lead": 0.5,
     "fadeIn": 1.5,
     "fadeOut": 1.5,
     "duck": true,
     "loop": true
    }
   ],
   "beats": [
    {
     "id": "1.0",
     "kind": "narration",
     "who": "narrator",
     "text": "[warm, inviting] There Is No Other. A dramatized adaptation, inspired by Isaiah chapter forty-five.",
     "cls": "dramatized",
     "why": "Required disclaimer, read as the title in a full voice, not whispered (owner, 29 Nov 2026).",
     "gap": 1.6
    },
    {
     "id": "1.1",
     "kind": "narration",
     "who": "narrator",
     "text": "[slow, deliberate] The LORD says to his anointed, to Cyrus, whose right hand I have held to subdue nations before him and strip kings of their armor, to open the doors before him, and the gates shall not be shut:",
     "cls": "scripture-exact",
     "ref": "ISA 45:1",
     "gap": 0.5
    },
    {
     "id": "1.2",
     "kind": "line",
     "who": "lord",
     "text": "[commanding, regal] I will go before you and make the rough places smooth. I will break the doors of bronze in pieces and cut apart the bars of iron. I will give you the treasures of darkness and hidden riches of secret places, that you may know that it is I, the LORD, who calls you by your name, even the God of Israel.",
     "cls": "scripture-exact",
     "ref": "ISA 45:2-3",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.7
    },
    {
     "id": "1.fx1",
     "kind": "sfx",
     "sound": "dan-doors",
     "cls": "action-interpreted",
     "why": "I will break the doors of bronze in pieces (45:2).",
     "distance": "near",
     "gain": -4,
     "seconds": 4.0,
     "at": "1.2.start",
     "offset": 1.5
    },
    {
     "id": "1.3",
     "kind": "line",
     "who": "lord",
     "text": "[commanding, regal] For Jacob my servant’s sake, and Israel my chosen, I have called you by your name. I have given you a title, though you have not known me. I am the LORD, and there is no one else. Besides me, there is no God. I will strengthen you, though you have not known me, that they may know from the rising of the sun, and from the west, that there is no one besides me. I am the LORD, and there is no one else.",
     "cls": "scripture-exact",
     "ref": "ISA 45:4-6",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.7
    },
    {
     "id": "1.4",
     "kind": "line",
     "who": "lord",
     "text": "[commanding, regal] I form the light and create darkness. I make peace and create calamity. I am the LORD, who does all these things. Rain, you heavens, from above, and let the skies pour down righteousness. Let the earth open, that it may produce salvation, and let it cause righteousness to spring up with it. I, the LORD, have created it.",
     "cls": "scripture-exact",
     "ref": "ISA 45:7-8",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 1.4
    }
   ]
  },
  {
   "id": "s2",
   "title": "The clay and the potter",
   "ref": "ISA 45:9-13",
   "purpose": "Woe to him who argues with his Maker.",
   "preset": "small-house",
   "beds": [
    {
     "id": "b2-mus",
     "layer": "music",
     "sound": "mus-jer-motif",
     "gain": -18,
     "fadeIn": 3,
     "fadeOut": 3,
     "duck": true,
     "from": "2.2"
    },
    {
     "id": "b2-env",
     "layer": "environment",
     "sound": "hos-village",
     "gain": -15,
     "lead": 0.5,
     "fadeIn": 1.5,
     "fadeOut": 1.5,
     "duck": true,
     "loop": true
    }
   ],
   "beats": [
    {
     "id": "2.1",
     "kind": "line",
     "who": "lord",
     "text": "[commanding, regal] Woe to him who strives with his Maker— a clay pot among the clay pots of the earth! Shall the clay ask him who fashions it, ‘What are you making?’ or your work, ‘He has no hands’? Woe to him who says to a father, ‘What have you become the father of?’ or to a mother, ‘What have you given birth to?’",
     "cls": "scripture-exact",
     "ref": "ISA 45:9-10",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.5
    },
    {
     "id": "2.2",
     "kind": "narration",
     "who": "narrator",
     "text": "The LORD,",
     "cls": "scripture-exact",
     "ref": "ISA 45:11",
     "gap": 0.5
    },
    {
     "id": "2.3",
     "kind": "line",
     "who": "lord",
     "text": "[firm] You ask me about the things that are to come, concerning my sons, and you command me concerning the work of my hands! I have made the earth, and created man on it. I, even my hands, have stretched out the heavens. I have commanded all their army. I have raised him up in righteousness, and I will make all his ways straight. He shall build my city, and he shall let my exiles go free, not for price nor reward,",
     "cls": "scripture-exact",
     "ref": "ISA 45:11-13",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.5
    },
    {
     "id": "2.4",
     "kind": "narration",
     "who": "narrator",
     "text": "says the LORD of Armies.",
     "cls": "scripture-exact",
     "ref": "ISA 45:13",
     "gap": 1.4
    }
   ]
  },
  {
   "id": "s3",
   "title": "A God who hides himself",
   "ref": "ISA 45:14-17",
   "purpose": "The nations come in chains and say, “Surely God is in you.”",
   "preset": "city-street-stone",
   "beds": [
    {
     "id": "b3-mus",
     "layer": "music",
     "sound": "mus-job-court",
     "gain": -18,
     "fadeIn": 3,
     "fadeOut": 3,
     "duck": true,
     "from": "3.2"
    },
    {
     "id": "b3-env",
     "layer": "environment",
     "sound": "job-wind",
     "gain": -15,
     "lead": 0.5,
     "fadeIn": 1.5,
     "fadeOut": 1.5,
     "duck": true,
     "loop": true
    }
   ],
   "beats": [
    {
     "id": "3.1",
     "kind": "line",
     "who": "lord",
     "text": "[triumphant] The labor of Egypt, and the merchandise of Ethiopia, and the Sabeans, men of stature, will come over to you, and they will be yours. They will go after you. They shall come over in chains. They will bow down to you. They will make supplication to you: ‘Surely God is in you; and there is no one else. There is no other god. Most certainly you are a God who has hidden yourself, God of Israel, the Savior.’",
     "cls": "scripture-exact",
     "ref": "ISA 45:14-15",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.5
    },
    {
     "id": "3.2",
     "kind": "narration",
     "who": "narrator",
     "text": "They will be disappointed, yes, confounded, all of them. Those who are makers of idols will go into confusion together. Israel will be saved by the LORD with an everlasting salvation. You will not be disappointed nor confounded to ages everlasting.",
     "cls": "scripture-exact",
     "ref": "ISA 45:16-17",
     "gap": 1.4
    }
   ]
  },
  {
   "id": "s4",
   "title": "Turn to me and be saved",
   "ref": "ISA 45:18-25",
   "purpose": "Every knee will bow, every tongue will swear.",
   "preset": "heavenly",
   "beds": [
    {
     "id": "b4-mus",
     "layer": "music",
     "sound": "mus-psa-motif",
     "gain": -18,
     "fadeIn": 3,
     "fadeOut": 4,
     "duck": true,
     "tail": 3,
     "from": "4.2"
    },
    {
     "id": "b4-env",
     "layer": "environment",
     "sound": "job-court",
     "gain": -14,
     "lead": 0.5,
     "fadeIn": 1.5,
     "fadeOut": 1.5,
     "duck": true,
     "loop": true
    }
   ],
   "beats": [
    {
     "id": "4.1",
     "kind": "narration",
     "who": "narrator",
     "text": "[warm] For the LORD who created the heavens, the God who formed the earth and made it, who established it and didn’t create it a waste,",
     "cls": "scripture-exact",
     "ref": "ISA 45:18",
     "gap": 0.5
    },
    {
     "id": "4.2",
     "kind": "line",
     "who": "lord",
     "text": "[majestic, final] I am the LORD. There is no other. I have not spoken in secret, in a place of the land of darkness. I didn’t say to the offspring of Jacob, ‘Seek me in vain.’ I, the LORD, speak righteousness. I declare things that are right. Assemble yourselves and come. Draw near together, you who have escaped from the nations. Those have no knowledge who carry the wood of their engraved image, and pray to a god that can’t save.",
     "cls": "scripture-exact",
     "ref": "ISA 45:18-20",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.7
    },
    {
     "id": "4.3",
     "kind": "line",
     "who": "lord",
     "text": "[majestic, final] Declare and present it. Yes, let them take counsel together. Who has shown this from ancient time? Who has declared it of old? Haven’t I, the LORD? There is no other God besides me, a just God and a Savior. There is no one besides me. Look to me, and be saved, all the ends of the earth; for I am God, and there is no other.",
     "cls": "scripture-exact",
     "ref": "ISA 45:21-22",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.7
    },
    {
     "id": "4.4",
     "kind": "line",
     "who": "lord",
     "text": "[majestic, final] I have sworn by myself. The word has gone out of my mouth in righteousness, and will not be revoked, that to me every knee shall bow, every tongue shall take an oath. They will say of me, ‘There is righteousness and strength only in the LORD.’",
     "cls": "scripture-exact",
     "ref": "ISA 45:23-24",
     "distance": "close",
     "space": "heavenly",
     "voiceFx": "divine",
     "gain": 4,
     "gap": 0.5
    },
    {
     "id": "4.5",
     "kind": "narration",
     "who": "narrator",
     "text": "Even to him will men come. All those who raged against him will be disappointed. All the offspring of Israel will be justified in the LORD, and will rejoice!",
     "cls": "scripture-exact",
     "ref": "ISA 45:24-25",
     "gap": 3.0
    }
   ]
  }
 ]
};

export const ISAIAH_EPISODES: Episode[] = [SISA_41, SISA_42, SISA_43, SISA_44, SISA_45];
