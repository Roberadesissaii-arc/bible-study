// Bible Cinema — Job. Job 1 first (owner: "start from chapter one").
//   v1 (27 Nov 2026): approved with a 7,500 cap and published after the owner heard it ("Publish Job 1"). The narrator
//   read the LORD's words then.
//   v2 (27 Nov 2026, owner's notes after listening): the LORD has his own deep voice with a "heavenly" space and the
//   "divine" treatment (like "the sound of many waters", Rev 1:15); fewer "and said" lead-ins, so each person breaks in
//   like a drama, and the messengers overlap ("while he was still speaking"); shorter gaps; a few more effects. The
//   music, the sheep and the other beds are kept as they were (the owner loved them). Published ("Publish v2").
//   v3 (27 Nov 2026, owner after v2): music under the opening (an opening swell and the estate theme from the first
//   word), and the LORD's voice as recorded, only deeper and louder — no lowered double.
// Satan has his own voice (Callum, cool and probing, not a monster). Every spoken line is Scripture word for word
// (checked by the validator); only sounds and music are staging.
import type { Beat, Bed, Episode, Scene, Sound } from "./types";

/* ── sounds shared by the Job episodes (generated once; the cache key is the prompt) ── */
const fx = (id: string, prompt: string, extra: Partial<Sound> = {}): Sound => ({ id, layer: "sfx", provenance: "elevenlabs", model: "eleven_text_to_sound_v3", prompt, cls: "action-interpreted", ...extra });
const bedSound = (id: string, prompt: string): Sound => ({ id, layer: "environment", provenance: "elevenlabs", model: "eleven_text_to_sound_v3", seconds: 15, loop: true, prompt: `${prompt} Seamless loop. No music, no clear words.`, cls: "atmosphere" });
const music = (id: string, seconds: number, prompt: string): Sound => ({ id, layer: "music", provenance: "elevenlabs", model: "music_v2_5", seconds, cls: "atmosphere",
  prompt: `Original cinematic underscore, instrumental only: ${prompt} Ancient Near Eastern colour (oud, ney flute, frame drum, low strings), no vocals, no pop drums, not imitating any existing film score.` });
const local = (id: string, layer: Sound["layer"], recipe: string, seconds: number, note: string, loop = false): Sound => ({ id, layer, provenance: "local", recipe, seconds, loop, cls: "atmosphere", note });

export const JOB_SOUNDS: Sound[] = [
  bedSound("job-estate", "A rich herding estate on the edge of the desert at morning: many sheep bleating, camels groaning, donkeys braying far off, servants calling to each other, a warm dry wind."),
  bedSound("job-feast", "A family feast inside a large stone house: cheerful voices and laughter of brothers and sisters, cups and bowls clinking, a lyre played softly in a corner, a fire crackling."),
  bedSound("job-court", "A vast, quiet, open space: a very low steady hum like distant wind high above the earth, a faint airy shimmer, deep stillness."),
  bedSound("job-field", "Open farmland at midday: oxen pulling a wooden plough through dry soil, a ploughman's soft calls, donkeys grazing nearby, insects, a light wind."),
  fx("job-offering", "An altar fire at dawn: dry wood catching and crackling, the fire growing, a lamb bleating once nearby, the quiet of early morning. No voices, no music."),
  fx("job-raid", "Raiders on horseback sweeping across a field: galloping hooves approaching fast, shouts, oxen bellowing, the clash of a sword, then the hooves fading away. No clear words, no music."),
  fx("job-fire", "A sudden crack of lightning and a roaring fire falling from the sky onto a hillside, flames rushing through dry brush, sheep crying out, then a dying crackle. No voices, no music."),
  fx("job-wind", "A great desert windstorm hitting a stone house: a howling rushing wind, beams cracking, the roof and walls collapsing with a heavy crash, then dust settling and silence. No voices, no music."),
  fx("job-runner", "A man running hard across stony ground, ragged breathing, stumbling to a stop at a doorway. Close. No words, no music."),
  fx("job-tear", "A heavy wool robe torn by hand, a long ripping sound, then a man sinking to his knees on a dusty stone floor. Close, quiet room. No voices, no music."),
  music("mus-job-blessing", 45, "a warm, settled pastoral theme for a good man's prosperous household, gentle oud and soft strings, peaceful, unhurried, a hint of fragility."),
  music("mus-job-court", 40, "a hushed, mysterious theme for a heavenly council, sustained high strings and a low drone, grave and still, the faintest unease."),
  music("mus-job-calamity", 50, "catastrophe arriving in waves, a frame drum that quickens with each blow and low strings driving forward, dread mounting, then cutting off abruptly into silence."),
  music("mus-job-worship", 50, "grief that bows down and worships, a slow solo ney flute over soft low strings, sorrowful yet steady, ending on a quiet, reverent chord."),
  local("loc-job-room", "environment", "room-tone", 20, "Small-room tone.", true),
  // v3: the opening
  fx("job-opening", "A warm cinematic opening: one soft low drum hit and a gentle string chord with a distant ney flute that swells for three seconds, then holds and slowly fades away over the last four seconds with a long natural reverb tail, ancient and reverent, no melody.", { seconds: 8, cls: "atmosphere" }),
  // v2: more effects
  fx("job-presence", "A vast, deep swell like the roar of many waters and distant rolling thunder far above the clouds, rising slowly, holding, then settling into a low rumble. Awe-inspiring, enormous space. No voices, no music.", { cls: "atmosphere" }),
  fx("job-depart", "A cold gust of wind rushing away and fading into the distance, a dry whisper of dust, then stillness. No voices, no music."),
  fx("job-camels", "Camels groaning and bellowing as raiders drive them off at a run across the desert, many hooves, harsh distant shouts, dust, fading away. No clear words, no music."),
];

