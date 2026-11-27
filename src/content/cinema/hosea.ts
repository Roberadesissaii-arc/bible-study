// Bible Cinema — Hosea 1–14. Script v1 (27 Nov 2026), approved by the owner ("Publish and make all", after hearing Hosea 1).
// Owner's choices in chat: one episode per chapter, like Daniel; the LORD's words are delivered by Hosea, the prophet,
// as a prophet speaks them to Israel ("says the LORD") — no voice is cast as God. The narrator reads the framing
// story (and "the LORD said to Hosea" in chapter 1); "the people" speak Israel's own words where Scripture quotes
// them (6:1–3, 8:2, 10:3, 12:8, 14:2–3). Most lines are Scripture word for word (checked by the validator), shortened
// to selected verses; Gomer and the children have no lines, because Scripture gives them none.
import type { Beat, Bed, Episode, Scene, Sound } from "./types";

/* ── sounds shared by every Hosea episode (generated once; the cache key is the prompt) ── */
const fx = (id: string, prompt: string, extra: Partial<Sound> = {}): Sound => ({ id, layer: "sfx", provenance: "elevenlabs", model: "eleven_text_to_sound_v3", prompt, cls: "action-interpreted", ...extra });
const bedSound = (id: string, prompt: string): Sound => ({ id, layer: "environment", provenance: "elevenlabs", model: "eleven_text_to_sound_v3", seconds: 15, loop: true, prompt: `${prompt} Seamless loop. No music, no clear words.`, cls: "atmosphere" });
const music = (id: string, seconds: number, prompt: string): Sound => ({ id, layer: "music", provenance: "elevenlabs", model: "music_v2_5", seconds, cls: "atmosphere",
  prompt: `Original cinematic underscore, instrumental only: ${prompt} Ancient Near Eastern colour (oud, ney flute, frame drum, low strings), no vocals, no pop drums, not imitating any existing film score.` });
const local = (id: string, layer: Sound["layer"], recipe: string, seconds: number, note: string, loop = false): Sound => ({ id, layer, provenance: "local", recipe, seconds, loop, cls: "atmosphere", note });

export const HOSEA_SOUNDS: Sound[] = [
  bedSound("hos-village", "A small hill village in ancient Israel by day: goats bleating far off, a woman grinding grain on a stone quern, a rooster, wind moving through olive trees, children playing in the distance."),
  bedSound("hos-house", "Inside a small stone house in an ancient village in the evening: an oil lamp hissing softly, a clay pot set down, a baby breathing and stirring, crickets outside the open door."),
  bedSound("hos-vineyard", "Terraced hillside vineyards in summer: bees humming among the vines, a warm wind through the leaves, a distant worker's pruning knife, birds in the terraces."),
  bedSound("hos-wilderness", "An empty wilderness of dry hills: a steady soft wind over stones and sand, a lone bird calling far away, a great quiet open space."),
  bedSound("hos-market", "The busy street of an ancient hill city: a murmuring crowd, merchants' scales clinking, donkeys and carts on stone, sandals passing, a dog barking far off."),
  bedSound("hos-high-place", "A hilltop shrine among oak trees: wind in the branches, a crackling sacrificial fire, smoke, and far below the muffled drums and rattles of a festival crowd."),
  bedSound("hos-threshing", "A threshing floor on a hill at harvest: a wooden sledge dragged over grain, oxen hooves, a winnowing fork tossing chaff into the wind, workers far off."),
  bedSound("hos-oven", "A baker's clay oven at night in an ancient town: a low fire glowing and crackling, coals shifting, a quiet street outside, the oven's heat ticking."),
  bedSound("hos-east-wind", "A hot east wind sweeping in from the desert over open hills: strong gusts, dust and sand hissing over rocks, a dry rushing roar rising and falling."),
  fx("hos-baby-cry", "A newborn baby's first cries inside a small stone house, a woman's tired breathing and soft cloth being wrapped, a quiet room. No words, no music.", { cls: "action-interpreted" }),
  fx("hos-door", "A heavy wooden house door pulled open on old hinges and closed again, footsteps going out onto a stone path, then quiet. No voices, no music."),
  fx("hos-silver", "Pieces of silver counted one by one onto a wooden table in a market, then a heavy sack of barley set down on stone. Close. No voices, no music."),
  fx("hos-shofar", "A ram's horn trumpet blown hard on a hilltop, a long rising blast echoing across the valley, then a second shorter blast. Outdoors, distant hills. No voices, no music."),
  fx("hos-lion", "A lion roaring among rocky hills, a deep powerful roar echoing off the slopes, then a low rumbling growl fading. Outdoors. No voices, no music."),
  fx("hos-dove", "A dove flapping its wings and taking off from a stone wall, cooing softly, wings fading into the sky. Outdoors, quiet morning. No voices, no music."),
  fx("hos-rain", "Gentle spring rain beginning to fall on dry fields and leaves, growing into a steady soft rain, distant thunder rolling once. Outdoors. No voices, no music."),
  music("mus-hos-love", 50, "an aching, tender love theme for a husband who keeps loving an unfaithful wife, solo oud over soft strings, intimate and sorrowful, warm."),
  music("mus-hos-judgment", 45, "a grave, foreboding theme of coming judgment on a kingdom, low strings and a slow frame drum, heavy and restrained, ending unresolved."),
  music("mus-hos-lament", 50, "a lament for a people who have wandered away, a solo ney flute over a low drone, mournful and slow."),
  music("mus-hos-hope", 50, "dawn and homecoming after long sorrow, strings rising slowly with a gentle ney melody, warm and hopeful, a luminous resolution."),
  local("loc-hos-wind", "environment", "wind", 30, "Wind over open hills.", true),
  local("loc-hos-room", "environment", "room-tone", 20, "Small-room tone.", true),
];

