// Authored starter study: Hebrews 11 — By Faith. Prompts and labels are original; passages resolve from the edition.
import { R, type Ref } from "@/lib/refs";

export interface TemplateCard { key: string; kind: "passage" | "prompt" | "person"; x: number; y: number; ref?: Ref; promptKind?: "Read" | "Observe" | "Discuss" | "Reflect"; text?: string; personId?: string }
export interface TemplateLink { from: string; to: string; label: string; type: "personal" | "published"; reason?: string; xref?: string }

export interface StudyTemplate { id: string; name: string; blurb: string; image: string; cards: TemplateCard[]; links: TemplateLink[] }

export const HEBREWS_TEMPLATE: StudyTemplate = {
  id: "hebrews-11-by-faith",
  name: "Hebrews 11 — By Faith",
  image: "/people/thumb/abraham.webp",
  blurb: "Hebrews 11:1–3 and 11:8–10 beside Genesis 12:1–4, with prompts to read, observe, discuss and reflect.",
  cards: [
    { key: "read", kind: "prompt", x: 60, y: 60, promptKind: "Read", text: "Read all of Hebrews 11 in one sitting, out loud if you can. Then list the people whose stories you recognize and the ones you would have to look up." },
    { key: "def", kind: "passage", x: 420, y: 60, ref: R("Hebrews 11:1-3") },
    { key: "abraham", kind: "passage", x: 780, y: 60, ref: R("Hebrews 11:8-10") },
    { key: "call", kind: "passage", x: 1140, y: 60, ref: R("Genesis 12:1-4") },
    { key: "observe", kind: "prompt", x: 420, y: 330, promptKind: "Observe", text: "Underline each “by faith.” What follows it each time: an action, a cost, a promise, or a rescue? What stays the same across the examples?" },
    { key: "discuss", kind: "prompt", x: 780, y: 330, promptKind: "Discuss", text: "Abraham went out “not knowing where he went.” What does obedience look like when the destination is unclear? How is that different from recklessness?" },
    { key: "reflect", kind: "prompt", x: 1140, y: 330, promptKind: "Reflect", text: "Write a few lines about Abraham: where do you see his story in your own circumstances, and what is one concrete step you could take this week?" },
  ],
  links: [
    { from: "def", to: "abraham", label: "faith defined → faith shown", type: "personal" },
    { from: "abraham", to: "call", label: "promise", type: "published", xref: "x-heb11-8-gen12", reason: "The call that Abraham obeyed: leave home for a land not yet shown, carrying a promise of blessing." },
    { from: "discuss", to: "abraham", label: "discuss this passage", type: "personal" },
  ],
};

/** Example study with person cards: the people of Ruth, their key passages and how they connect. */
export const RUTH_TEMPLATE: StudyTemplate = {
  id: "ruth-loyal-love",
  name: "Ruth, Naomi & Boaz — loyal love",
  image: "/people/thumb/ruth.webp",
  blurb: "Three people, three passages and the links between them: a worked example of person cards and connections.",
  cards: [
    { key: "naomi", kind: "person", x: 60, y: 60, personId: "naomi" },
    { key: "ruth", kind: "person", x: 420, y: 60, personId: "ruth" },
    { key: "boaz", kind: "person", x: 780, y: 60, personId: "boaz" },
    { key: "vow", kind: "passage", x: 420, y: 330, ref: R("Ruth 1:16-17") },
    { key: "field", kind: "passage", x: 780, y: 330, ref: R("Ruth 2:8-12") },
    { key: "empty", kind: "passage", x: 60, y: 330, ref: R("Ruth 1:20-21") },
    { key: "son", kind: "passage", x: 1140, y: 330, ref: R("Ruth 4:13-17") },
    { key: "observe", kind: "prompt", x: 1140, y: 60, promptKind: "Observe", text: "Count how often someone shows kindness that goes beyond what was required. Who shows it, and to whom?" },
    { key: "reflect", kind: "prompt", x: 420, y: 600, promptKind: "Reflect", text: "Naomi said, “I went out full, and the LORD has brought me home empty.” Where does the book prove her wrong? Where might you be saying “empty” too soon?" },
  ],
  links: [
    { from: "ruth", to: "naomi", label: "won’t leave her", type: "personal" },
    { from: "boaz", to: "ruth", label: "redeemer", type: "personal" },
    { from: "ruth", to: "vow", label: "her vow", type: "personal" },
    { from: "boaz", to: "field", label: "his kindness", type: "personal" },
    { from: "naomi", to: "empty", label: "“call me Mara”", type: "personal" },
    { from: "empty", to: "son", label: "empty → full", type: "personal" },
  ],
};
/** The first family — deliberately left unconnected so “Auto-connect” has something to find. */
export const FIRST_FAMILY_TEMPLATE: StudyTemplate = {
  id: "first-family",
  name: "The first family",
  blurb: "Adam, Eve, Cain and Abel with their passages, left unconnected: press Auto-connect and watch the links appear.",
  image: "/people/thumb/adam.webp",
  cards: [
    { key: "adam", kind: "person", x: 60, y: 60, personId: "adam" },
    { key: "eve", kind: "person", x: 420, y: 60, personId: "eve" },
    { key: "cain", kind: "person", x: 780, y: 60, personId: "cain" },
    { key: "abel", kind: "person", x: 1140, y: 60, personId: "abel" },
    { key: "made", kind: "passage", x: 60, y: 330, ref: R("Genesis 2:18-25") },
    { key: "fall", kind: "passage", x: 420, y: 330, ref: R("Genesis 3:1-13") },
    { key: "brothers", kind: "passage", x: 780, y: 330, ref: R("Genesis 4:1-10") },
    { key: "observe", kind: "prompt", x: 1140, y: 330, promptKind: "Observe", text: "Each time something goes wrong, God asks a question (3:9, 3:11, 4:9). Why questions rather than statements?" },
  ],
  links: [],
};