/* ── beats ── */
type Extra = Partial<Beat>;
/** the narrator reading Scripture word for word */
const N = (id: string, ref: string, text: string, extra: Extra = {}): Beat => ({ id, kind: "narration", who: "narrator", text, cls: "scripture-exact", ref, ...extra });
/** a character speaking Scripture word for word */
const L = (id: string, who: string, ref: string, text: string, extra: Extra = {}): Beat => ({ id, kind: "line", who, text, cls: "scripture-exact", ref, distance: "near", ...extra });
/** the LORD, word for word: his own voice in the heavenly space, with the divine treatment */
const G = (id: string, ref: string, text: string, extra: Extra = {}): Beat => L(id, "lord", ref, text, { distance: "close", space: "heavenly", voiceFx: "divine", gain: 4, ...extra });
const S = (id: string, sound: string, why: string, extra: Extra = {}): Beat => ({ id, kind: "sfx", sound, cls: "action-interpreted", why, distance: "mid", ...extra });
const disclaimer = (title: string, ch: string): Beat => ({ id: "1.0", kind: "narration", who: "narrator", text: `[quietly] ${title}. A dramatized adaptation, inspired by Job chapter ${ch}.`, cls: "dramatized", why: "Required disclaimer.", gap: 1.5 });
const env = (id: string, sound: string, gain = -22, extra: Partial<Bed> = {}): Bed => ({ id, layer: "environment", sound, gain, lead: 1.5, fadeIn: 1.5, fadeOut: 2, duck: true, loop: true, ...extra });
const mus = (id: string, sound: string, gain = -17, extra: Partial<Bed> = {}): Bed => ({ id, layer: "music", sound, gain, fadeIn: 3, fadeOut: 3, duck: true, ...extra });
const sc = (id: string, title: string, ref: string, purpose: string, preset: string, beds: Bed[], beats: Beat[]): Scene => ({ id, title, ref, purpose, preset, beds, beats });

const CAST = { narrator: "narrator:george", lord: "the-lord@cinema", job: "job@cinema", satan: "support:satan", m1: "support:messenger-1", m2: "support:messenger-2", m3: "support:messenger-3", m4: "support:messenger-4" };
const MIX = { duckMusic: 9, duckEnvironment: 6, musicGain: 9, environmentGain: 5 };
// where each episode stands; the published render is served from Storage (published.json says which version)
const PUBLISHED = new Set<number>([1]);
const VERSION: Record<number, number> = { 1: 3 }; // v3 published (owner: "Publish v3")
const LAST: Record<number, number> = { 1: 22 };
const WORD: Record<number, string> = { 1: "one" };
const ep = (n: number, title: string, genre: Episode["genre"], synopsis: string, setting: string, scenes: Scene[]): Episode => ({
  id: `JOB-${n}`, version: VERSION[n] ?? 1, title, translation: "WEB", refs: [`JOB ${n}:1-${LAST[n]}`], genre, status: PUBLISHED.has(n) ? "published" : "script-approved", synopsis, setting,
  disclaimer: `${title} is a dramatized adaptation inspired by Job chapter ${WORD[n]}. It is not a word-for-word reading of the Bible.`,
  cast: CAST, sounds: JOB_SOUNDS, mix: MIX, scenes,
});