/* ── beats ── */
type Extra = Partial<Beat>;
/** a word-for-word line of Scripture by Hosea (the LORD's words, delivered by the prophet) */
const H = (id: string, ref: string, text: string, extra: Extra = {}): Beat => ({ id, kind: "line", who: "hosea", text, cls: "scripture-exact", ref, distance: "near", ...extra });
/** the narrator reading Scripture word for word */
const N = (id: string, ref: string, text: string, extra: Extra = {}): Beat => ({ id, kind: "narration", who: "narrator", text, cls: "scripture-exact", ref, ...extra });
/** the people of Israel, in the words Scripture puts in their mouths */
const P = (id: string, ref: string, text: string, extra: Extra = {}): Beat => ({ id, kind: "line", who: "israel", text, cls: "scripture-exact", ref, distance: "mid", pan: -0.15, ...extra });
const S = (id: string, sound: string, why: string, extra: Extra = {}): Beat => ({ id, kind: "sfx", sound, cls: "action-interpreted", why, distance: "mid", ...extra });
const disclaimer = (title: string, ch: string): Beat => ({ id: "1.0", kind: "narration", who: "narrator", text: `[quietly] ${title}. A dramatized adaptation, inspired by Hosea chapter ${ch}.`, cls: "dramatized", why: "Required disclaimer.", gap: 1.5 });
const env = (id: string, sound: string, gain = -22, extra: Partial<Bed> = {}): Bed => ({ id, layer: "environment", sound, gain, lead: 1.5, fadeIn: 1.5, fadeOut: 2, duck: true, loop: true, ...extra });
const mus = (id: string, sound: string, gain = -17, extra: Partial<Bed> = {}): Bed => ({ id, layer: "music", sound, gain, fadeIn: 3, fadeOut: 3, duck: true, ...extra });
const sc = (id: string, title: string, ref: string, purpose: string, preset: string, beds: Bed[], beats: Beat[]): Scene => ({ id, title, ref, purpose, preset, beds, beats });

