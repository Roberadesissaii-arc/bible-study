// Hosea’s family (owner’s request, 27 Nov 2026): the prophet, his wife Gomer and their three children, whose names
// were God’s message to Israel. Same rules as characters.ts: `bio` is factual from the cited passages, `story` is an
// IMAGINED first-person retelling (labelled in the UI), and `speaks` ranges are checked against the WEB text in tests.
// Hosea 3’s woman is not named; the profiles say most readers take her to be Gomer, without stating it as fact.
import { R } from "@/lib/refs";
import type { Character } from "./characters";

type Raw = Omit<Character, "keyRefs" | "speaks" | "storyFrom"> & { keyRefs: [string, string][]; speaks: [string, string][]; storyFrom: string[] };
const c = (x: Raw): Character => ({ ...x, keyRefs: x.keyRefs.map(([r, why]) => ({ ref: R(r), why })), speaks: x.speaks.map(([r, evidence]) => ({ ref: R(r), evidence })), storyFrom: x.storyFrom.map((r) => R(r)) });
const NONE = "Scripture records no words of mine.";

export const HOSEA_CHARACTERS: Character[] = [
  c({ id: "hosea", name: "Hosea", title: "The prophet who loved again", testament: "OT", order: 12.4, book: "HOS",
    bio: "Son of Beeri, a prophet to the northern kingdom of Israel in the 8th century BC. The LORD told him to marry Gomer, and the names of their three children carried God’s warning to Israel. Told to “go again, love a woman,” he bought her back, a picture of the LORD’s faithful love for an unfaithful people.",
    keyRefs: [["Hosea 1:1-3", "The word comes to Hosea; he marries Gomer"], ["Hosea 1:4-9", "Three children, three names"], ["Hosea 3:1-3", "“Go again, love a woman”"], ["Hosea 11:1-9", "“How can I give you up?”"], ["Hosea 14:1-9", "“Return to the LORD”"]],
    speaks: [["Hosea 3:3", "you shall stay with me many days"]],
    story: "The LORD told me to marry, and I married Gomer, the daughter of Diblaim. Every child she bore was given a name that was a sermon: Jezreel, Lo-Ruhamah — “no mercy” — and Lo-Ammi — “not my people.” I preached those names in the streets of Israel. Then the LORD said, “Go again, love a woman,” and I paid fifteen pieces of silver and a homer and a half of barley to bring her home. “You shall stay with me many days,” I told her, “and I will also be so toward you.” That was the whole message: God keeps loving the people who leave him.",
    storyFrom: ["Hosea 1:1-9", "Hosea 3:1-3"] }),
  c({ id: "gomer", name: "Gomer", title: "Hosea’s wife", testament: "OT", order: 12.41, book: "HOS",
    bio: "The daughter of Diblaim, whom the prophet Hosea married at the LORD’s command. She bore three children — Jezreel, Lo-Ruhamah and Lo-Ammi — whose names became God’s message to Israel. Her marriage is the picture behind Hosea 1–3 of Israel leaving the LORD for other gods, and of the LORD bringing his people back.",
    keyRefs: [["Hosea 1:2-3", "Married to Hosea"], ["Hosea 1:3-9", "Mother of Jezreel, Lo-Ruhamah and Lo-Ammi"], ["Hosea 2:14-20", "“I will allure her… and speak tenderly to her”"], ["Hosea 3:1-3", "Bought back and brought home"]],
    speaks: [],
    story: `${NONE} I was the daughter of Diblaim, and the prophet Hosea took me as his wife. I bore him a son, and the LORD named him Jezreel. Then a daughter, Lo-Ruhamah, and after I had weaned her, another son, Lo-Ammi. People heard my children’s names and heard judgment. My story became a parable spoken over a whole nation, about a wife who goes after other lovers and a husband who will not stop loving her, and who pays the price to bring her home.`,
    storyFrom: ["Hosea 1:2-9", "Hosea 3:1-3"] }),
  c({ id: "jezreel", name: "Jezreel", title: "Hosea’s firstborn: “God sows”", testament: "OT", order: 12.42, book: "HOS",
    bio: "The first son of Hosea and Gomer. The LORD named him after Jezreel, the valley and city where Jehu had shed blood, as a warning that the house of Jehu and the kingdom of Israel would end. The name means “God sows,” and later in the book it turns to hope: “great will be the day of Jezreel,” when God sows his people in the land again.",
    keyRefs: [["Hosea 1:3-5", "Born and named"], ["Hosea 1:10-11", "“Great will be the day of Jezreel”"], ["Hosea 2:21-23", "“They will respond to Jezreel”"]],
    speaks: [],
    story: `${NONE} I was the first child born in Hosea’s house, and the LORD chose my name: Jezreel. It was the name of a valley where blood had been shed, and when people heard it, they heard that the kingdom of Israel would fall. But Jezreel also means “God sows.” By the end of my father’s message, the same name was a promise: God would plant his people in the land again, and great would be the day of Jezreel.`,
    storyFrom: ["Hosea 1:3-5", "Hosea 1:11", "Hosea 2:21-23"] }),
  c({ id: "lo-ruhamah", name: "Lo-Ruhamah", title: "Hosea’s daughter: “No mercy”", testament: "OT", order: 12.43, book: "HOS",
    bio: "The daughter of Gomer, the second child born in Hosea’s house. Her name means “not pitied” or “no mercy,” because the LORD said he would no longer have mercy on the house of Israel. In Hosea 2 the name is reversed: “I will have mercy on her who had not obtained mercy,” words Paul quotes in Romans 9.",
    keyRefs: [["Hosea 1:6-8", "Born, named and weaned"], ["Hosea 2:1", "“My loved one!”"], ["Hosea 2:23", "Mercy on her who had not obtained mercy"], ["Romans 9:25", "Quoted by Paul"]],
    speaks: [],
    story: `${NONE} My mother bore me after my brother Jezreel, and the LORD gave me a hard name: Lo-Ruhamah, “no mercy,” because he would no longer have mercy on Israel. I grew up carrying it. But the promise came: “Say to your sisters, ‘My loved one!’” and “I will have mercy on her who had not obtained mercy.” The name that said no mercy was waiting to be answered with mercy.`,
    storyFrom: ["Hosea 1:6-8", "Hosea 2:1", "Hosea 2:23"] }),
  c({ id: "lo-ammi", name: "Lo-Ammi", title: "Hosea’s youngest: “Not my people”", testament: "OT", order: 12.44, book: "HOS",
    bio: "The third child, a son born after Gomer weaned Lo-Ruhamah. His name means “not my people,” for the LORD said, “you are not my people, and I will not be yours.” The very next verse promises that where it was said “You are not my people,” they will be called “sons of the living God” — a promise Paul and Peter apply to the people God gathers in Christ.",
    keyRefs: [["Hosea 1:8-9", "Born and named"], ["Hosea 1:10", "“Sons of the living God”"], ["Hosea 2:23", "“You are my people”"], ["Romans 9:25-26", "Quoted by Paul"], ["1 Peter 2:10", "“Now are the people of God”"]],
    speaks: [],
    story: `${NONE} I was the last child, and my name was the hardest of all: Lo-Ammi, “not my people.” It meant the LORD was saying to Israel, “I will not be yours.” But in the same breath came the turn: in the very place where they were told “You are not my people,” they would be called children of the living God. One day God would say, “You are my people,” and they would answer, “You are my God.”`,
    storyFrom: ["Hosea 1:8-10", "Hosea 2:23"] }),
];