export const JOB_1 = ep(1, "The LORD Gave", "historical-narrative",
  "Job of Uz is blameless, upright and the greatest man of the east. Before the LORD, Satan asks whether Job fears God for nothing. In one day four messengers come, each with worse news; Job tears his robe, falls to the ground and worships.",
  "The land of Uz, east of Israel, in the days of the patriarchs; Job’s estate, his eldest son’s house, and the council before the LORD.", [
  sc("s1", "A man in the land of Uz", "JOB 1:1-5", "A blameless man, his great household, and his prayers for his children.", "camp-morning", [env("b1-estate", "job-estate", -21), mus("b1-blessing", "mus-job-blessing", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("The LORD Gave", "one"),
    S("0.1", "job-opening", "The opening of the episode (staging, before the story begins).", { at: "1.0.start", offset: -1.5, distance: "close", gain: -2 }),
    N("1.1", "JOB 1:1", "[warm, unhurried] There was a man in the land of Uz, whose name was Job. That man was blameless and upright, and one who feared God, and turned away from evil.", { gap: 0.8 }),
    N("1.2", "JOB 1:2-3", "There were born to him seven sons and three daughters. His possessions also were seven thousand sheep, three thousand camels, five hundred yoke of oxen, five hundred female donkeys, and a very great household; so that this man was the greatest of all the children of the east.", { gap: 1.0 }),
    N("1.3", "JOB 1:4", "[warm] His sons went and held a feast in the house of each one on his birthday; and they sent and called for their three sisters to eat and to drink with them.", { gap: 0.8 }),
    N("1.4", "JOB 1:5", "It was so, when the days of their feasting had run their course, that Job sent and sanctified them, and rose up early in the morning, and offered burnt offerings according to the number of them all.", { gap: 0.5 }),
    S("1.5", "job-offering", "He rose early and offered burnt offerings for them all (1:5); the altar fire is staging, heard under the words.", { at: "1.4.start", offset: 5.5, distance: "mid", gain: -6 }),
    L("1.6", "job", "JOB 1:5", "[earnest, careful] It may be that my sons have sinned, and renounced God in their hearts.", { gap: 0.6 }),
    N("1.7", "JOB 1:5", "Job did so continually.", { gap: 1.8 }),
  ]),
  sc("s2", "Before the LORD", "JOB 1:6-12", "The accuser questions whether Job serves God for nothing.", "palace-hall", [env("b2-court", "job-court", -24), mus("b2-court", "mus-job-court", -18)], [
    N("2.1", "JOB 1:6", "[a hush] Now on the day when God’s sons came to present themselves before the LORD, Satan also came among them.", { gap: 1.4 }),
    S("2.2", "job-presence", "The LORD speaks; his voice is heard “like the sound of many waters” (Rev 1:15), a swell under his first words.", { at: "2.1.end", offset: 0.1, distance: "far", gain: -5 }),
    G("2.3", "JOB 1:7", "[slow, majestic] Where have you come from?", { gap: 0.5 }),
    L("2.4", "satan", "JOB 1:7", "[cool, casual] From going back and forth on the earth, and from walking up and down in it.", { distance: "mid", gap: 0.6 }),
    G("2.5", "JOB 1:8", "[warm, majestic] Have you considered my servant, Job? For there is no one like him on the earth, a blameless and an upright man, one who fears God, and turns away from evil.", { gap: 0.5 }),
    L("2.6", "satan", "JOB 1:9-11", "[sly, probing] Does Job fear God for nothing? Haven’t you made a hedge around him, and around his house, and around all that he has, on every side? You have blessed the work of his hands, and his substance is increased in the land. [low, challenging] But stretch out your hand now, and touch all that he has, and he will renounce you to your face.", { distance: "mid", gap: 0.7 }),
    G("2.7", "JOB 1:12", "[firm, majestic] Behold, all that he has is in your power. Only on himself don’t stretch out your hand.", { gap: 0.8 }),
    N("2.8", "JOB 1:12", "[ominous] So Satan went out from the presence of the LORD.", { gap: 2.2 }),
    S("2.9", "job-depart", "Satan went out from the presence of the LORD (1:12); the cold wind leaving is staging.", { at: "2.8.end", offset: -0.4, distance: "mid", gain: -4 }),
  ]),
  sc("s3", "I alone have escaped", "JOB 1:13-19", "Four messengers in one day, each breaking in while the last is still speaking.", "camp-morning", [env("b3-feast", "job-feast", -22, { to: "3.1" }), env("b3-field", "job-field", -23, { from: "3.2" }), mus("b3-calamity", "mus-job-calamity", -18, { from: "3.2" })], [
    N("3.1", "JOB 1:13", "[quietly, foreboding] It fell on a day when his sons and his daughters were eating and drinking wine in their oldest brother’s house,", { gap: 0.6 }),
    S("3.2", "job-runner", "A messenger came to Job (1:14); the running steps are staging.", { distance: "near", gap: 0 }),
    N("3.3", "JOB 1:14", "that a messenger came to Job, and said,", { gap: 0.2 }),
    L("3.4", "m1", "JOB 1:14-15", "[breathless] The oxen were plowing, and the donkeys feeding beside them, and the Sabeans attacked, and took them away. Yes, they have killed the servants with the edge of the sword, and I alone have escaped to tell you.", { gap: 0 }),
    S("3.5", "job-raid", "The Sabeans attacked and took the oxen and donkeys (1:15); heard under the messenger's words.", { at: "3.4.start", offset: 2.0, distance: "far", gain: -9 }),
    // “While he was still speaking, another also came” (1:16, 17, 18): each messenger breaks in over the end of the last
    S("3.6", "job-runner", "Another came while he was still speaking (1:16); running steps arriving.", { at: "3.4.end", offset: -2.2, distance: "mid", gain: -3 }),
    L("3.7", "m2", "JOB 1:16", "[panicked] The fire of God has fallen from the sky, and has burned up the sheep and the servants, and consumed them, and I alone have escaped to tell you.", { overlap: 0.5, pan: 0.15, gap: 0 }),
    S("3.8", "job-fire", "The fire of God fell from the sky on the sheep (1:16); heard under the messenger's words.", { at: "3.7.start", offset: 1.0, distance: "far", gain: -9 }),
    S("3.9", "job-runner", "Another came while he was still speaking (1:17); running steps arriving.", { at: "3.7.end", offset: -2.2, distance: "mid", gain: -3 }),
    L("3.10", "m3", "JOB 1:17", "[desperate] The Chaldeans made three bands, and swept down on the camels, and have taken them away, yes, and killed the servants with the edge of the sword; and I alone have escaped to tell you.", { overlap: 0.5, pan: -0.15, gap: 0.2 }),
    S("3.11", "job-camels", "The Chaldeans swept down on the camels (1:17); heard under the messenger's words.", { at: "3.10.start", offset: 1.2, distance: "far", gain: -9 }),
    N("3.12", "JOB 1:18", "[slower, dread] While he was still speaking, there came also another, and said,", { gap: 0.3 }),
    L("3.13", "m4", "JOB 1:18-19", "[broken] Your sons and your daughters were eating and drinking wine in their oldest brother’s house, and behold, there came a great wind from the wilderness, and struck the four corners of the house, and it fell on the young men, and they are dead.", { gap: 0.2 }),
    S("3.14", "job-wind", "A great wind struck the four corners of the house and it fell (1:19); heard as he tells it.", { distance: "far", gain: -6, gap: 0.3 }),
    L("3.15", "m4", "JOB 1:19", "[barely holding together] I alone have escaped to tell you.", { gap: 2.5 }),
  ]),
  sc("s4", "The LORD gave", "JOB 1:20-22", "Job grieves, falls to the ground and worships.", "small-house", [env("b4-room", "loc-job-room", -28), mus("b4-worship", "mus-job-worship", -17, { from: "4.2", tail: 3 })], [
    N("4.1", "JOB 1:20", "[slow, heavy] Then Job arose, and tore his robe,", { gap: 2.2 }),
    S("4.2", "job-tear", "Job tore his robe and fell down on the ground (1:20); the sound of it is staging.", { at: "4.1.end", offset: -0.2, distance: "near" }),
    N("4.3", "JOB 1:20-21", "and shaved his head, and fell down on the ground, and worshiped. He said,", { gap: 0.7 }),
    L("4.4", "job", "JOB 1:21", "[quiet, grieving] Naked I came out of my mother’s womb, and naked will I return there. The LORD gave, and the LORD has taken away. [a breath, reverent] Blessed be the LORD’s name.", { distance: "close", gap: 1.8 }),
    N("4.5", "JOB 1:22", "[slow, concluding] In all this, Job didn’t sin, nor charge God with wrongdoing.", { gap: 3.0 }),
  ]),
]);

export const JOB_EPISODES: Episode[] = [JOB_1];