export const EXODUS_TEMPLATE: StudyTemplate = {
  id: "exodus-family",
  name: "Moses, Aaron & Miriam — out of Egypt",
  blurb: "Three siblings and three turning points: the burning bush, the sea and the song.",
  image: "/scenes/thumb/red-sea.webp",
  cards: [
    { key: "moses", kind: "person", x: 420, y: 60, personId: "moses" },
    { key: "aaron", kind: "person", x: 60, y: 60, personId: "aaron" },
    { key: "miriam", kind: "person", x: 780, y: 60, personId: "miriam" },
    { key: "bush", kind: "passage", x: 60, y: 330, ref: R("Exodus 3:1-12") },
    { key: "sea", kind: "passage", x: 420, y: 330, ref: R("Exodus 14:21-31") },
    { key: "song", kind: "passage", x: 780, y: 330, ref: R("Exodus 15:19-21") },
    { key: "discuss", kind: "prompt", x: 1140, y: 200, promptKind: "Discuss", text: "Moses says “Who am I?” and God answers “I will be with you.” How does each sibling’s part in the story show that promise kept?" },
  ],
  links: [
    { from: "moses", to: "bush", label: "the call", type: "personal" },
    { from: "moses", to: "sea", label: "stretches out his hand", type: "personal" },
    { from: "miriam", to: "song", label: "her song", type: "personal" },
  ],
};

export const TWELVE_TEMPLATE: StudyTemplate = {
  id: "called-to-follow",
  name: "Called to follow",
  blurb: "Peter, Andrew, John and Thomas: how four very different men were called, and how one doubter came to believe.",
  image: "/people/thumb/andrew.webp",
  cards: [
    { key: "peter", kind: "person", x: 60, y: 60, personId: "peter" },
    { key: "andrew", kind: "person", x: 420, y: 60, personId: "andrew" },
    { key: "john", kind: "person", x: 780, y: 60, personId: "john" },
    { key: "thomas", kind: "person", x: 1140, y: 60, personId: "thomas" },
    { key: "nets", kind: "passage", x: 240, y: 330, ref: R("Mark 1:16-20") },
    { key: "found", kind: "passage", x: 600, y: 330, ref: R("John 1:35-42") },
    { key: "doubt", kind: "passage", x: 960, y: 330, ref: R("John 20:24-29") },
    { key: "reflect", kind: "prompt", x: 600, y: 600, promptKind: "Reflect", text: "Andrew brought his brother. Who brought you, and who could you bring?" },
  ],
  links: [
    { from: "andrew", to: "peter", label: "brought his brother", type: "personal" },
    { from: "thomas", to: "doubt", label: "“My Lord and my God”", type: "personal" },
  ],
};

export const TEMPLATES: StudyTemplate[] = [RUTH_TEMPLATE, FIRST_FAMILY_TEMPLATE, HEBREWS_TEMPLATE, EXODUS_TEMPLATE, TWELVE_TEMPLATE];