const CAST = { narrator: "narrator:george", hosea: "hosea@cinema", israel: "support:israel" };
const MIX = { duckMusic: 9, duckEnvironment: 6, musicGain: 9, environmentGain: 5 };
// where each episode stands (owner's "Publish and make all", 27 Nov 2026); the published render is served from Storage
const PUBLISHED = new Set<number>([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
const ep = (n: number, title: string, genre: Episode["genre"], synopsis: string, setting: string, scenes: Scene[]): Episode => ({
  id: `HOS-${n}`, version: 1, title, translation: "WEB", refs: [`HOS ${n}:1-${LAST[n]}`], genre, status: PUBLISHED.has(n) ? "published" : "script-approved", synopsis, setting,
  disclaimer: `${title} is a dramatized adaptation inspired by Hosea chapter ${WORD[n]}. It is not a word-for-word reading of the Bible.`,
  cast: CAST, sounds: HOSEA_SOUNDS, mix: MIX, scenes,
});
const LAST: Record<number, number> = { 1: 11, 2: 23, 3: 5, 4: 19, 5: 15, 6: 11, 7: 16, 8: 14, 9: 17, 10: 15, 11: 12, 12: 14, 13: 16, 14: 9 };
const WORD: Record<number, string> = { 1: "one", 2: "two", 3: "three", 4: "four", 5: "five", 6: "six", 7: "seven", 8: "eight", 9: "nine", 10: "ten", 11: "eleven", 12: "twelve", 13: "thirteen", 14: "fourteen" };

export const HOS_1 = ep(1, "Hosea’s Children", "historical-narrative",
  "The LORD tells Hosea to marry, and he takes Gomer the daughter of Diblaim. Three children are born, and each name is a word to Israel: Jezreel, Lo-Ruhamah, Lo-Ammi. Then the turn: “sons of the living God.”",
  "The northern kingdom of Israel in the 8th century BC, in the days of Jeroboam II; a hill village and Hosea’s house.", [
  sc("s1", "The word to Hosea", "HOS 1:1-3", "The prophet called, and the marriage the LORD commands.", "camp-morning", [env("b1-village", "hos-village", -20), mus("b1-love", "mus-hos-love", -18, { from: "1.2" })], [
    disclaimer("Hosea’s Children", "one"),
    N("1.1", "HOS 1:1", "[warm, low] The LORD’s word that came to Hosea the son of Beeri, in the days of Uzziah, Jotham, Ahaz, and Hezekiah, kings of Judah, and in the days of Jeroboam the son of Joash, king of Israel.", { gap: 1.0 }),
    N("1.2", "HOS 1:2", "When the LORD spoke at first by Hosea, the LORD said to Hosea, [grave] “Go, take for yourself a wife of prostitution and children of unfaithfulness; for the land commits great adultery, forsaking the LORD.”", { gap: 1.0 }),
    N("1.3", "HOS 1:3", "[quietly] So he went and took Gomer the daughter of Diblaim;", { gap: 1.5 }),
  ]),
  sc("s2", "Three children", "HOS 1:3-9", "Three births, and three names that carry God’s word.", "small-house", [env("b2-house", "hos-house", -22), mus("b2-love", "mus-hos-love", -19, { from: "2.3" })], [
    S("2.1", "hos-baby-cry", "She bore him a son (1:3); the newborn’s cry is staging.", { distance: "near" }),
    N("2.2", "HOS 1:3", "and she conceived, and bore him a son."),
    N("2.3", "HOS 1:4", "The LORD said to him, [grave] “Call his name Jezreel, for yet a little while, and I will avenge the blood of Jezreel on the house of Jehu, and will cause the kingdom of the house of Israel to cease.", { gap: 0.6 }),
    { id: "2.4", kind: "line", who: "hosea", text: "[softly] Jezreel.", cls: "scripture-paraphrase", ref: "HOS 1:4", why: "Hosea gives the child the name the LORD tells him to call him (1:4).", distance: "close", gap: 1.2 },
    S("2.5", "hos-baby-cry", "She bore a daughter (1:6); the cry is staging.", { distance: "near", gain: -3 }),
    N("2.6", "HOS 1:6", "She conceived again, and bore a daughter. Then he said to him, [sorrowful] “Call her name Lo-Ruhamah, for I will no longer have mercy on the house of Israel, that I should in any way pardon them.", { gap: 0.6 }),
    { id: "2.7", kind: "line", who: "hosea", text: "[barely a whisper] Lo-Ruhamah.", cls: "scripture-paraphrase", ref: "HOS 1:6", why: "Hosea names his daughter as the LORD says (1:6).", distance: "close", gap: 1.2 },
    N("2.8", "HOS 1:8", "Now when she had weaned Lo-Ruhamah, she conceived, and bore a son."),
    N("2.9", "HOS 1:9", "He said, [very quietly] “Call his name Lo-Ammi, for you are not my people, and I will not be yours.", { gap: 0.6 }),
    { id: "2.10", kind: "line", who: "hosea", text: "[broken] Lo-Ammi. Not my people.", cls: "scripture-paraphrase", ref: "HOS 1:9", why: "The name and its meaning, as the LORD gives them (1:9).", distance: "close", gap: 2.0 },
  ]),
  sc("s3", "Sons of the living God", "HOS 1:10-11", "In the same breath, a promise: the names will be reversed.", "mountain", [env("b3-wind", "loc-hos-wind", -26), mus("b3-hope", "mus-hos-hope", -16, { tail: 3 })], [
    H("3.1", "HOS 1:10", "[hope rising] Yet the number of the children of Israel will be as the sand of the sea, which can’t be measured or counted;"),
    H("3.2", "HOS 1:10", "and it will come to pass that, in the place where it was said to them, ‘You are not my people,’ they will be called ‘sons of the living God.’", { gap: 0.8 }),
    H("3.3", "HOS 1:11", "[building] The children of Judah and the children of Israel will be gathered together, and they will appoint themselves one head, and will go up from the land; [triumphant] for great will be the day of Jezreel.", { gap: 3.0 }),
  ]),
]);

export const HOS_2 = ep(2, "A Door of Hope", "prophecy",
  "An unfaithful wife goes after her lovers, and her husband hedges her way with thorns. Then the LORD says he will bring her into the wilderness, speak tenderly to her, and betroth her to himself forever.",
  "Hosea’s house and the hills of Israel, where the people give the LORD’s grain and wine to Baal.", [
  sc("s1", "Contend with your mother", "HOS 2:1-5", "The prophet’s house becomes the picture of the nation.", "small-house", [env("b1-house", "hos-house", -24), mus("b1-lament", "mus-hos-lament", -18, { from: "1.2" })], [
    disclaimer("A Door of Hope", "two"),
    H("1.1", "HOS 2:1", "[warm, urgent] Say to your brothers, ‘My people!’ and to your sisters, ‘My loved one!’", { gap: 0.8 }),
    H("1.2", "HOS 2:2", "[pleading, then hard] Contend with your mother! Contend, for she is not my wife, neither am I her husband;"),
    H("1.3", "HOS 2:5", "[bitter] For their mother has played the prostitute. She who conceived them has done shamefully; for she said, ‘I will go after my lovers, who give me my bread and my water, my wool and my flax, my oil and my drink.’", { gap: 0.8 }),
    S("1.4", "hos-door", "She said she would go after her lovers (2:5); the door closing behind her is staging.", { distance: "near", gap: 1.5 }),
  ]),
  sc("s2", "A hedge of thorns", "HOS 2:6-13", "The LORD blocks her way and takes back the gifts she gave to Baal.", "mountain", [env("b2-vines", "hos-vineyard", -21), mus("b2-judgment", "mus-hos-judgment", -19)], [
    H("2.1", "HOS 2:6", "[firm] Therefore behold, I will hedge up your way with thorns, and I will build a wall against her, that she can’t find her way."),
    H("2.2", "HOS 2:7", "She will follow after her lovers, but she won’t overtake them; and she will seek them, but won’t find them. [softer] Then she will say, ‘I will go and return to my first husband, for then it was better with me than now.’", { gap: 0.8 }),
    H("2.3", "HOS 2:8", "[wounded] For she didn’t know that I gave her the grain, the new wine, and the oil, and multiplied to her silver and gold, which they used for Baal."),
    H("2.4", "HOS 2:13", "[slow, aching] and went after her lovers and forgot me,” says the LORD.", { gap: 2.0 }),
  ]),
  sc("s3", "A door of hope", "HOS 2:14-23", "The turn: tenderness in the wilderness, and a betrothal forever.", "open-plain-night", [env("b3-wild", "hos-wilderness", -24), mus("b3-hope", "mus-hos-hope", -16, { tail: 3 })], [
    H("3.1", "HOS 2:14", "[tender, very gentle] Therefore behold, I will allure her, and bring her into the wilderness, and speak tenderly to her.", { distance: "close" }),
    H("3.2", "HOS 2:15", "I will give her vineyards from there, and the valley of Achor for a door of hope;", { distance: "close" }),
    H("3.3", "HOS 2:16", "that you will call me ‘my husband,’ and no longer call me ‘my master.’", { distance: "close", gap: 0.8 }),
    H("3.4", "HOS 2:19", "[intimate] I will betroth you to me forever. Yes, I will betroth you to me in righteousness, in justice, in loving kindness, and in compassion.", { distance: "close" }),
    H("3.5", "HOS 2:20", "I will even betroth you to me in faithfulness; and you shall know the LORD.", { distance: "close", gap: 1.0 }),
    H("3.6", "HOS 2:23", "[overflowing] and I will have mercy on her who had not obtained mercy; and I will tell those who were not my people, ‘You are my people;’"),
    P("3.7", "HOS 2:23", "[answering, joyful] You are My God!", { gap: 3.0 }),
  ]),
]);

export const HOS_3 = ep(3, "Go Again, Love", "historical-narrative",
  "The LORD tells Hosea to go again and love a woman loved by another, as the LORD loves Israel. Hosea buys her back for fifteen pieces of silver and barley, and tells her: you shall stay with me many days.",
  "A market in the northern kingdom of Israel, then Hosea’s house.", [
  sc("s1", "Bought back", "HOS 3:1-3", "Love that pays the price.", "city-street-stone", [env("b1-market", "hos-market", -20), mus("b1-love", "mus-hos-love", -17, { from: "1.3" })], [
    disclaimer("Go Again, Love", "three"),
    H("1.1", "HOS 3:1", "[quiet, personal] The LORD said to me, [gentle, firm] “Go again, love a woman loved by another, and an adulteress, even as the LORD loves the children of Israel, though they turn to other gods, and love cakes of raisins.”", { distance: "close", gap: 1.2 }),
    { id: "1.2", kind: "sfx", sound: "hos-silver", cls: "action-stated", ref: "HOS 3:2", distance: "close" },
    H("1.3", "HOS 3:2", "So I bought her for myself for fifteen pieces of silver and a homer and a half of barley.", { distance: "close", gap: 1.2 }),
    H("1.4", "HOS 3:3", "[tender, steady] You shall stay with me many days. You shall not play the prostitute, and you shall not be with any other man. I will also be so toward you.", { distance: "intimate", gap: 2.0 }),
  ]),
  sc("s2", "Many days", "HOS 3:4-5", "What the marriage means for Israel: a long waiting, then return.", "mountain", [env("b2-wind", "loc-hos-wind", -26), mus("b2-hope", "mus-hos-hope", -16, { tail: 3 })], [
    H("2.1", "HOS 3:4", "[slow, grave] For the children of Israel shall live many days without king, without prince, without sacrifice, without sacred stone, and without ephod or idols.", { gap: 1.0 }),
    H("2.2", "HOS 3:5", "[hope rising] Afterward the children of Israel shall return and seek the LORD their God, and David their king, [reverent] and shall come with trembling to the LORD and to his blessings in the last days.", { gap: 3.0 }),
  ]),
]);

export const HOS_4 = ep(4, "No Knowledge of God", "prophecy",
  "The LORD brings a charge against the land: no truth, no goodness, no knowledge of God. His people are destroyed for lack of knowledge, and they ask a stick of wood for answers.",
  "A street in Samaria, then the hilltop shrines under the oaks.", [
  sc("s1", "The charge", "HOS 4:1-3", "The LORD’s case against the land.", "city-street-stone", [env("b1-street", "hos-market", -22), mus("b1-judgment", "mus-hos-judgment", -18, { from: "1.2" })], [
    disclaimer("No Knowledge of God", "four"),
    H("1.1", "HOS 4:1", "[a summons] Hear the LORD’s word, you children of Israel, for the LORD has a charge against the inhabitants of the land: [grave] “Indeed there is no truth, nor goodness, nor knowledge of God in the land.", { distance: "mid", gap: 0.8 }),
    H("1.2", "HOS 4:2", "There is cursing, lying, murder, stealing, and committing adultery; they break boundaries, and bloodshed causes bloodshed."),
    H("1.3", "HOS 4:3", "[mourning] Therefore the land will mourn, and everyone who dwells in it will waste away, with all living things in her, even the animals of the field and the birds of the sky; yes, the fish of the sea also die.", { gap: 1.5 }),
  ]),
  sc("s2", "Like people, like priest", "HOS 4:4-10", "Those who should teach God’s law have forgotten it.", "city-street-stone", [env("b2-street", "hos-market", -24)], [
    H("2.1", "HOS 4:6", "[slow, weighed] My people are destroyed for lack of knowledge. Because you have rejected knowledge, I will also reject you, that you may be no priest to me. Because you have forgotten your God’s law, I will also forget your children.", { gap: 1.0 }),
    H("2.2", "HOS 4:9", "It will be like people, like priest; and I will punish them for their ways, and will repay them for their deeds."),
    H("2.3", "HOS 4:10", "[weary] They will eat, and not have enough. They will play the prostitute, and will not increase; because they have abandoned listening to the LORD.", { gap: 1.5 }),
  ]),
  sc("s3", "Under the oaks", "HOS 4:11-19", "Idols on the hills, and a stubborn heifer.", "mountain", [env("b3-shrine", "hos-high-place", -20), mus("b3-lament", "mus-hos-lament", -18, { tail: 3 })], [
    H("3.1", "HOS 4:11", "[quietly] Prostitution, wine, and new wine take away understanding."),
    H("3.2", "HOS 4:12", "[scornful] My people consult with their wooden idol, and answer to a stick of wood. Indeed the spirit of prostitution has led them astray, and they have been unfaithful to their God."),
    H("3.3", "HOS 4:13", "They sacrifice on the tops of the mountains, and burn incense on the hills, under oaks, poplars, and terebinths, because its shade is good.", { gap: 0.8 }),
    H("3.4", "HOS 4:16", "[exasperated] For Israel has behaved extremely stubbornly, like a stubborn heifer."),
    H("3.5", "HOS 4:17", "[curt, final] Ephraim is joined to idols. Leave him alone!", { gap: 3.0 }),
  ]),
]);

export const HOS_5 = ep(5, "Blow the Trumpet", "prophecy",
  "Judgment falls on priests, people and king. The alarm sounds in Gibeah and Ramah, and the LORD becomes like a lion — then withdraws to wait until they seek his face.",
  "The towns and hills of Benjamin, on the border between Israel and Judah.", [
  sc("s1", "Listen, you priests", "HOS 5:1-7", "A summons to the leaders who led the people astray.", "city-street-stone", [env("b1-street", "hos-market", -22), mus("b1-judgment", "mus-hos-judgment", -18)], [
    disclaimer("Blow the Trumpet", "five"),
    H("1.1", "HOS 5:1", "[commanding, loud] Listen to this, you priests! Listen, house of Israel, and give ear, house of the king! For the judgment is against you;", { distance: "mid", gap: 0.8 }),
    H("1.2", "HOS 5:4", "[sorrowful] Their deeds won’t allow them to turn to their God, for the spirit of prostitution is within them, and they don’t know the LORD."),
    H("1.3", "HOS 5:6", "[slow, empty] They will go with their flocks and with their herds to seek the LORD, but they won’t find him. He has withdrawn himself from them.", { gap: 1.5 }),
  ]),
  sc("s2", "The alarm", "HOS 5:8-12", "The war horn on the hills of Benjamin.", "mountain", [env("b2-wind", "loc-hos-wind", -22)], [
    S("2.1", "hos-shofar", "“Blow the cornet in Gibeah” (5:8); the horn is heard as the alarm the verse calls for.", { distance: "far" }),
    H("2.2", "HOS 5:8", "[urgent, an alarm] Blow the cornet in Gibeah, and the trumpet in Ramah! Sound a battle cry at Beth Aven, behind you, Benjamin!", { distance: "mid", gap: 1.0 }),
    H("2.3", "HOS 5:12", "[low menace] Therefore I am to Ephraim like a moth, and to the house of Judah like rottenness.", { gap: 1.5 }),
  ]),
  sc("s3", "Like a lion", "HOS 5:13-15", "No help from Assyria; the LORD himself will tear — and wait.", "mountain", [env("b3-wind", "loc-hos-wind", -24), mus("b3-judgment", "mus-hos-judgment", -17, { tail: 3 })], [
    H("3.1", "HOS 5:13", "[scornful] When Ephraim saw his sickness, and Judah his wound, then Ephraim went to Assyria, and sent to King Jareb: but he is not able to heal you, neither will he cure you of your wound."),
    S("3.2", "hos-lion", "The LORD says he will be to Ephraim like a lion (5:14); the roar sounds the image.", { distance: "far" }),
    H("3.3", "HOS 5:14", "[fierce] For I will be to Ephraim like a lion, and like a young lion to the house of Judah. I myself will tear in pieces and go away. I will carry off, and there will be no one to deliver.", { gap: 1.2 }),
    H("3.4", "HOS 5:15", "[quiet, waiting] I will go and return to my place, until they acknowledge their offense, and seek my face. In their affliction they will seek me earnestly.", { distance: "close", gap: 3.0 }),
  ]),
]);

export const HOS_6 = ep(6, "Let’s Return", "prophecy",
  "“Come! Let’s return to the LORD,” the people say. But their love is like a morning cloud, and the LORD answers: I desire mercy, and not sacrifice.",
  "A gathering of the people in a hill town of Israel.", [
  sc("s1", "Come, let’s return", "HOS 6:1-3", "The people’s song of return.", "city-street-stone", [env("b1-village", "hos-village", -22), mus("b1-hope", "mus-hos-hope", -18)], [
    disclaimer("Let’s Return", "six"),
    P("1.1", "HOS 6:1", "[hopeful, inviting] Come! Let’s return to the LORD; for he has torn us to pieces, and he will heal us; he has injured us, and he will bind up our wounds."),
    P("1.2", "HOS 6:2", "[warm, rising] After two days he will revive us. On the third day he will raise us up, and we will live before him."),
    P("1.3", "HOS 6:3", "[eager] Let’s acknowledge the LORD. Let’s press on to know the LORD. As surely as the sun rises, the LORD will appear. He will come to us like the rain, like the spring rain that waters the earth."),
    S("1.4", "hos-rain", "“He will come to us like the rain” (6:3); the rain sounds the image.", { distance: "far", gap: 2.0 }),
  ]),
  sc("s2", "A morning cloud", "HOS 6:4-6", "The LORD’s sorrowful answer.", "camp-morning", [env("b2-village", "hos-village", -26), mus("b2-love", "mus-hos-love", -17)], [
    H("2.1", "HOS 6:4", "[sorrowful, searching] Ephraim, what shall I do to you? Judah, what shall I do to you? For your love is like a morning cloud, and like the dew that disappears early.", { distance: "close", gap: 1.0 }),
    H("2.2", "HOS 6:6", "[every word weighed] For I desire mercy, and not sacrifice; and the knowledge of God more than burnt offerings.", { distance: "close", gap: 1.5 }),
  ]),
  sc("s3", "Like Adam", "HOS 6:7-11", "The covenant broken, and a harvest appointed.", "mountain", [env("b3-wind", "loc-hos-wind", -24), mus("b3-judgment", "mus-hos-judgment", -18, { tail: 3 })], [
    H("3.1", "HOS 6:7", "[grieved] But they, like Adam, have broken the covenant. They were unfaithful to me there."),
    H("3.2", "HOS 6:10", "In the house of Israel I have seen a horrible thing. There is prostitution in Ephraim. Israel is defiled.", { gap: 0.8 }),
    H("3.3", "HOS 6:11", "[softer] Also, Judah, there is a harvest appointed for you, when I restore the fortunes of my people.", { gap: 3.0 }),
  ]),
]);

export const HOS_7 = ep(7, "A Pancake Not Turned", "prophecy",
  "Israel’s rulers burn like an oven, Ephraim is a pancake not turned over, and a dove without understanding flies to Egypt and Assyria — everywhere except to the LORD.",
  "Samaria at night, among the princes and the bakers’ ovens.", [
  sc("s1", "Hot as an oven", "HOS 7:1-7", "Hearts heated like an oven; kings fall, and no one calls on God.", "small-house", [env("b1-oven", "hos-oven", -20), mus("b1-judgment", "mus-hos-judgment", -19)], [
    disclaimer("A Pancake Not Turned", "seven"),
    H("1.1", "HOS 7:1", "[sorrowful] When I would heal Israel, then the iniquity of Ephraim is uncovered, also the wickedness of Samaria;"),
    H("1.2", "HOS 7:2", "They don’t consider in their hearts that I remember all their wickedness. Now their own deeds have engulfed them. They are before my face."),
    H("1.3", "HOS 7:4", "[intense] They are all adulterers. They are burning like an oven that the baker stops stirring, from the kneading of the dough, until it is leavened."),
    H("1.4", "HOS 7:7", "They are all hot as an oven, and devour their judges. All their kings have fallen. [quietly] There is no one among them who calls to me.", { gap: 1.5 }),
  ]),
  sc("s2", "A silly dove", "HOS 7:8-12", "Ephraim half-baked, and flying the wrong way.", "camp-morning", [env("b2-village", "hos-village", -24)], [
    H("2.1", "HOS 7:8", "[wry] Ephraim mixes himself among the nations. Ephraim is a pancake not turned over."),
    H("2.2", "HOS 7:9", "[sad, quiet] Strangers have devoured his strength, and he doesn’t realize it. Indeed, gray hairs are here and there on him, and he doesn’t realize it.", { gap: 0.8 }),
    S("2.3", "hos-dove", "“Ephraim is like an easily deceived dove” (7:11); the wings sound the image.", { distance: "near" }),
    H("2.4", "HOS 7:11", "[pitying] Ephraim is like an easily deceived dove, without understanding. They call to Egypt. They go to Assyria.", { gap: 1.5 }),
  ]),
  sc("s3", "A faulty bow", "HOS 7:13-16", "Woe to those who wander from the LORD.", "mountain", [env("b3-wind", "loc-hos-wind", -24), mus("b3-lament", "mus-hos-lament", -17, { tail: 3 })], [
    H("3.1", "HOS 7:13", "[anguished] Woe to them! For they have wandered from me. Destruction to them! For they have trespassed against me. [aching] Though I would redeem them, yet they have spoken lies against me.", { distance: "close" }),
    H("3.2", "HOS 7:14", "They haven’t cried to me with their heart, but they howl on their beds."),
    H("3.3", "HOS 7:16", "[grave, final] They return, but not to the Most High. They are like a faulty bow.", { gap: 3.0 }),
  ]),
]);

export const HOS_8 = ep(8, "Sow the Wind", "prophecy",
  "The trumpet sounds over the LORD’s house. Israel cries “My God, we know you!” while bowing to a calf made by a workman. They sow the wind, and they will reap the whirlwind.",
  "Samaria and its calf idol; the open fields under an east wind.", [
  sc("s1", "The trumpet", "HOS 8:1-6", "A covenant broken, and a calf that is no god.", "city-street-stone", [env("b1-street", "hos-market", -22), mus("b1-judgment", "mus-hos-judgment", -18, { from: "1.2" })], [
    disclaimer("Sow the Wind", "eight"),
    S("1.1", "hos-shofar", "“Put the trumpet to your lips!” (8:1); the horn is heard as the verse commands.", { distance: "far" }),
    H("1.2", "HOS 8:1", "[urgent] Put the trumpet to your lips! Something like an eagle is over the LORD’s house, because they have broken my covenant and rebelled against my law.", { distance: "mid" }),
    P("1.3", "HOS 8:2", "[hollow] My God, we, Israel, acknowledge you!", { gap: 0.8 }),
    H("1.4", "HOS 8:4", "[stern] They have set up kings, but not by me. They have made princes, and I didn’t approve. Of their silver and their gold they have made themselves idols, that they may be cut off."),
    H("1.5", "HOS 8:6", "[scornful] The workman made it, and it is no God; indeed, the calf of Samaria shall be broken in pieces.", { gap: 1.5 }),
  ]),
  sc("s2", "The whirlwind", "HOS 8:7-10", "What wind sown becomes.", "open-plain-night", [env("b2-wind", "hos-east-wind", -18, { duck: true })], [
    H("2.1", "HOS 8:7", "[slow, weighed] For they sow the wind, and they will reap the whirlwind.", { distance: "mid", gap: 1.2 }),
    H("2.2", "HOS 8:8", "[low] Israel is swallowed up. Now they are among the nations like a worthless thing.", { distance: "mid", gap: 1.5 }),
  ]),
  sc("s3", "Altars for sinning", "HOS 8:11-14", "A law ignored, a Maker forgotten.", "mountain", [env("b3-shrine", "hos-high-place", -22), mus("b3-lament", "mus-hos-lament", -17, { tail: 3 })], [
    H("3.1", "HOS 8:12", "[wounded] I wrote for him the many things of my law, but they were regarded as a strange thing."),
    H("3.2", "HOS 8:14", "[grave] For Israel has forgotten his Maker and built palaces; and Judah has multiplied fortified cities; but I will send a fire on his cities, and it will devour its fortresses.", { gap: 3.0 }),
  ]),
]);

export const HOS_9 = ep(9, "Days of Reckoning", "prophecy",
  "No rejoicing at the harvest: the days of reckoning have come, and the people call the prophet a fool. Once the LORD found Israel like grapes in the wilderness.",
  "A threshing floor at harvest time, and the prophet among a hostile crowd.", [
  sc("s1", "Don’t rejoice", "HOS 9:1-6", "A harvest festival without the LORD.", "mountain", [env("b1-threshing", "hos-threshing", -20), mus("b1-judgment", "mus-hos-judgment", -19, { from: "1.2" })], [
    disclaimer("Days of Reckoning", "nine"),
    H("1.1", "HOS 9:1", "[stern, warning] Don’t rejoice, Israel, to jubilation like the nations; for you were unfaithful to your God. You love the wages of a prostitute at every grain threshing floor.", { distance: "mid" }),
    H("1.2", "HOS 9:2", "The threshing floor and the wine press won’t feed them, and the new wine will fail her."),
    H("1.3", "HOS 9:5", "[searching] What will you do in the day of solemn assembly, and in the day of the feast of the LORD?", { gap: 1.5 }),
  ]),
  sc("s2", "The prophet a fool", "HOS 9:7-9", "The watchman mocked.", "city-street-stone", [env("b2-street", "hos-market", -22)], [
    H("2.1", "HOS 9:7", "[urgent] The days of visitation have come. The days of reckoning have come. Israel will consider the prophet to be a fool, and the man who is inspired to be insane, because of the abundance of your sins, and because your hostility is great.", { distance: "mid" }),
    H("2.2", "HOS 9:8", "[grave] A prophet watches over Ephraim with my God.", { gap: 1.5 }),
  ]),
  sc("s3", "Grapes in the wilderness", "HOS 9:10-17", "What Israel was, and what it chose.", "open-plain-night", [env("b3-wild", "hos-wilderness", -24), mus("b3-lament", "mus-hos-lament", -16, { tail: 3 })], [
    H("3.1", "HOS 9:10", "[tender, remembering] I found Israel like grapes in the wilderness. I saw your fathers as the first ripe in the fig tree at its first season; [grieving] but they came to Baal Peor, and consecrated themselves to the shameful thing, and became abominable like that which they loved.", { distance: "close", gap: 1.0 }),
    H("3.2", "HOS 9:11", "As for Ephraim, their glory will fly away like a bird.", { gap: 1.2 }),
    H("3.3", "HOS 9:17", "[quietly, final] My God will cast them away, because they didn’t listen to him; and they will be wanderers among the nations.", { distance: "close", gap: 3.0 }),
  ]),
]);

export const HOS_10 = ep(10, "Break Up Your Fallow Ground", "prophecy",
  "Israel is a luxuriant vine with a divided heart, and its king floats away like a twig on the water. Yet the call stands: sow righteousness, break up your fallow ground, seek the LORD.",
  "The vineyards and fields of Israel, and the calf shrine of Beth Aven.", [
  sc("s1", "A luxuriant vine", "HOS 10:1-8", "More fruit, more altars; then the fall.", "mountain", [env("b1-vines", "hos-vineyard", -20), mus("b1-judgment", "mus-hos-judgment", -19, { from: "1.3" })], [
    disclaimer("Break Up Your Fallow Ground", "ten"),
    H("1.1", "HOS 10:1", "[measured] Israel is a luxuriant vine that produces his fruit. According to the abundance of his fruit he has multiplied his altars. As their land has prospered, they have adorned their sacred stones."),
    H("1.2", "HOS 10:2", "[grave] Their heart is divided. Now they will be found guilty.", { gap: 0.8 }),
    P("1.3", "HOS 10:3", "[despairing] We have no king; for we don’t fear the LORD; and the king, what can he do for us?", { gap: 0.8 }),
    H("1.4", "HOS 10:7", "[quietly] Samaria and her king float away like a twig on the water."),
    H("1.5", "HOS 10:8", "[grave] They will tell the mountains, [desperate] “Cover us!” and the hills, “Fall on us!”", { gap: 1.5 }),
  ]),
  sc("s2", "Sow righteousness", "HOS 10:11-12", "The call in the middle of the judgment.", "camp-morning", [env("b2-village", "hos-village", -24), mus("b2-hope", "mus-hos-hope", -17)], [
    H("2.1", "HOS 10:11", "[warm, then firm] Ephraim is a trained heifer that loves to thresh, so I will put a yoke on her beautiful neck."),
    H("2.2", "HOS 10:12", "[pleading, warm] Sow to yourselves in righteousness, reap according to kindness. Break up your fallow ground, for it is time to seek the LORD, until he comes and rains righteousness on you.", { distance: "close", gap: 1.5 }),
  ]),
  sc("s3", "At daybreak", "HOS 10:13-15", "What wickedness reaps.", "mountain", [env("b3-wind", "loc-hos-wind", -24), mus("b3-judgment", "mus-hos-judgment", -18, { tail: 3 })], [
    H("3.1", "HOS 10:13", "[grave] You have plowed wickedness. You have reaped iniquity. You have eaten the fruit of lies, for you trusted in your way, in the multitude of your mighty men."),
    H("3.2", "HOS 10:15", "[slow, final] At daybreak the king of Israel will be destroyed.", { gap: 3.0 }),
  ]),
]);

export const HOS_11 = ep(11, "How Can I Give You Up?", "prophecy",
  "The LORD remembers Israel as a child: he called his son out of Egypt, taught Ephraim to walk and bent down to feed him. They turned away — and still his heart will not let them go.",
  "Hosea’s house in the evening, remembering, and the hills where the LORD will roar like a lion and his children come home.", [
  sc("s1", "When Israel was a child", "HOS 11:1-4", "A father’s memory.", "small-house", [env("b1-house", "hos-house", -24), mus("b1-love", "mus-hos-love", -17, { from: "1.1" })], [
    disclaimer("How Can I Give You Up?", "eleven"),
    H("1.1", "HOS 11:1", "[tender, remembering] When Israel was a child, then I loved him, and called my son out of Egypt.", { distance: "close", gap: 0.8 }),
    H("1.2", "HOS 11:2", "[sorrowful] They called to them, so they went from them. They sacrificed to the Baals, and burned incense to engraved images.", { distance: "close" }),
    H("1.3", "HOS 11:3", "[tender, aching] Yet I taught Ephraim to walk. I took them by their arms, but they didn’t know that I healed them.", { distance: "close" }),
    H("1.4", "HOS 11:4", "[very gentle] I drew them with cords of a man, with ties of love; and I was to them like those who lift up the yoke on their necks; and I bent down to him and I fed him.", { distance: "intimate", gap: 1.5 }),
  ]),
  sc("s2", "They refused to return", "HOS 11:5-7", "The cost of turning away.", "small-house", [env("b2-room", "loc-hos-room", -28)], [
    H("2.1", "HOS 11:5", "[grave] They won’t return into the land of Egypt; but the Assyrian will be their king, because they refused to repent.", { distance: "close" }),
    H("2.2", "HOS 11:7", "[sorrowful] My people are determined to turn from me.", { distance: "close", gap: 2.0 }),
  ]),
  sc("s3", "My heart is turned", "HOS 11:8-11", "The LORD will not give them up.", "mountain", [env("b3-wind", "loc-hos-wind", -26), mus("b3-hope", "mus-hos-hope", -16, { from: "3.2", tail: 3 })], [
    H("3.1", "HOS 11:8", "[anguished, tender] How can I give you up, Ephraim? How can I hand you over, Israel? How can I make you like Admah? How can I make you like Zeboiim? My heart is turned within me, my compassion is aroused.", { distance: "intimate", gap: 1.2 }),
    H("3.2", "HOS 11:9", "[quiet, firm] I will not execute the fierceness of my anger. I will not return to destroy Ephraim, [slow, weighed] for I am God, and not man—the Holy One among you. I will not come in wrath.", { distance: "close", gap: 1.0 }),
    S("3.3", "hos-lion", "“The LORD, who will roar like a lion” (11:10); the roar sounds the image.", { distance: "far" }),
    H("3.4", "HOS 11:10", "[rising, awe] They will walk after the LORD, who will roar like a lion; for he will roar, and the children will come trembling from the west."),
    H("3.5", "HOS 11:11", "[warm, homecoming] They will come trembling like a bird out of Egypt, and like a dove out of the land of Assyria; and I will settle them in their houses,” says the LORD.", { gap: 3.0 }),
  ]),
]);

export const HOS_12 = ep(12, "Jacob Wrestled", "prophecy",
  "Ephraim feeds on wind and keeps dishonest scales. Hosea reminds Israel of their father Jacob, who wrestled with the angel and wept and found God at Bethel: turn to your God, and wait for him continually.",
  "The east wind over Israel, and a merchant’s stall in the market.", [
  sc("s1", "Feeding on wind", "HOS 12:1-6", "Jacob’s story told to his children.", "open-plain-night", [env("b1-wind", "hos-east-wind", -21), mus("b1-hope", "mus-hos-hope", -19, { from: "1.3" })], [
    disclaimer("Jacob Wrestled", "twelve"),
    H("1.1", "HOS 12:1", "[scornful] Ephraim feeds on wind, and chases the east wind.", { distance: "mid", gap: 0.8 }),
    H("1.2", "HOS 12:3", "[storytelling] In the womb he took his brother by the heel, and in his manhood he contended with God."),
    H("1.3", "HOS 12:4", "[vivid, rising] Indeed, he struggled with the angel, and prevailed; he wept, and made supplication to him. He found him at Bethel, and there he spoke with us—"),
    H("1.4", "HOS 12:5", "[reverent, full] even the LORD, the God of Armies. The LORD is his name of renown!", { gap: 0.8 }),
    H("1.5", "HOS 12:6", "[warm, earnest] Therefore turn to your God. Keep kindness and justice, and wait continually for your God.", { distance: "close", gap: 1.5 }),
  ]),
  sc("s2", "Dishonest scales", "HOS 12:7-9", "Rich, and blind to it.", "city-street-stone", [env("b2-market", "hos-market", -20)], [
    S("2.1", "hos-silver", "“A merchant has dishonest scales in his hand” (12:7); the coins on the scale are staging.", { distance: "near" }),
    H("2.2", "HOS 12:7", "[scornful] A merchant has dishonest scales in his hand. He loves to defraud."),
    P("2.3", "HOS 12:8", "[smug] Surely I have become rich. I have found myself wealth.", { gap: 0.8 }),
    H("2.4", "HOS 12:9", "[strong, steady] But I am the LORD your God from the land of Egypt.", { gap: 1.5 }),
  ]),
  sc("s3", "By a prophet", "HOS 12:13-14", "How the LORD led them, and what Ephraim chose.", "mountain", [env("b3-wind", "loc-hos-wind", -24), mus("b3-judgment", "mus-hos-judgment", -18, { tail: 3 })], [
    H("3.1", "HOS 12:13", "[reverent] By a prophet the LORD brought Israel up out of Egypt, and by a prophet he was preserved."),
    H("3.2", "HOS 12:14", "[grave, final] Ephraim has bitterly provoked anger. Therefore his blood will be left on him, and his Lord will repay his contempt.", { gap: 3.0 }),
  ]),
]);

export const HOS_13 = ep(13, "Death, Where Are Your Plagues?", "prophecy",
  "Ephraim will vanish like morning mist. The LORD who knew them in the wilderness will meet them like a lion — and yet he will ransom them from the power of Sheol: “Death, where are your plagues?”",
  "Open hills at dawn, and the wilderness the LORD led them through.", [
  sc("s1", "Like the morning mist", "HOS 13:1-3", "A people who made their own gods.", "camp-morning", [env("b1-wind", "loc-hos-wind", -24), mus("b1-lament", "mus-hos-lament", -19)], [
    disclaimer("Death, Where Are Your Plagues?", "thirteen"),
    H("1.1", "HOS 13:1", "[grave] When Ephraim spoke, there was trembling. He exalted himself in Israel, but when he became guilty through Baal, he died."),
    H("1.2", "HOS 13:3", "[soft, fading] Therefore they will be like the morning mist, like the dew that passes away early, like the chaff that is driven with the whirlwind out of the threshing floor, and like the smoke out of the chimney.", { gap: 1.5 }),
  ]),
  sc("s2", "I knew you in the wilderness", "HOS 13:4-8", "The God who saved them, and the lion he becomes.", "open-plain-night", [env("b2-wild", "hos-wilderness", -22), mus("b2-judgment", "mus-hos-judgment", -18, { from: "2.4" })], [
    H("2.1", "HOS 13:4", "[strong, steady] Yet I am the LORD your God from the land of Egypt; and you shall acknowledge no god but me, and besides me there is no savior."),
    H("2.2", "HOS 13:5", "[tender, remembering] I knew you in the wilderness, in the land of great drought.", { distance: "close" }),
    H("2.3", "HOS 13:6", "[sorrowful] According to their pasture, so were they filled; they were filled, and their heart was exalted. Therefore they have forgotten me.", { gap: 0.8 }),
    S("2.4", "hos-lion", "“I am like a lion to them” (13:7); the roar sounds the image.", { distance: "far" }),
    H("2.5", "HOS 13:7", "[low, menacing] Therefore I am like a lion to them. Like a leopard, I will lurk by the path.", { gap: 1.5 }),
  ]),
  sc("s3", "Death, where are your plagues?", "HOS 13:9-14", "No king can save them; the LORD will redeem them from death.", "mountain", [env("b3-wind", "loc-hos-wind", -26), mus("b3-hope", "mus-hos-hope", -16, { from: "3.3", tail: 3 })], [
    H("3.1", "HOS 13:9", "[sorrowful] You are destroyed, Israel, because you are against me, against your helper."),
    H("3.2", "HOS 13:10", "[challenging] Where is your king now, that he may save you in all your cities?", { gap: 1.2 }),
    H("3.3", "HOS 13:14", "[rising, triumphant] I will ransom them from the power of Sheol. I will redeem them from death! [ringing] Death, where are your plagues? Sheol, where is your destruction?", { gap: 3.0 }),
  ]),
]);

export const HOS_14 = ep(14, "Return, Israel", "prophecy",
  "The last call: take words with you and return to the LORD. And his answer: I will heal their waywardness, I will love them freely, I will be like the dew to Israel.",
  "Dawn over the hills and vineyards of Israel.", [
  sc("s1", "Take words with you", "HOS 14:1-3", "The words to bring back to God.", "camp-morning", [env("b1-village", "hos-village", -24), mus("b1-hope", "mus-hos-hope", -19)], [
    disclaimer("Return, Israel", "fourteen"),
    H("1.1", "HOS 14:1", "[warm, pleading] Israel, return to the LORD your God; for you have fallen because of your sin.", { distance: "close", gap: 0.8 }),
    H("1.2", "HOS 14:2", "Take words with you, and return to the LORD. Tell him,", { distance: "close", gap: 0.6 }),
    P("1.3", "HOS 14:2", "[humble, praying] Forgive all our sins, and accept that which is good; so we offer bulls as we vowed of our lips."),
    P("1.4", "HOS 14:3", "[resolute] Assyria can’t save us. We won’t ride on horses; neither will we say any more to the work of our hands, ‘Our gods!’ for in you the fatherless finds mercy.", { gap: 2.0 }),
  ]),
  sc("s2", "Like the dew", "HOS 14:4-8", "The LORD’s answer: healing, love, and life.", "camp-morning", [env("b2-vines", "hos-vineyard", -22), mus("b2-hope", "mus-hos-hope", -15, { tail: 2 })], [
    H("2.1", "HOS 14:4", "[tender, healing] I will heal their waywardness. I will love them freely; for my anger is turned away from them.", { distance: "close", gap: 1.0 }),
    H("2.2", "HOS 14:5", "[gentle] I will be like the dew to Israel. He will blossom like the lily, and send down his roots like Lebanon.", { distance: "close" }),
    H("2.3", "HOS 14:6", "His branches will spread, and his beauty will be like the olive tree, and his fragrance like Lebanon.", { distance: "close" }),
    H("2.4", "HOS 14:7", "[peaceful] Men will dwell in his shade. They will revive like the grain, and blossom like the vine. Their fragrance will be like the wine of Lebanon.", { distance: "close" }),
    H("2.5", "HOS 14:8", "[tender] Ephraim, what have I to do any more with idols? I answer, and will take care of him. [warm, full] I am like a green cypress tree; from me your fruit is found.", { distance: "close", gap: 2.0 }),
  ]),
  sc("s3", "Who is wise?", "HOS 14:9", "The book’s last word.", "mountain", [env("b3-wind", "loc-hos-wind", -28, { tail: 3 })], [
    N("3.1", "HOS 14:9", "[slow, concluding] Who is wise, that he may understand these things? Who is prudent, that he may know them? For the ways of the LORD are right, and the righteous walk in them, but the rebellious stumble in them.", { gap: 3.0 }),
  ]),
]);

export const HOSEA_EPISODES: Episode[] = [HOS_1, HOS_2, HOS_3, HOS_4, HOS_5, HOS_6, HOS_7, HOS_8, HOS_9, HOS_10, HOS_11, HOS_12, HOS_13, HOS_14];