type RawProfile = { meaning?: string; also?: string; family: string; era: string; places: string; life: [string, string][]; related: string[]; lessons: string[] };
const PROPHETS = "The 8th century BC, under Jeroboam II of Israel and Uzziah to Hezekiah of Judah";
export const HOSEA_PROFILES: Record<string, RawProfile> = {
  hosea: { meaning: "“Salvation” (the same root as Joshua and Jesus)", family: "Son of Beeri; husband of Gomer; father of Jezreel, Lo-Ruhamah and Lo-Ammi", era: PROPHETS, places: "The northern kingdom of Israel (Samaria, Bethel, Gilgal)",
    life: [["Hosea 1:1", "The word of the LORD comes to him"], ["Hosea 1:3", "Marries Gomer"], ["Hosea 1:4-9", "Names his children as God tells him"], ["Hosea 3:1", "“Go again, love a woman”"], ["Hosea 3:2", "Buys her back"], ["Hosea 11:8", "Speaks God’s “How can I give you up?”"], ["Hosea 14:9", "Ends: “the ways of the LORD are right”"]],
    related: ["gomer", "jezreel", "lo-ruhamah", "lo-ammi"], lessons: ["God’s love keeps coming after people who leave him.", "A whole life can become a message."] },
  gomer: { meaning: "Often explained as “complete” or “finished”", family: "Daughter of Diblaim; wife of Hosea; mother of Jezreel, Lo-Ruhamah and Lo-Ammi", era: PROPHETS, places: "The northern kingdom of Israel",
    life: [["Hosea 1:3", "Marries Hosea"], ["Hosea 1:3-4", "Bears Jezreel"], ["Hosea 1:6", "Bears Lo-Ruhamah"], ["Hosea 1:8-9", "Bears Lo-Ammi"], ["Hosea 3:1-2", "Bought back (most readers take Hosea 3’s woman to be Gomer)"], ["Hosea 3:3", "“You shall stay with me many days”"]],
    related: ["hosea", "jezreel", "lo-ruhamah", "lo-ammi"], lessons: ["Grace pays a price to bring someone home.", "God’s people are pictured as a bride he will not give up."] },
  jezreel: { meaning: "“God sows” (also the name of a valley and a city)", family: "Firstborn son of Hosea and Gomer; brother of Lo-Ruhamah and Lo-Ammi", era: PROPHETS, places: "Israel; named after the valley of Jezreel",
    life: [["Hosea 1:3", "Born to Hosea and Gomer"], ["Hosea 1:4", "Named Jezreel by the LORD"], ["Hosea 1:5", "The bow broken in the valley of Jezreel"], ["Hosea 1:11", "“Great will be the day of Jezreel”"], ["Hosea 2:22", "“They will respond to Jezreel”"]],
    related: ["hosea", "gomer", "lo-ruhamah", "lo-ammi"], lessons: ["Judgment is not God’s last word.", "What God scatters, he can sow again."] },
  "lo-ruhamah": { meaning: "“Not pitied” or “no mercy”", family: "Daughter of Gomer; sister of Jezreel and Lo-Ammi", era: PROPHETS, places: "The northern kingdom of Israel",
    life: [["Hosea 1:6", "Born and named Lo-Ruhamah"], ["Hosea 1:7", "Mercy promised to Judah"], ["Hosea 1:8", "Weaned"], ["Hosea 2:1", "“My loved one!” (Ruhamah)"], ["Hosea 2:23", "“I will have mercy on her who had not obtained mercy”"], ["Romans 9:25", "Paul quotes it"]],
    related: ["hosea", "gomer", "jezreel", "lo-ammi"], lessons: ["God can turn “no mercy” into mercy.", "A name is not a final sentence."] },
  "lo-ammi": { meaning: "“Not my people”", family: "Youngest son of Gomer; brother of Jezreel and Lo-Ruhamah", era: PROPHETS, places: "The northern kingdom of Israel",
    life: [["Hosea 1:8", "Born after Lo-Ruhamah is weaned"], ["Hosea 1:9", "Named Lo-Ammi"], ["Hosea 1:10", "“Sons of the living God”"], ["Hosea 2:1", "“My people!” (Ammi)"], ["Hosea 2:23", "“You are my people”"], ["Romans 9:26", "Paul quotes it"], ["1 Peter 2:10", "Peter applies it to the church"]],
    related: ["hosea", "gomer", "jezreel", "lo-ruhamah"], lessons: ["God makes outsiders his people.", "The place of rejection can become the place of belonging."] },
};
