// Bible Cinema — Job 2–42. Scripts v1 (27 Nov 2026), in the style the owner kept for Job 1 (v3): the narrator frames
// and says who answers; each speaker speaks Scripture word for word, shortened to the key verses (as for Hosea); the
// LORD in his own voice with the divine treatment (chapters 2, 38–42); music and a few sounds. Lengthened 28 Nov 2026
// (owner: "3–5 minutes or more"): Job 3–41 now carry every verse of the chapter. Owner: "create for all
// of the chapters" — "Like Job 1 v3". Status "draft": nothing is generated until the owner approves a cap (Job 2–17
// Scripture Audio has this month's budget; Cinema is recorded after the renewals). Written by a script from the WEB text.
import type { Beat, Bed, Episode, Scene, Sound } from "./types";
import { JOB_SOUNDS } from "./job";

const fx = (id: string, prompt: string, extra: Partial<Sound> = {}): Sound => ({ id, layer: "sfx", provenance: "elevenlabs", model: "eleven_text_to_sound_v3", prompt, cls: "action-interpreted", ...extra });
const bedSound = (id: string, prompt: string): Sound => ({ id, layer: "environment", provenance: "elevenlabs", model: "eleven_text_to_sound_v3", seconds: 15, loop: true, prompt: `${prompt} Seamless loop. No music, no clear words.`, cls: "atmosphere" });
const music = (id: string, seconds: number, prompt: string): Sound => ({ id, layer: "music", provenance: "elevenlabs", model: "music_v2_5", seconds, cls: "atmosphere",
  prompt: `Original cinematic underscore, instrumental only: ${prompt} Ancient Near Eastern colour (oud, ney flute, frame drum, low strings), no vocals, no pop drums, not imitating any existing film score.` });

/* ── sounds for Job 2–42 (the Job 1 sounds are shared) ── */
export const JOB_MORE_SOUNDS: Sound[] = [
  ...JOB_SOUNDS,
  bedSound("job-ashes", "Outside a town at dusk, on a heap of ashes: a dry wind over ash and broken pottery, flies, a distant dog barking, the faint sounds of the town far away."),
  bedSound("job-night", "A desert night beside a ruined town: crickets, a cold soft wind, a distant jackal, a small fire crackling low."),
  bedSound("job-storm", "A great storm gathering over desert hills: rolling distant thunder, strong gusts of wind, the first heavy drops of rain on stone."),
  bedSound("job-whirlwind", "A vast whirlwind over the desert: a deep roaring wind circling, sand and dust hissing, low thunder rumbling inside it, enormous and steady."),
  bedSound("job-sea", "The open sea in a strong wind: deep waves rolling and breaking on rocks, spray, wind over the water."),
  fx("job-potsherd", "A broken piece of clay pottery scraping slowly over skin, a man's pained breath through his teeth. Close and quiet. No words, no music."),
  fx("job-weep", "Three men arriving and bursting into loud weeping, cloth being torn, handfuls of dust thrown into the air and falling. Outdoors. No clear words, no music."),
  fx("job-thunder", "One enormous crack of thunder directly overhead and its long rolling echo across hills, rain beginning. No voices, no music."),
  fx("job-horse", "A war horse snorting and pawing the ground, a ram's horn trumpet sounding in the distance, then the horse galloping off into battle. No voices, no music."),
  fx("job-eagle", "An eagle crying high above desert cliffs, great wings beating, wind. No voices, no music."),
  fx("job-leviathan", "A huge creature surging through the deep sea: water churning and boiling into foam, a deep rumbling roar, heavy waves crashing. No voices, no music."),
  fx("job-celebration", "A warm family gathering in a stone house: many voices greeting one another, glad laughter, a lyre, cups and bread being shared. No clear words."),
  music("mus-job-debate", 50, "a tense, restrained theme for long arguments among friends sitting in the ashes, low strings and a slow frame drum, unresolved and searching."),
  music("mus-job-hope", 45, "a fragile hope breaking through grief, a solo ney flute rising over warm strings, aching and luminous."),
  music("mus-job-whirlwind", 60, "overwhelming majesty of the Creator speaking from a storm: deep drums, huge low strings and swelling horns, awe and wonder, vast but never aggressive."),
  music("mus-job-restoration", 50, "restoration and joy after long suffering, warm oud and strings with a gentle dance rhythm, tender and bright."),
];

/* ── beats ── */
type Extra = Partial<Beat>;
const N = (id: string, ref: string, text: string, extra: Extra = {}): Beat => ({ id, kind: "narration", who: "narrator", text, cls: "scripture-exact", ref, ...extra });
const L = (id: string, who: string, ref: string, text: string, extra: Extra = {}): Beat => ({ id, kind: "line", who, text, cls: "scripture-exact", ref, distance: "near", ...extra });
const G = (id: string, ref: string, text: string, extra: Extra = {}): Beat => L(id, "lord", ref, text, { distance: "close", space: "heavenly", voiceFx: "divine", gain: 4, ...extra });
const S = (id: string, sound: string, why: string, extra: Extra = {}): Beat => ({ id, kind: "sfx", sound, cls: "action-interpreted", why, distance: "mid", ...extra });
const disclaimer = (title: string, ch: string): Beat => ({ id: "1.0", kind: "narration", who: "narrator", text: `[quietly] ${title}. A dramatized adaptation, inspired by Job chapter ${ch}.`, cls: "dramatized", why: "Required disclaimer.", gap: 3.0 });
const env = (id: string, sound: string, gain = -22, extra: Partial<Bed> = {}): Bed => ({ id, layer: "environment", sound, gain, lead: 1.5, fadeIn: 1.5, fadeOut: 2, duck: true, loop: true, ...extra });
const mus = (id: string, sound: string, gain = -18, extra: Partial<Bed> = {}): Bed => ({ id, layer: "music", sound, gain, fadeIn: 3, fadeOut: 3, duck: true, ...extra });
const sc = (id: string, title: string, ref: string, purpose: string, preset: string, beds: Bed[], beats: Beat[]): Scene => ({ id, title, ref, purpose, preset, beds, beats });
const opening = (): Beat => S("0.1", "job-opening", "The opening of the episode (staging, before the story begins).", { at: "1.0.start", offset: -1.5, distance: "close", gain: -2 });

const ALL_CAST: Record<string, string> = { narrator: "narrator:george", lord: "the-lord@cinema", job: "job@cinema", satan: "support:satan", wife: "jobs-wife@cinema", eliphaz: "support:eliphaz", bildad: "support:bildad", zophar: "support:zophar", elihu: "support:elihu" };
const MIX = { duckMusic: 9, duckEnvironment: 6, musicGain: 9, environmentGain: 5 };
// where each episode stands (owner: Job 2 "Yes, cap 2,000", 28 Nov 2026)
const STATUS: Record<number, Episode["status"]> = { 2: "published" };
const castOf = (keys: string[]) => Object.fromEntries(keys.map((k) => [k, ALL_CAST[k]]));
const ep = (n: number, last: number, word: string, title: string, genre: Episode["genre"], synopsis: string, setting: string, cast: string[], scenes: Scene[]): Episode => ({
  id: `JOB-${n}`, version: 1, title, translation: "WEB", refs: [`JOB ${n}:1-${last}`], genre, status: STATUS[n] ?? "draft", synopsis, setting,
  disclaimer: `${title} is a dramatized adaptation inspired by Job chapter ${word}. It is not a word-for-word reading of the Bible.`,
  cast: castOf(cast), sounds: JOB_MORE_SOUNDS, mix: MIX, scenes,
});

export const JOB_2 = ep(2, 13, "two", "Skin for Skin", "historical-narrative",
  "Before the LORD again, Satan says a man will give everything for his life. Job is struck with sores and sits among the ashes; his wife tells him to curse God; three friends come and sit with him seven days in silence.",
  "The council before the LORD; the ash heap outside Job’s town in the land of Uz.", ["narrator", "lord", "job", "satan", "wife"], [
  sc("s1", "Again before the LORD", "JOB 2:1-7", "The accuser asks to touch Job’s own body.", "palace-hall", [env("b1-env", "job-court", -22), mus("b1-mus", "mus-job-court", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("Skin for Skin", "two"),
    opening(),
    N("1.1", "JOB 2:1", "[a hush] Again, on the day when God’s sons came to present themselves before the LORD, Satan came also among them to present himself before the LORD.", { gap: 1.2 }),
    S("1.2", "job-presence", "The LORD speaks; his voice “like the sound of many waters” (Rev 1:15).", { at: "1.1.end", offset: 0.1, distance: "far", gain: -5 }),
    G("1.3", "JOB 2:2", "[slow, majestic] Where have you come from?"),
    L("1.4", "satan", "JOB 2:2", "[cool, casual] From going back and forth on the earth, and from walking up and down in it.", { distance: "mid" }),
    G("1.5", "JOB 2:3", "[warm, majestic] Have you considered my servant Job? For there is no one like him on the earth, a blameless and an upright man, one who fears God, and turns away from evil. He still maintains his integrity, although you incited me against him, to ruin him without cause."),
    L("1.6", "satan", "JOB 2:4-5", "[sly, probing] Skin for skin. Yes, all that a man has he will give for his life. But stretch out your hand now, and touch his bone and his flesh, and he will renounce you to your face.", { distance: "mid" }),
    G("1.7", "JOB 2:6", "[firm, majestic] Behold, he is in your hand. Only spare his life."),
    N("1.8", "JOB 2:7", "[ominous] So Satan went out from the presence of the LORD, and struck Job with painful sores from the sole of his foot to his head.", { gap: 1.8 }),
    S("1.9", "job-depart", "Satan went out from the presence of the LORD (2:7).", { at: "1.8.start", offset: 0.2, distance: "mid", gain: -4 }),
  ]),
  sc("s2", "Among the ashes", "JOB 2:8-10", "Job scrapes his sores; his wife speaks; he will receive evil as well as good.", "camp-morning", [env("b2-env", "job-ashes", -22), mus("b2-mus", "mus-job-worship", -18)], [
    N("2.1", "JOB 2:8", "[slow, heavy] He took for himself a potsherd to scrape himself with, and he sat among the ashes.", { gap: 1.0 }),
    S("2.2", "job-potsherd", "He took a potsherd to scrape himself with (2:8).", { at: "2.1.start", offset: 1.5, distance: "near", gain: -6 }),
    L("2.3", "wife", "JOB 2:9", "[bitter, pleading] Do you still maintain your integrity? Renounce God, and die.", { gap: 0.6 }),
    N("2.4", "JOB 2:10", "But he said to her,", { gap: 0.2 }),
    L("2.5", "job", "JOB 2:10", "[steady, gentle] You speak as one of the foolish women would speak. What? Shall we receive good at the hand of God, and shall we not receive evil?", { distance: "close", gap: 0.8 }),
    N("2.6", "JOB 2:10", "[quietly] In all this Job didn’t sin with his lips.", { gap: 2.0 }),
  ]),
  sc("s3", "Three friends", "JOB 2:11-13", "Eliphaz, Bildad and Zophar come, weep, and sit with him in silence.", "camp-morning", [env("b3-env", "job-ashes", -22), mus("b3-mus", "mus-job-worship", -18)], [
    N("3.1", "JOB 2:11", "[softer] Now when Job’s three friends heard of all this evil that had come on him, they each came from his own place: Eliphaz the Temanite, Bildad the Shuhite, and Zophar the Naamathite; and they made an appointment together to come to sympathize with him and to comfort him."),
    N("3.2", "JOB 2:12", "[slow, grieving] When they lifted up their eyes from a distance, and didn’t recognize him, they raised their voices, and wept; and they each tore his robe, and sprinkled dust on their heads toward the sky.", { gap: 1.0 }),
    S("3.3", "job-weep", "They raised their voices and wept, tore their robes and sprinkled dust (2:12).", { at: "3.2.start", offset: 2.5, distance: "mid", gain: -6 }),
    N("3.4", "JOB 2:13", "[very quietly] So they sat down with him on the ground seven days and seven nights, and no one spoke a word to him, for they saw that his grief was very great.", { gap: 4.0 }),
  ]),
]);

export const JOB_3 = ep(3, 26, "three", "Let the Day Perish", "poetry",
  "After seven days of silence Job opens his mouth and curses the day he was born, and asks why light is given to the one in misery.",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "job"], [
  sc("s1", "Let the day perish", "JOB 3:1-10", "Job curses the day of his birth.", "camp-morning", [env("b1-env", "job-ashes", -22), mus("b1-mus", "mus-job-worship", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("Let the Day Perish", "three"),
    opening(),
    N("1.1", "JOB 3:1", "[slow, heavy] After this Job opened his mouth, and cursed the day of his birth.", { gap: 0.9 }),
    N("1.2", "JOB 3:2", "[a beat] Job answered:", { gap: 0.9 }),
    L("1.3", "job", "JOB 3:3", "[anguished] Let the day perish in which I was born, the night which said, ‘There is a boy conceived.", { gap: 0.8 }),
    L("1.4", "job", "JOB 3:4-6", "[dark] Let that day be darkness. Don’t let God from above seek for it, neither let the light shine on it. Let darkness and the shadow of death claim it for their own. Let a cloud dwell on it. Let all that makes the day black terrify it. As for that night, let thick darkness seize on it. Let it not rejoice among the days of the year. Let it not come into the number of the months.", { gap: 0.8 }),
    L("1.5", "job", "JOB 3:7", "Behold, let that night be barren. Let no joyful voice come therein.", { gap: 0.8 }),
    L("1.6", "job", "JOB 3:8-10", "[bitter] Let them curse it who curse the day, who are ready to rouse up leviathan. Let the stars of its twilight be dark. Let it look for light, but have none, neither let it see the eyelids of the morning, because it didn’t shut up the doors of my mother’s womb, nor did it hide trouble from my eyes.", { gap: 2.5 }),
  ]),
  sc("s2", "Why did I not die?", "JOB 3:11-26", "Longing for the rest of the grave.", "camp-morning", [env("b2-env", "job-night", -22), mus("b2-mus", "mus-job-worship", -18)], [
    L("2.1", "job", "JOB 3:11-12", "[raw, broken] Why didn’t I die from the womb? Why didn’t I give up the spirit when my mother bore me? Why did the knees receive me? Or why the breast, that I should nurse?", { gap: 0.8 }),
    L("2.2", "job", "JOB 3:13-15", "[longing] For now I should have lain down and been quiet. I should have slept, then I would have been at rest, with kings and counselors of the earth, who built up waste places for themselves; or with princes who had gold, who filled their houses with silver;", { gap: 0.8 }),
    L("2.3", "job", "JOB 3:16", "or as a hidden untimely birth I had not been, as infants who never saw light.", { gap: 0.8 }),
    L("2.4", "job", "JOB 3:17-19", "[softer, wistful] There the wicked cease from troubling. There the weary are at rest. There the prisoners are at ease together. They don’t hear the voice of the taskmaster. The small and the great are there. The servant is free from his master.", { gap: 0.8 }),
    L("2.5", "job", "JOB 3:20-22", "[searching] Why is light given to him who is in misery, life to the bitter in soul, who long for death, but it doesn’t come; and dig for it more than for hidden treasures, who rejoice exceedingly, and are glad, when they can find the grave?", { gap: 0.8 }),
    L("2.6", "job", "JOB 3:23-24", "[weary] Why is light given to a man whose way is hidden, whom God has hedged in? For my sighing comes before I eat. My groanings are poured out like water.", { gap: 0.8 }),
    L("2.7", "job", "JOB 3:25", "[low, afraid] For the thing which I fear comes on me, that which I am afraid of comes to me.", { gap: 0.8 }),
    L("2.8", "job", "JOB 3:26", "[barely a whisper] I am not at ease, neither am I quiet, neither do I have rest; but trouble comes.", { gap: 3.0 }),
  ]),
]);

export const JOB_4 = ep(4, 21, "four", "Who Ever Perished Innocent?", "poetry",
  "Eliphaz the Temanite answers first: Job has strengthened others, and the innocent do not perish; a spirit passed before his face in the night.",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "eliphaz"], [
  sc("s1", "Eliphaz speaks", "JOB 4:1-11", "Eliphaz reminds Job of the counsel he gave others.", "camp-morning", [env("b1-env", "job-ashes", -22), mus("b1-mus", "mus-job-debate", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("Who Ever Perished Innocent?", "four"),
    opening(),
    N("1.1", "JOB 4:1", "[measured] Then Eliphaz the Temanite answered,", { gap: 0.9 }),
    L("1.2", "eliphaz", "JOB 4:2", "[gentle, careful] If someone ventures to talk with you, will you be grieved? But who can withhold himself from speaking?", { gap: 0.8 }),
    L("1.3", "eliphaz", "JOB 4:3-4", "[warm] Behold, you have instructed many, you have strengthened the weak hands. Your words have supported him who was falling, you have made the feeble knees firm.", { gap: 0.8 }),
    L("1.4", "eliphaz", "JOB 4:5-6", "[a little sharper] But now it has come to you, and you faint. It touches you, and you are troubled. Isn’t your piety your confidence? Isn’t the integrity of your ways your hope?", { gap: 0.8 }),
    L("1.5", "eliphaz", "JOB 4:7", "[probing] Remember, now, who ever perished, being innocent? Or where were the upright cut off?", { gap: 0.8 }),
    L("1.6", "eliphaz", "JOB 4:8-10", "[grave] According to what I have seen, those who plow iniquity and sow trouble, reap the same. By the breath of God they perish. By the blast of his anger are they consumed. The roaring of the lion, and the voice of the fierce lion, the teeth of the young lions, are broken.", { gap: 0.8 }),
    L("1.7", "eliphaz", "JOB 4:11", "The old lion perishes for lack of prey. The cubs of the lioness are scattered abroad.", { gap: 2.5 }),
  ]),
  sc("s2", "A spirit passed", "JOB 4:12-21", "A word in the night: can a man be more just than God?", "camp-morning", [env("b2-env", "job-night", -22), mus("b2-mus", "mus-job-debate", -18)], [
    L("2.1", "eliphaz", "JOB 4:12-14", "[hushed, eerie] Now a thing was secretly brought to me. My ear received a whisper of it. In thoughts from the visions of the night, when deep sleep falls on men, fear came on me, and trembling, which made all my bones shake.", { gap: 0.8 }),
    L("2.2", "eliphaz", "JOB 4:15", "[a shiver] Then a spirit passed before my face. The hair of my flesh stood up.", { gap: 0.8 }),
    L("2.3", "eliphaz", "JOB 4:16", "[whispering] It stood still, but I couldn’t discern its appearance. A form was before my eyes. Silence, then I heard a voice, saying,", { gap: 0.8 }),
    L("2.4", "eliphaz", "JOB 4:17-18", "[slow, solemn] Shall mortal man be more just than God? Shall a man be more pure than his Maker? Behold, he puts no trust in his servants. He charges his angels with error.", { gap: 0.8 }),
    L("2.5", "eliphaz", "JOB 4:19-21", "[grave] How much more those who dwell in houses of clay, whose foundation is in the dust, who are crushed before the moth! Between morning and evening they are destroyed. They perish forever without any regarding it. Isn’t their tent cord plucked up within them? They die, and that without wisdom.", { gap: 3.0 }),
  ]),
]);

export const JOB_5 = ep(5, 27, "five", "Do Not Despise His Discipline", "poetry",
  "Eliphaz goes on: he would seek God, who does great things; happy is the one God corrects, for he wounds and binds up.",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "eliphaz"], [
  sc("s1", "I would seek God", "JOB 5:1-16", "Trouble is born to man; seek the God of wonders.", "camp-morning", [env("b1-env", "job-ashes", -22), mus("b1-mus", "mus-job-debate", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("Do Not Despise His Discipline", "five"),
    opening(),
    L("1.1", "eliphaz", "JOB 5:1-3", "[challenging] Call now; is there any who will answer you? To which of the holy ones will you turn? For resentment kills the foolish man, and jealousy kills the simple. I have seen the foolish taking root, but suddenly I cursed his habitation.", { gap: 0.8 }),
    L("1.2", "eliphaz", "JOB 5:4-5", "His children are far from safety. They are crushed in the gate. Neither is there any to deliver them, whose harvest the hungry eat up, and take it even out of the thorns. The snare gapes for their substance.", { gap: 0.8 }),
    L("1.3", "eliphaz", "JOB 5:6-7", "[thoughtful] For affliction doesn’t come out of the dust, neither does trouble spring out of the ground; but man is born to trouble, as the sparks fly upward.", { gap: 0.8 }),
    L("1.4", "eliphaz", "JOB 5:8", "[earnest] But as for me, I would seek God. I would commit my cause to God,", { gap: 0.8 }),
    L("1.5", "eliphaz", "JOB 5:9-11", "[wonder] who does great things that can’t be fathomed, marvelous things without number; who gives rain on the earth, and sends waters on the fields; so that he sets up on high those who are low, those who mourn are exalted to safety.", { gap: 0.8 }),
    L("1.6", "eliphaz", "JOB 5:12-14", "He frustrates the plans of the crafty, so that their hands can’t perform their enterprise. He takes the wise in their own craftiness; the counsel of the cunning is carried headlong. They meet with darkness in the day time, and grope at noonday as in the night.", { gap: 0.8 }),
    L("1.7", "eliphaz", "JOB 5:15-16", "But he saves from the sword of their mouth, even the needy from the hand of the mighty. So the poor has hope, and injustice shuts her mouth.", { gap: 2.5 }),
  ]),
  sc("s2", "Do not despise it", "JOB 5:17-27", "God wounds and binds up.", "camp-morning", [env("b2-env", "job-ashes", -22), mus("b2-mus", "mus-job-debate", -18)], [
    L("2.1", "eliphaz", "JOB 5:17", "[warm, assured] Behold, happy is the man whom God corrects. Therefore do not despise the chastening of the Almighty.", { gap: 0.8 }),
    L("2.2", "eliphaz", "JOB 5:18", "[gentle] For he wounds and binds up. He injures and his hands make whole.", { gap: 0.8 }),
    L("2.3", "eliphaz", "JOB 5:19-21", "[rising] He will deliver you in six troubles; yes, in seven no evil will touch you. In famine he will redeem you from death; in war, from the power of the sword. You will be hidden from the scourge of the tongue, neither will you be afraid of destruction when it comes.", { gap: 0.8 }),
    L("2.4", "eliphaz", "JOB 5:22-24", "You will laugh at destruction and famine, neither will you be afraid of the animals of the earth. For you will be allied with the stones of the field. The animals of the field will be at peace with you. You will know that your tent is in peace. You will visit your fold, and will miss nothing.", { gap: 0.8 }),
    L("2.5", "eliphaz", "JOB 5:25", "You will know also that your offspring will be great, your offspring as the grass of the earth.", { gap: 0.8 }),
    L("2.6", "eliphaz", "JOB 5:26", "[warm, serene] You will come to your grave in a full age, like a shock of grain comes in its season.", { gap: 0.8 }),
    L("2.7", "eliphaz", "JOB 5:27", "[firm, concluding] Behold, we have researched it. It is so. Hear it, and know it for your good.", { gap: 3.0 }),
  ]),
]);

export const JOB_6 = ep(6, 30, "six", "Weigh My Grief", "poetry",
  "Job answers: his grief would outweigh the sand of the sea, and his friends have failed him like a dry brook.",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "job"], [
  sc("s1", "Weigh my grief", "JOB 6:1-13", "Job’s anguish, and his wish that God would crush him.", "camp-morning", [env("b1-env", "job-ashes", -22), mus("b1-mus", "mus-job-worship", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("Weigh My Grief", "six"),
    opening(),
    N("1.1", "JOB 6:1", "[weary] Then Job answered,", { gap: 0.9 }),
    L("1.2", "job", "JOB 6:2-3", "[anguished] Oh that my anguish were weighed, and all my calamity laid in the balances! For now it would be heavier than the sand of the seas, therefore my words have been rash.", { gap: 0.8 }),
    L("1.3", "job", "JOB 6:4-6", "[raw] For the arrows of the Almighty are within me. My spirit drinks up their poison. The terrors of God set themselves in array against me. Does the wild donkey bray when he has grass? Or does the ox low over his fodder? Can that which has no flavor be eaten without salt? Or is there any taste in the white of an egg?", { gap: 0.8 }),
    L("1.4", "job", "JOB 6:7", "My soul refuses to touch them. They are as loathsome food to me.", { gap: 0.8 }),
    L("1.5", "job", "JOB 6:8-9", "[pleading] Oh that I might have my request, that God would grant the thing that I long for, even that it would please God to crush me; that he would let loose his hand, and cut me off!", { gap: 0.8 }),
    L("1.6", "job", "JOB 6:10-12", "[fierce, broken] Let it still be my consolation, yes, let me exult in pain that doesn’t spare, that I have not denied the words of the Holy One. What is my strength, that I should wait? What is my end, that I should be patient? Is my strength the strength of stones? Or is my flesh of bronze?", { gap: 0.8 }),
    L("1.7", "job", "JOB 6:13", "Isn’t it that I have no help in me, that wisdom is driven away from me?", { gap: 2.5 }),
  ]),
  sc("s2", "Like a dry brook", "JOB 6:14-30", "Friends who failed him; “teach me.”", "camp-morning", [env("b2-env", "job-ashes", -22), mus("b2-mus", "mus-job-worship", -18)], [
    L("2.1", "job", "JOB 6:14", "[hurt] To him who is ready to faint, kindness should be shown from his friend; even to him who forsakes the fear of the Almighty.", { gap: 0.8 }),
    L("2.2", "job", "JOB 6:15-17", "[bitter] My brothers have dealt deceitfully as a brook, as the channel of brooks that pass away; which are black by reason of the ice, in which the snow hides itself. In the dry season, they vanish. When it is hot, they are consumed out of their place.", { gap: 0.8 }),
    L("2.3", "job", "JOB 6:18-20", "The caravans that travel beside them turn away. They go up into the waste, and perish. The caravans of Tema looked. The companies of Sheba waited for them. They were distressed because they were confident. They came there, and were confounded.", { gap: 0.8 }),
    L("2.4", "job", "JOB 6:21-23", "[quietly] For now you are nothing. You see a terror, and are afraid. Did I ever say, ‘Give to me’? or, ‘Offer a present for me from your substance’? or, ‘Deliver me from the adversary’s hand’? or, ‘Redeem me from the hand of the oppressors’?", { gap: 0.8 }),
    L("2.5", "job", "JOB 6:24-26", "[direct, earnest] Teach me, and I will hold my peace. Cause me to understand my error. How forcible are words of uprightness! But your reproof, what does it reprove? Do you intend to reprove words, since the speeches of one who is desperate are as wind?", { gap: 0.8 }),
    L("2.6", "job", "JOB 6:27", "Yes, you would even cast lots for the fatherless, and make merchandise of your friend.", { gap: 0.8 }),
    L("2.7", "job", "JOB 6:28-29", "[pleading] Now therefore be pleased to look at me, for surely I will not lie to your face. Please return. Let there be no injustice. Yes, return again. My cause is righteous.", { gap: 0.8 }),
    L("2.8", "job", "JOB 6:30", "[a beat, quietly] Is there injustice on my tongue? Can’t my taste discern mischievous things?", { gap: 3.0 }),
  ]),
]);

export const JOB_7 = ep(7, 21, "seven", "What Is Man?", "poetry",
  "Job speaks of hard service on earth and sleepless nights, and asks God, “What is man, that you should magnify him?”",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "job"], [
  sc("s1", "Hard service", "JOB 7:1-10", "Days swifter than a weaver’s shuttle.", "camp-morning", [env("b1-env", "job-night", -22), mus("b1-mus", "mus-job-worship", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("What Is Man?", "seven"),
    opening(),
    L("1.1", "job", "JOB 7:1-3", "[weary, slow] Isn’t a man forced to labor on earth? Aren’t his days like the days of a hired hand? As a servant who earnestly desires the shadow, as a hireling who looks for his wages, so I am made to possess months of misery, wearisome nights are appointed to me.", { gap: 0.8 }),
    L("1.2", "job", "JOB 7:4-5", "[restless] When I lie down, I say, ‘When will I arise, and the night be gone?’ I toss and turn until the dawning of the day. My flesh is clothed with worms and clods of dust. My skin closes up, and breaks out afresh.", { gap: 0.8 }),
    L("1.3", "job", "JOB 7:6", "[fading] My days are swifter than a weaver’s shuttle, and are spent without hope.", { gap: 0.8 }),
    L("1.4", "job", "JOB 7:7-9", "[a plea] Oh remember that my life is a breath. My eye will no more see good. The eye of him who sees me will see me no more. Your eyes will be on me, but I will not be. As the cloud is consumed and vanishes away, so he who goes down to Sheol will come up no more.", { gap: 0.8 }),
    L("1.5", "job", "JOB 7:10", "He will return no more to his house, neither will his place know him any more.", { gap: 2.5 }),
  ]),
  sc("s2", "What is man?", "JOB 7:11-21", "Job will not keep silent.", "camp-morning", [env("b2-env", "job-night", -22), mus("b2-mus", "mus-job-worship", -18)], [
    L("2.1", "job", "JOB 7:11-12", "[rising, desperate] Therefore I will not keep silent. I will speak in the anguish of my spirit. I will complain in the bitterness of my soul. Am I a sea, or a sea monster, that you put a guard over me?", { gap: 0.8 }),
    L("2.2", "job", "JOB 7:13-15", "[haunted] When I say, ‘My bed will comfort me. My couch will ease my complaint,’ then you scare me with dreams and terrify me through visions, so that my soul chooses strangling, death rather than my bones.", { gap: 0.8 }),
    L("2.3", "job", "JOB 7:16", "[exhausted] I loathe my life. I don’t want to live forever. Leave me alone, for my days are but a breath.", { gap: 0.8 }),
    L("2.4", "job", "JOB 7:17-18", "[bitter, searching] What is man, that you should magnify him, that you should set your mind on him, that you should visit him every morning, and test him every moment?", { gap: 0.8 }),
    L("2.5", "job", "JOB 7:19", "[anguished] How long will you not look away from me, nor leave me alone until I swallow down my spittle?", { gap: 0.8 }),
    L("2.6", "job", "JOB 7:20", "[raw] If I have sinned, what do I do to you, you watcher of men? Why have you set me as a mark for you, so that I am a burden to myself?", { gap: 0.8 }),
    L("2.7", "job", "JOB 7:21", "[very quietly] Why do you not pardon my disobedience, and take away my iniquity? For now will I lie down in the dust. You will seek me diligently, but I will not be.", { gap: 3.0 }),
  ]),
]);

export const JOB_8 = ep(8, 22, "eight", "Does God Pervert Justice?", "poetry",
  "Bildad the Shuhite answers: God does not pervert justice; ask the former generations; the godless are like papyrus without water.",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "bildad"], [
  sc("s1", "Does God pervert justice?", "JOB 8:1-7", "Bildad’s blunt answer.", "camp-morning", [env("b1-env", "job-ashes", -22), mus("b1-mus", "mus-job-debate", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("Does God Pervert Justice?", "eight"),
    opening(),
    N("1.1", "JOB 8:1", "[blunt] Then Bildad the Shuhite answered,", { gap: 0.9 }),
    L("1.2", "bildad", "JOB 8:2", "[impatient] How long will you speak these things? Shall the words of your mouth be a mighty wind?", { gap: 0.8 }),
    L("1.3", "bildad", "JOB 8:3", "[stern] Does God pervert justice? Or does the Almighty pervert righteousness?", { gap: 0.8 }),
    L("1.4", "bildad", "JOB 8:4", "[cold] If your children have sinned against him, he has delivered them into the hand of their disobedience.", { gap: 0.8 }),
    L("1.5", "bildad", "JOB 8:5-7", "[a little softer] If you want to seek God diligently, make your supplication to the Almighty. If you were pure and upright, surely now he would awaken for you, and make the habitation of your righteousness prosperous. Though your beginning was small, yet your latter end would greatly increase.", { gap: 2.5 }),
  ]),
  sc("s2", "Ask the former age", "JOB 8:8-22", "The wisdom of the fathers.", "camp-morning", [env("b2-env", "job-ashes", -22), mus("b2-mus", "mus-job-debate", -18)], [
    L("2.1", "bildad", "JOB 8:8-10", "[lecturing] Please inquire of past generations. Find out about the learning of their fathers. (For we are but of yesterday, and know nothing, because our days on earth are a shadow.) Shall they not teach you, tell you, and utter words out of their heart?", { gap: 0.8 }),
    L("2.2", "bildad", "JOB 8:11-12", "[pointed] Can the papyrus grow up without mire? Can the rushes grow without water? While it is yet in its greenness, not cut down, it withers before any other reed.", { gap: 0.8 }),
    L("2.3", "bildad", "JOB 8:13-15", "[grave] So are the paths of all who forget God. The hope of the godless man will perish, whose confidence will break apart, whose trust is a spider’s web. He will lean on his house, but it will not stand. He will cling to it, but it will not endure.", { gap: 0.8 }),
    L("2.4", "bildad", "JOB 8:16-18", "He is green before the sun. His shoots go out along his garden. His roots are wrapped around the rock pile. He sees the place of stones. If he is destroyed from his place, then it will deny him, saying, ‘I have not seen you.", { gap: 0.8 }),
    L("2.5", "bildad", "JOB 8:19", "Behold, this is the joy of his way. Out of the earth, others will spring.", { gap: 0.8 }),
    L("2.6", "bildad", "JOB 8:20", "[warmer] Behold, God will not cast away a blameless man, neither will he uphold the evildoers.", { gap: 0.8 }),
    L("2.7", "bildad", "JOB 8:21", "[bright] He will still fill your mouth with laughter, your lips with shouting.", { gap: 0.8 }),
    L("2.8", "bildad", "JOB 8:22", "[firm] Those who hate you will be clothed with shame. The tent of the wicked will be no more.", { gap: 3.0 }),
  ]),
]);

export const JOB_9 = ep(9, 35, "nine", "No Umpire Between Us", "poetry",
  "Job answers: how can a man be just with God, who stretches out the heavens and treads on the waves? There is no umpire to lay a hand on them both.",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "job"], [
  sc("s1", "How can man be just?", "JOB 9:1-13", "The God of power.", "camp-morning", [env("b1-env", "job-ashes", -22), mus("b1-mus", "mus-job-debate", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("No Umpire Between Us", "nine"),
    opening(),
    N("1.1", "JOB 9:1", "[weary] Then Job answered,", { gap: 0.9 }),
    L("1.2", "job", "JOB 9:2-4", "[bitter wonder] Truly I know that it is so, but how can man be just with God? If he is pleased to contend with him, he can’t answer him one time in a thousand. God is wise in heart, and mighty in strength. Who has hardened himself against him and prospered?", { gap: 0.8 }),
    L("1.3", "job", "JOB 9:5-7", "[awe] He removes the mountains, and they don’t know it, when he overturns them in his anger. He shakes the earth out of its place. Its pillars tremble. He commands the sun and it doesn’t rise, and seals up the stars.", { gap: 0.8 }),
    L("1.4", "job", "JOB 9:8-10", "[wonder, rising] He alone stretches out the heavens, and treads on the waves of the sea. He makes the Bear, Orion, and the Pleiades, and the rooms of the south. He does great things past finding out; yes, marvelous things without number.", { gap: 0.8 }),
    L("1.5", "job", "JOB 9:11-13", "[quieter] Behold, he goes by me, and I don’t see him. He passes on also, but I don’t perceive him. Behold, he snatches away. Who can hinder him? Who will ask him, ‘What are you doing?’ “God will not withdraw his anger. The helpers of Rahab stoop under him.", { gap: 2.5 }),
  ]),
  sc("s2", "No umpire between us", "JOB 9:14-35", "Who could answer him?", "camp-morning", [env("b2-env", "job-ashes", -22), mus("b2-mus", "mus-job-debate", -18)], [
    L("2.1", "job", "JOB 9:14-15", "[helpless] How much less will I answer him, and choose my words to argue with him? Though I were righteous, yet I wouldn’t answer him. I would make supplication to my judge.", { gap: 0.8 }),
    L("2.2", "job", "JOB 9:16-18", "[anguished] If I had called, and he had answered me, yet I wouldn’t believe that he listened to my voice. For he breaks me with a storm, and multiplies my wounds without cause. He will not allow me to catch my breath, but fills me with bitterness.", { gap: 0.8 }),
    L("2.3", "job", "JOB 9:19", "If it is a matter of strength, behold, he is mighty! If of justice, ‘Who,’ says he, ‘will summon me?", { gap: 0.8 }),
    L("2.4", "job", "JOB 9:20-21", "[raw] Though I am righteous, my own mouth will condemn me. Though I am blameless, it will prove me perverse. I am blameless. I don’t respect myself. I despise my life.", { gap: 0.8 }),
    L("2.5", "job", "JOB 9:22-24", "[bitter] It is all the same. Therefore I say he destroys the blameless and the wicked. If the scourge kills suddenly, he will mock at the trial of the innocent. The earth is given into the hand of the wicked. He covers the faces of its judges. If not he, then who is it?", { gap: 0.8 }),
    L("2.6", "job", "JOB 9:25-27", "[slow, fading] Now my days are swifter than a runner. They flee away. They see no good. They have passed away as the swift ships, as the eagle that swoops on the prey. If I say, ‘I will forget my complaint, I will put off my sad face, and cheer up,", { gap: 0.8 }),
    L("2.7", "job", "JOB 9:28-30", "I am afraid of all my sorrows. I know that you will not hold me innocent. I will be condemned. Why then do I labor in vain? If I wash myself with snow, and cleanse my hands with lye,", { gap: 0.8 }),
    L("2.8", "job", "JOB 9:31", "yet you will plunge me in the ditch. My own clothes will abhor me.", { gap: 0.8 }),
    L("2.9", "job", "JOB 9:32", "[aching] For he is not a man, as I am, that I should answer him, that we should come together in judgment.", { gap: 0.8 }),
    L("2.10", "job", "JOB 9:33-34", "[longing] There is no umpire between us, that might lay his hand on us both. Let him take his rod away from me. Let his terror not make me afraid;", { gap: 0.8 }),
    L("2.11", "job", "JOB 9:35", "[defiant, quiet] then I would speak, and not fear him, for I am not so in myself.", { gap: 3.0 }),
  ]),
]);

export const JOB_10 = ep(10, 22, "ten", "Your Hands Formed Me", "poetry",
  "Job speaks in the bitterness of his soul to the God whose hands formed him: why did you bring me out of the womb?",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "job"], [
  sc("s1", "Weary of my life", "JOB 10:1-7", "Job lets go of his complaint.", "camp-morning", [env("b1-env", "job-ashes", -22), mus("b1-mus", "mus-job-worship", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("Your Hands Formed Me", "ten"),
    opening(),
    L("1.1", "job", "JOB 10:1", "[exhausted] My soul is weary of my life. I will give free course to my complaint. I will speak in the bitterness of my soul.", { gap: 0.8 }),
    L("1.2", "job", "JOB 10:2", "[pleading] I will tell God, ‘Do not condemn me. Show me why you contend with me.", { gap: 0.8 }),
    L("1.3", "job", "JOB 10:3-5", "[bewildered] Is it good to you that you should oppress, that you should despise the work of your hands, and smile on the counsel of the wicked? Do you have eyes of flesh? Or do you see as man sees? Are your days as the days of mortals, or your years as man’s years,", { gap: 0.8 }),
    L("1.4", "job", "JOB 10:6-7", "that you inquire after my iniquity, and search after my sin? Although you know that I am not wicked, there is no one who can deliver out of your hand.", { gap: 2.5 }),
  ]),
  sc("s2", "Your hands formed me", "JOB 10:8-22", "Made like clay, and now destroyed?", "camp-morning", [env("b2-env", "job-night", -22), mus("b2-mus", "mus-job-worship", -18)], [
    L("2.1", "job", "JOB 10:8", "[tender, aching] Your hands have framed me and fashioned me altogether, yet you destroy me.", { gap: 0.8 }),
    L("2.2", "job", "JOB 10:9-11", "[softly] Remember, I beg you, that you have fashioned me as clay. Will you bring me into dust again? Haven’t you poured me out like milk, and curdled me like cheese? You have clothed me with skin and flesh, and knit me together with bones and sinews.", { gap: 0.8 }),
    L("2.3", "job", "JOB 10:12", "[remembering] You have granted me life and loving kindness. Your visitation has preserved my spirit.", { gap: 0.8 }),
    L("2.4", "job", "JOB 10:13-15", "[bitter] Yet you hid these things in your heart. I know that this is with you: if I sin, then you mark me. You will not acquit me from my iniquity. If I am wicked, woe to me. If I am righteous, I still will not lift up my head, being filled with disgrace, and conscious of my affliction.", { gap: 0.8 }),
    L("2.5", "job", "JOB 10:16-17", "[fierce] If my head is held high, you hunt me like a lion. Again you show yourself powerful to me. You renew your witnesses against me, and increase your indignation on me. Changes and warfare are with me.", { gap: 0.8 }),
    L("2.6", "job", "JOB 10:18-19", "[broken] Why, then, have you brought me out of the womb? I wish I had given up the spirit, and no eye had seen me. I should have been as though I had not been. I should have been carried from the womb to the grave.", { gap: 0.8 }),
    L("2.7", "job", "JOB 10:20", "[pleading] Aren’t my days few? Stop! Leave me alone, that I may find a little comfort,", { gap: 0.8 }),
    L("2.8", "job", "JOB 10:21-22", "[slow, dark] before I go where I will not return from, to the land of darkness and of the shadow of death; the land dark as midnight, of the shadow of death, without any order, where the light is as midnight.", { gap: 3.0 }),
  ]),
]);

export const JOB_11 = ep(11, 20, "eleven", "Can You Find Out God?", "poetry",
  "Zophar the Naamathite rebukes Job: God’s wisdom is higher than heaven and deeper than Sheol; put iniquity away and you will forget your misery.",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "zophar"], [
  sc("s1", "A man full of talk", "JOB 11:1-6", "Zophar’s rebuke.", "camp-morning", [env("b1-env", "job-ashes", -22), mus("b1-mus", "mus-job-debate", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("Can You Find Out God?", "eleven"),
    opening(),
    N("1.1", "JOB 11:1", "[harsh] Then Zophar, the Naamathite, answered,", { gap: 0.9 }),
    L("1.2", "zophar", "JOB 11:2-3", "[scornful] Shouldn’t the multitude of words be answered? Should a man full of talk be justified? Should your boastings make men hold their peace? When you mock, will no man make you ashamed?", { gap: 0.8 }),
    L("1.3", "zophar", "JOB 11:4", "[mocking] For you say, ‘My doctrine is pure. I am clean in your eyes.", { gap: 0.8 }),
    L("1.4", "zophar", "JOB 11:5-6", "[stern] But oh that God would speak, and open his lips against you, that he would show you the secrets of wisdom! For true wisdom has two sides. Know therefore that God exacts of you less than your iniquity deserves.", { gap: 2.5 }),
  ]),
  sc("s2", "Deeper than Sheol", "JOB 11:7-20", "The depths of God, and the hope of the penitent.", "camp-morning", [env("b2-env", "job-ashes", -22), mus("b2-mus", "mus-job-debate", -18)], [
    L("2.1", "zophar", "JOB 11:7", "[grand] Can you fathom the mystery of God? Or can you probe the limits of the Almighty?", { gap: 0.8 }),
    L("2.2", "zophar", "JOB 11:8-10", "[awe] They are high as heaven. What can you do? They are deeper than Sheol. What can you know? Its measure is longer than the earth, and broader than the sea. If he passes by, or confines, or convenes a court, then who can oppose him?", { gap: 0.8 }),
    L("2.3", "zophar", "JOB 11:11-12", "[cold] For he knows false men. He sees iniquity also, even though he doesn’t consider it. An empty-headed man becomes wise when a man is born as a wild donkey’s colt.", { gap: 0.8 }),
    L("2.4", "zophar", "JOB 11:13-14", "[urgent] If you set your heart aright, stretch out your hands toward him. If iniquity is in your hand, put it far away. Don’t let unrighteousness dwell in your tents.", { gap: 0.8 }),
    L("2.5", "zophar", "JOB 11:15-16", "[warmer] Surely then you will lift up your face without spot. Yes, you will be steadfast, and will not fear, for you will forget your misery. You will remember it like waters that have passed away.", { gap: 0.8 }),
    L("2.6", "zophar", "JOB 11:17-19", "[bright] Life will be clearer than the noonday. Though there is darkness, it will be as the morning. You will be secure, because there is hope. Yes, you will search, and will take your rest in safety. Also you will lie down, and no one will make you afraid. Yes, many will court your favor.", { gap: 0.8 }),
    L("2.7", "zophar", "JOB 11:20", "[grim] But the eyes of the wicked will fail. They will have no way to flee. Their hope will be the giving up of the spirit.", { gap: 3.0 }),
  ]),
]);

export const JOB_12 = ep(12, 25, "twelve", "With Him Is Wisdom", "poetry",
  "Job answers his friends: ask the beasts and they will teach you; with God are wisdom and might.",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "job"], [
  sc("s1", "No doubt you are the people", "JOB 12:1-6", "Job’s sharp reply.", "camp-morning", [env("b1-env", "job-ashes", -22), mus("b1-mus", "mus-job-debate", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("With Him Is Wisdom", "twelve"),
    opening(),
    N("1.1", "JOB 12:1", "[wry] Then Job answered,", { gap: 0.9 }),
    L("1.2", "job", "JOB 12:2-3", "[sarcastic] No doubt, but you are the people, and wisdom will die with you. But I have understanding as well as you; I am not inferior to you. Yes, who doesn’t know such things as these?", { gap: 0.8 }),
    L("1.3", "job", "JOB 12:4-6", "[hurt] I am like one who is a joke to his neighbor, I, who called on God, and he answered. The just, the blameless man is a joke. In the thought of him who is at ease there is contempt for misfortune. It is ready for them whose foot slips. The tents of robbers prosper. Those who provoke God are secure, who carry their god in their hands.", { gap: 2.5 }),
  ]),
  sc("s2", "With him is wisdom", "JOB 12:7-25", "The hand of the LORD has done this.", "camp-morning", [env("b2-env", "job-ashes", -22), mus("b2-mus", "mus-job-debate", -18)], [
    L("2.1", "job", "JOB 12:7-9", "[challenging] But ask the animals now, and they will teach you; the birds of the sky, and they will tell you. Or speak to the earth, and it will teach you. The fish of the sea will declare to you. Who doesn’t know that in all these, the LORD’s hand has done this,", { gap: 0.8 }),
    L("2.2", "job", "JOB 12:10-12", "[reverent] in whose hand is the life of every living thing, and the breath of all mankind? Doesn’t the ear try words, even as the palate tastes its food? With aged men is wisdom, in length of days understanding.", { gap: 0.8 }),
    L("2.3", "job", "JOB 12:13", "[strong, steady] With God is wisdom and might. He has counsel and understanding.", { gap: 0.8 }),
    L("2.4", "job", "JOB 12:14-16", "[grave] Behold, he breaks down, and it can’t be built again. He imprisons a man, and there can be no release. Behold, he withholds the waters, and they dry up. Again, he sends them out, and they overturn the earth. With him is strength and wisdom. The deceived and the deceiver are his.", { gap: 0.8 }),
    L("2.5", "job", "JOB 12:17-19", "[building] He leads counselors away stripped. He makes judges fools. He loosens the bond of kings. He binds their waist with a belt. He leads priests away stripped, and overthrows the mighty.", { gap: 0.8 }),
    L("2.6", "job", "JOB 12:20-21", "He removes the speech of those who are trusted, and takes away the understanding of the elders. He pours contempt on princes, and loosens the belt of the strong.", { gap: 0.8 }),
    L("2.7", "job", "JOB 12:22-23", "[awe] He uncovers deep things out of darkness, and brings out to light the shadow of death. He increases the nations, and he destroys them. He enlarges the nations, and he leads them captive.", { gap: 0.8 }),
    L("2.8", "job", "JOB 12:24", "[grave] He takes away understanding from the chiefs of the people of the earth, and causes them to wander in a wilderness where there is no way.", { gap: 0.8 }),
    L("2.9", "job", "JOB 12:25", "[slow] They grope in the dark without light. He makes them stagger like a drunken man.", { gap: 3.0 }),
  ]),
]);

export const JOB_13 = ep(13, 28, "thirteen", "I Will Maintain My Ways", "poetry",
  "Job would argue his case with God; his friends are worthless physicians. “Behold, he will kill me. I have no hope. Nevertheless, I will maintain my ways before him.”",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "job"], [
  sc("s1", "I would argue with God", "JOB 13:1-12", "Worthless physicians.", "camp-morning", [env("b1-env", "job-ashes", -22), mus("b1-mus", "mus-job-debate", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("I Will Maintain My Ways", "thirteen"),
    opening(),
    L("1.1", "job", "JOB 13:1-2", "[firm] Behold, my eye has seen all this. My ear has heard and understood it. What you know, I know also. I am not inferior to you.", { gap: 0.8 }),
    L("1.2", "job", "JOB 13:3", "[resolute] Surely I would speak to the Almighty. I desire to reason with God.", { gap: 0.8 }),
    L("1.3", "job", "JOB 13:4", "[sharp] But you are forgers of lies. You are all physicians of no value.", { gap: 0.8 }),
    L("1.4", "job", "JOB 13:5-6", "[bitter] Oh that you would be completely silent! Then you would be wise. Hear now my reasoning. Listen to the pleadings of my lips.", { gap: 0.8 }),
    L("1.5", "job", "JOB 13:7-9", "[challenging] Will you speak unrighteously for God, and talk deceitfully for him? Will you show partiality to him? Will you contend for God? Is it good that he should search you out? Or as one deceives a man, will you deceive him?", { gap: 0.8 }),
    L("1.6", "job", "JOB 13:10-12", "He will surely reprove you if you secretly show partiality. Won’t his majesty make you afraid and his dread fall on you? Your memorable sayings are proverbs of ashes. Your defenses are defenses of clay.", { gap: 2.5 }),
  ]),
  sc("s2", "Two things only", "JOB 13:13-28", "Job’s plea before God.", "camp-morning", [env("b2-env", "job-ashes", -22), mus("b2-mus", "mus-job-debate", -18)], [
    L("2.1", "job", "JOB 13:13-14", "[urgent] Be silent! Leave me alone, that I may speak. Let come on me what will. Why should I take my flesh in my teeth, and put my life in my hand?", { gap: 0.8 }),
    L("2.2", "job", "JOB 13:15", "[slow, every word] Behold, he will kill me. I have no hope. Nevertheless, I will maintain my ways before him.", { gap: 0.8 }),
    L("2.3", "job", "JOB 13:16-18", "[steady] This also will be my salvation, that a godless man will not come before him. Listen carefully to my speech. Let my declaration be in your ears. See now, I have set my cause in order. I know that I am righteous.", { gap: 0.8 }),
    L("2.4", "job", "JOB 13:19", "Who is he who will contend with me? For then I would hold my peace and give up the spirit.", { gap: 0.8 }),
    L("2.5", "job", "JOB 13:20-22", "[pleading] Only don’t do two things to me, then I will not hide myself from your face: withdraw your hand far from me, and don’t let your terror make me afraid. Then call, and I will answer, or let me speak, and you answer me.", { gap: 0.8 }),
    L("2.6", "job", "JOB 13:23", "[searching] How many are my iniquities and sins? Make me know my disobedience and my sin.", { gap: 0.8 }),
    L("2.7", "job", "JOB 13:24-26", "[anguished] Why do you hide your face, and consider me your enemy? Will you harass a driven leaf? Will you pursue the dry stubble? For you write bitter things against me, and make me inherit the iniquities of my youth.", { gap: 0.8 }),
    L("2.8", "job", "JOB 13:27", "You also put my feet in the stocks, and mark all my paths. You set a bound to the soles of my feet,", { gap: 0.8 }),
    L("2.9", "job", "JOB 13:28", "[fading] though I am decaying like a rotten thing, like a garment that is moth-eaten.", { gap: 3.0 }),
  ]),
]);

export const JOB_14 = ep(14, 22, "fourteen", "Will He Live Again?", "poetry",
  "Man is of few days and full of trouble; there is hope for a tree, but if a man dies, will he live again?",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "job"], [
  sc("s1", "Of few days", "JOB 14:1-12", "Like a flower and a shadow.", "camp-morning", [env("b1-env", "job-night", -22), mus("b1-mus", "mus-job-hope", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("Will He Live Again?", "fourteen"),
    opening(),
    L("1.1", "job", "JOB 14:1", "[slow, gentle] Man, who is born of a woman, is of few days, and full of trouble.", { gap: 0.8 }),
    L("1.2", "job", "JOB 14:2-4", "[fading] He grows up like a flower, and is cut down. He also flees like a shadow, and doesn’t continue. Do you open your eyes on such a one, and bring me into judgment with you? Who can bring a clean thing out of an unclean? Not one.", { gap: 0.8 }),
    L("1.3", "job", "JOB 14:5-6", "[grave] Seeing his days are determined, the number of his months is with you, and you have appointed his bounds that he can’t pass. Look away from him, that he may rest, until he accomplishes, as a hireling, his day.", { gap: 0.8 }),
    L("1.4", "job", "JOB 14:7-9", "[a little hope] For there is hope for a tree if it is cut down, that it will sprout again, that the tender branch of it will not cease. Though its root grows old in the earth, and its stock dies in the ground, yet through the scent of water it will bud, and sprout boughs like a plant.", { gap: 0.8 }),
    L("1.5", "job", "JOB 14:10-11", "[sorrowful] But man dies, and is laid low. Yes, man gives up the spirit, and where is he? As the waters fail from the sea, and the river wastes and dries up,", { gap: 0.8 }),
    L("1.6", "job", "JOB 14:12", "[slow] so man lies down and doesn’t rise. Until the heavens are no more, they will not awake, nor be roused out of their sleep.", { gap: 2.5 }),
  ]),
  sc("s2", "Will he live again?", "JOB 14:13-22", "Job’s longing.", "camp-morning", [env("b2-env", "job-night", -22), mus("b2-mus", "mus-job-hope", -18)], [
    L("2.1", "job", "JOB 14:13", "[longing] Oh that you would hide me in Sheol, that you would keep me secret until your wrath is past, that you would appoint me a set time and remember me!", { gap: 0.8 }),
    L("2.2", "job", "JOB 14:14", "[searching, tender] If a man dies, will he live again? I would wait all the days of my warfare, until my release should come.", { gap: 0.8 }),
    L("2.3", "job", "JOB 14:15-17", "[warm] You would call, and I would answer you. You would have a desire for the work of your hands. But now you count my steps. Don’t you watch over my sin? My disobedience is sealed up in a bag. You fasten up my iniquity.", { gap: 0.8 }),
    L("2.4", "job", "JOB 14:18", "[darker] But the mountain falling comes to nothing. The rock is removed out of its place.", { gap: 0.8 }),
    L("2.5", "job", "JOB 14:19-21", "[heavy] The waters wear the stones. The torrents of it wash away the dust of the earth. So you destroy the hope of man. You forever prevail against him, and he departs. You change his face, and send him away. His sons come to honor, and he doesn’t know it. They are brought low, but he doesn’t perceive it of them.", { gap: 0.8 }),
    L("2.6", "job", "JOB 14:22", "[quietly] But his flesh on him has pain, and his soul within him mourns.", { gap: 3.0 }),
  ]),
]);

export const JOB_15 = ep(15, 35, "fifteen", "Windy Knowledge", "poetry",
  "Eliphaz speaks again: Job’s words are wind and his own mouth condemns him; the wicked man writhes in pain all his days.",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "eliphaz"], [
  sc("s1", "Windy knowledge", "JOB 15:1-16", "Eliphaz takes offence.", "camp-morning", [env("b1-env", "job-ashes", -22), mus("b1-mus", "mus-job-debate", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("Windy Knowledge", "fifteen"),
    opening(),
    N("1.1", "JOB 15:1", "[cool, offended] Then Eliphaz the Temanite answered,", { gap: 0.9 }),
    L("1.2", "eliphaz", "JOB 15:2-4", "[scornful] Should a wise man answer with vain knowledge, and fill himself with the east wind? Should he reason with unprofitable talk, or with speeches with which he can do no good? Yes, you do away with fear, and hinder devotion before God.", { gap: 0.8 }),
    L("1.3", "eliphaz", "JOB 15:5-6", "[accusing] For your iniquity teaches your mouth, and you choose the language of the crafty. Your own mouth condemns you, and not I. Yes, your own lips testify against you.", { gap: 0.8 }),
    L("1.4", "eliphaz", "JOB 15:7-9", "[mocking] Are you the first man who was born? Or were you brought out before the hills? Have you heard the secret counsel of God? Do you limit wisdom to yourself? What do you know that we don’t know? What do you understand which is not in us?", { gap: 0.8 }),
    L("1.5", "eliphaz", "JOB 15:10", "With us are both the gray-headed and the very aged men, much older than your father.", { gap: 0.8 }),
    L("1.6", "eliphaz", "JOB 15:11-13", "[hurt pride] Are the consolations of God too small for you, even the word that is gentle toward you? Why does your heart carry you away? Why do your eyes flash, that you turn your spirit against God, and let such words go out of your mouth?", { gap: 0.8 }),
    L("1.7", "eliphaz", "JOB 15:14-16", "[solemn] What is man, that he should be clean? What is he who is born of a woman, that he should be righteous? Behold, he puts no trust in his holy ones. Yes, the heavens are not clean in his sight; how much less one who is abominable and corrupt, a man who drinks iniquity like water!", { gap: 2.5 }),
  ]),
  sc("s2", "The wicked man writhes", "JOB 15:17-35", "The fate of the wicked.", "camp-morning", [env("b2-env", "job-ashes", -22), mus("b2-mus", "mus-job-debate", -18)], [
    L("2.1", "eliphaz", "JOB 15:17-19", "[lecturing] I will show you, listen to me; that which I have seen I will declare (which wise men have told by their fathers, and have not hidden it; to whom alone the land was given, and no stranger passed among them):", { gap: 0.8 }),
    L("2.2", "eliphaz", "JOB 15:20", "[grave] the wicked man writhes in pain all his days, even the number of years that are laid up for the oppressor.", { gap: 0.8 }),
    L("2.3", "eliphaz", "JOB 15:21-23", "[ominous] A sound of terrors is in his ears. In prosperity the destroyer will come on him. He doesn’t believe that he will return out of darkness. He is waited for by the sword. He wanders abroad for bread, saying, ‘Where is it?’ He knows that the day of darkness is ready at his hand.", { gap: 0.8 }),
    L("2.4", "eliphaz", "JOB 15:24", "Distress and anguish make him afraid. They prevail against him, as a king ready to the battle.", { gap: 0.8 }),
    L("2.5", "eliphaz", "JOB 15:25-27", "[stern] Because he has stretched out his hand against God, and behaves himself proudly against the Almighty, he runs at him with a stiff neck, with the thick shields of his bucklers, because he has covered his face with his fatness, and gathered fat on his thighs.", { gap: 0.8 }),
    L("2.6", "eliphaz", "JOB 15:28-30", "He has lived in desolate cities, in houses which no one inhabited, which were ready to become heaps. He will not be rich, neither will his substance continue, neither will their possessions be extended on the earth. He will not depart out of darkness. The flame will dry up his branches. He will go away by the breath of God’s mouth.", { gap: 0.8 }),
    L("2.7", "eliphaz", "JOB 15:31-33", "[warning] Let him not trust in emptiness, deceiving himself, for emptiness will be his reward. It will be accomplished before his time. His branch will not be green. He will shake off his unripe grape as the vine, and will cast off his flower as the olive tree.", { gap: 0.8 }),
    L("2.8", "eliphaz", "JOB 15:34", "For the company of the godless will be barren, and fire will consume the tents of bribery.", { gap: 0.8 }),
    L("2.9", "eliphaz", "JOB 15:35", "[cold, final] They conceive mischief and produce iniquity. Their heart prepares deceit.", { gap: 3.0 }),
  ]),
]);

export const JOB_16 = ep(16, 22, "sixteen", "My Witness Is in Heaven", "poetry",
  "Miserable comforters are they all; God has torn him in his wrath — and yet, even now, his witness is in heaven.",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "job"], [
  sc("s1", "Miserable comforters", "JOB 16:1-17", "Torn by God, mocked by men.", "camp-morning", [env("b1-env", "job-ashes", -22), mus("b1-mus", "mus-job-worship", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("My Witness Is in Heaven", "sixteen"),
    opening(),
    N("1.1", "JOB 16:1", "[weary] Then Job answered,", { gap: 0.9 }),
    L("1.2", "job", "JOB 16:2-3", "[bitter] I have heard many such things. You are all miserable comforters! Shall vain words have an end? Or what provokes you that you answer?", { gap: 0.8 }),
    L("1.3", "job", "JOB 16:4-5", "[wry] I also could speak as you do. If your soul were in my soul’s place, I could join words together against you, and shake my head at you, but I would strengthen you with my mouth. The solace of my lips would relieve you.", { gap: 0.8 }),
    L("1.4", "job", "JOB 16:6-8", "[broken] Though I speak, my grief is not subsided. Though I forbear, what am I eased? But now, God, you have surely worn me out. You have made all my company desolate. You have shriveled me up. This is a witness against me. My leanness rises up against me. It testifies to my face.", { gap: 0.8 }),
    L("1.5", "job", "JOB 16:9-11", "[anguished] He has torn me in his wrath and persecuted me. He has gnashed on me with his teeth. My adversary sharpens his eyes on me. They have gaped on me with their mouth. They have struck me on the cheek reproachfully. They gather themselves together against me. God delivers me to the ungodly, and casts me into the hands of the wicked.", { gap: 0.8 }),
    L("1.6", "job", "JOB 16:12-14", "[raw] I was at ease, and he broke me apart. Yes, he has taken me by the neck, and dashed me to pieces. He has also set me up for his target. His archers surround me. He splits my kidneys apart, and does not spare. He pours out my bile on the ground. He breaks me with breach on breach. He runs at me like a giant.", { gap: 0.8 }),
    L("1.7", "job", "JOB 16:15-16", "[slow, grieving] I have sewed sackcloth on my skin, and have thrust my horn in the dust. My face is red with weeping. Deep darkness is on my eyelids,", { gap: 0.8 }),
    L("1.8", "job", "JOB 16:17", "[quiet, steady] although there is no violence in my hands, and my prayer is pure.", { gap: 2.5 }),
  ]),
  sc("s2", "My witness is in heaven", "JOB 16:18-22", "Hope rising.", "camp-morning", [env("b2-env", "job-ashes", -22), mus("b2-mus", "mus-job-hope", -18)], [
    L("2.1", "job", "JOB 16:18", "[a cry] Earth, don’t cover my blood. Let my cry have no place to rest.", { gap: 0.8 }),
    L("2.2", "job", "JOB 16:19", "[hope rising] Even now, behold, my witness is in heaven. He who vouches for me is on high.", { gap: 0.8 }),
    L("2.3", "job", "JOB 16:20-21", "[tearful] My friends scoff at me. My eyes pour out tears to God, that he would maintain the right of a man with God, of a son of man with his neighbor!", { gap: 0.8 }),
    L("2.4", "job", "JOB 16:22", "[slow] For when a few years have come, I will go the way of no return.", { gap: 3.0 }),
  ]),
]);

export const JOB_17 = ep(17, 16, "seventeen", "Where Then Is My Hope?", "poetry",
  "His spirit consumed and his days extinct, Job asks: where then is my hope?",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "job"], [
  sc("s1", "My spirit is consumed", "JOB 17:1-9", "The grave is ready.", "camp-morning", [env("b1-env", "job-night", -22), mus("b1-mus", "mus-job-worship", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("Where Then Is My Hope?", "seventeen"),
    opening(),
    L("1.1", "job", "JOB 17:1", "[exhausted] My spirit is consumed. My days are extinct and the grave is ready for me.", { gap: 0.8 }),
    L("1.2", "job", "JOB 17:2", "[bitter] Surely there are mockers with me. My eye dwells on their provocation.", { gap: 0.8 }),
    L("1.3", "job", "JOB 17:3-5", "[pleading] Now give a pledge. Be collateral for me with yourself. Who is there who will strike hands with me? For you have hidden their heart from understanding, therefore you will not exalt them. He who denounces his friends for plunder, even the eyes of his children will fail.", { gap: 0.8 }),
    L("1.4", "job", "JOB 17:6-7", "[hurt] But he has made me a byword of the people. They spit in my face. My eye also is dim by reason of sorrow. All my members are as a shadow.", { gap: 0.8 }),
    L("1.5", "job", "JOB 17:8", "[firmer] Upright men will be astonished at this. The innocent will stir himself up against the godless.", { gap: 0.8 }),
    L("1.6", "job", "JOB 17:9", "[steady] Yet the righteous will hold to his way. He who has clean hands will grow stronger and stronger.", { gap: 2.5 }),
  ]),
  sc("s2", "Where is my hope?", "JOB 17:10-16", "Down to the bars of Sheol.", "camp-morning", [env("b2-env", "job-night", -22), mus("b2-mus", "mus-job-worship", -18)], [
    L("2.1", "job", "JOB 17:10", "[weary, scornful] But as for you all, come back. I will not find a wise man among you.", { gap: 0.8 }),
    L("2.2", "job", "JOB 17:11-12", "[fading] My days are past. My plans are broken off, as are the thoughts of my heart. They change the night into day, saying ‘The light is near’ in the presence of darkness.", { gap: 0.8 }),
    L("2.3", "job", "JOB 17:13-14", "[dark] If I look for Sheol as my house, if I have spread my couch in the darkness, if I have said to corruption, ‘You are my father,’ and to the worm, ‘My mother,’ and ‘My sister,", { gap: 0.8 }),
    L("2.4", "job", "JOB 17:15", "[searching] where then is my hope? As for my hope, who will see it?", { gap: 0.8 }),
    L("2.5", "job", "JOB 17:16", "[very quietly] Shall it go down with me to the gates of Sheol, or descend together into the dust?", { gap: 3.0 }),
  ]),
]);

export const JOB_18 = ep(18, 21, "eighteen", "The Lamp of the Wicked", "poetry",
  "Bildad speaks again: the light of the wicked is put out, and terrors chase him at every side.",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "bildad"], [
  sc("s1", "How long?", "JOB 18:1-4", "Bildad’s impatience.", "camp-morning", [env("b1-env", "job-ashes", -22), mus("b1-mus", "mus-job-debate", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("The Lamp of the Wicked", "eighteen"),
    opening(),
    N("1.1", "JOB 18:1", "[blunt] Then Bildad the Shuhite answered,", { gap: 0.9 }),
    L("1.2", "bildad", "JOB 18:2", "[impatient] How long will you hunt for words? Consider, and afterwards we will speak.", { gap: 0.8 }),
    L("1.3", "bildad", "JOB 18:3", "[offended] Why are we counted as animals, which have become unclean in your sight?", { gap: 0.8 }),
    L("1.4", "bildad", "JOB 18:4", "[scornful] You who tear yourself in your anger, will the earth be forsaken for you? Or will the rock be removed out of its place?", { gap: 2.5 }),
  ]),
  sc("s2", "The light of the wicked", "JOB 18:5-21", "Snares and terrors.", "camp-morning", [env("b2-env", "job-night", -22), mus("b2-mus", "mus-job-debate", -18)], [
    L("2.1", "bildad", "JOB 18:5-7", "[grave] Yes, the light of the wicked will be put out. The spark of his fire won’t shine. The light will be dark in his tent. His lamp above him will be put out. The steps of his strength will be shortened. His own counsel will cast him down.", { gap: 0.8 }),
    L("2.2", "bildad", "JOB 18:8-10", "[ominous] For he is cast into a net by his own feet, and he wanders into its mesh. A snare will take him by the heel. A trap will catch him. A noose is hidden for him in the ground, a trap for him on the path.", { gap: 0.8 }),
    L("2.3", "bildad", "JOB 18:11-13", "[menacing] Terrors will make him afraid on every side, and will chase him at his heels. His strength will be famished. Calamity will be ready at his side. The members of his body will be devoured. The firstborn of death will devour his members.", { gap: 0.8 }),
    L("2.4", "bildad", "JOB 18:14-16", "[cold] He will be rooted out of the security of his tent. He will be brought to the king of terrors. There will dwell in his tent that which is none of his. Sulfur will be scattered on his habitation. His roots will be dried up beneath. His branch will be cut off above.", { gap: 0.8 }),
    L("2.5", "bildad", "JOB 18:17-19", "[grim] His memory will perish from the earth. He will have no name in the street. He will be driven from light into darkness, and chased out of the world. He will have neither son nor grandson among his people, nor any remaining where he lived.", { gap: 0.8 }),
    L("2.6", "bildad", "JOB 18:20", "Those who come after will be astonished at his day, as those who went before were frightened.", { gap: 0.8 }),
    L("2.7", "bildad", "JOB 18:21", "[final] Surely such are the dwellings of the unrighteous. This is the place of him who doesn’t know God.", { gap: 3.0 }),
  ]),
]);

export const JOB_19 = ep(19, 29, "nineteen", "I Know That My Redeemer Lives", "poetry",
  "Forsaken by his friends and family, Job cries for pity — and then declares, “I know that my Redeemer lives.”",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "job"], [
  sc("s1", "How long will you torment me?", "JOB 19:1-22", "God has walled up his way; all have forsaken him.", "camp-morning", [env("b1-env", "job-ashes", -22), mus("b1-mus", "mus-job-worship", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("I Know That My Redeemer Lives", "nineteen"),
    opening(),
    N("1.1", "JOB 19:1", "[weary, hurt] Then Job answered,", { gap: 0.9 }),
    L("1.2", "job", "JOB 19:2-4", "[raw] How long will you torment me, and crush me with words? You have reproached me ten times. You aren’t ashamed that you attack me. If it is true that I have erred, my error remains with myself.", { gap: 0.8 }),
    L("1.3", "job", "JOB 19:5", "If indeed you will magnify yourselves against me, and plead against me my reproach,", { gap: 0.8 }),
    L("1.4", "job", "JOB 19:6-7", "[anguished] know now that God has subverted me, and has surrounded me with his net. “Behold, I cry out of wrong, but I am not heard. I cry for help, but there is no justice.", { gap: 0.8 }),
    L("1.5", "job", "JOB 19:8-9", "[trapped] He has walled up my way so that I can’t pass, and has set darkness in my paths. He has stripped me of my glory, and taken the crown from my head.", { gap: 0.8 }),
    L("1.6", "job", "JOB 19:10-12", "[broken] He has broken me down on every side, and I am gone. He has plucked my hope up like a tree. He has also kindled his wrath against me. He counts me among his adversaries. His troops come on together, build a siege ramp against me, and encamp around my tent.", { gap: 0.8 }),
    L("1.7", "job", "JOB 19:13-15", "[lonely] He has put my brothers far from me. My acquaintances are wholly estranged from me. My relatives have gone away. My familiar friends have forgotten me. Those who dwell in my house and my maids consider me a stranger. I am an alien in their sight.", { gap: 0.8 }),
    L("1.8", "job", "JOB 19:16", "I call to my servant, and he gives me no answer. I beg him with my mouth.", { gap: 0.8 }),
    L("1.9", "job", "JOB 19:17-19", "[aching] My breath is offensive to my wife. I am loathsome to the children of my own mother. Even young children despise me. If I arise, they speak against me. All my familiar friends abhor me. They whom I loved have turned against me.", { gap: 0.8 }),
    L("1.10", "job", "JOB 19:20", "My bones stick to my skin and to my flesh. I have escaped by the skin of my teeth.", { gap: 0.8 }),
    L("1.11", "job", "JOB 19:21-22", "[pleading] Have pity on me. Have pity on me, you my friends, for the hand of God has touched me. Why do you persecute me as God, and are not satisfied with my flesh?", { gap: 2.5 }),
  ]),
  sc("s2", "My Redeemer lives", "JOB 19:23-29", "Job’s great confession.", "camp-morning", [env("b2-env", "job-ashes", -22), mus("b2-mus", "mus-job-hope", -18)], [
    L("2.1", "job", "JOB 19:23-24", "[longing] Oh that my words were now written! Oh that they were inscribed in a book! That with an iron pen and lead they were engraved in the rock forever!", { gap: 0.8 }),
    L("2.2", "job", "JOB 19:25", "[long pause] [rising, certain] But as for me, I know that my Redeemer lives. In the end, he will stand upon the earth.", { gap: 0.8 }),
    L("2.3", "job", "JOB 19:26", "[full, awed] After my skin is destroyed, then I will see God in my flesh,", { gap: 0.8 }),
    L("2.4", "job", "JOB 19:27", "[tender, overwhelmed] whom I, even I, will see on my side. My eyes will see, and not as a stranger. “My heart is consumed within me.", { gap: 0.8 }),
    L("2.5", "job", "JOB 19:28", "[a warning] If you say, ‘How we will persecute him!’ because the root of the matter is found in me,", { gap: 0.8 }),
    L("2.6", "job", "JOB 19:29", "[grave] be afraid of the sword, for wrath brings the punishments of the sword, that you may know there is a judgment.", { gap: 3.0 }),
  ]),
]);

export const JOB_20 = ep(20, 29, "twenty", "The Joy of the Wicked Is Brief", "poetry",
  "Zophar speaks again: the triumph of the wicked is short; the heavens reveal his iniquity.",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "zophar"], [
  sc("s1", "My thoughts answer me", "JOB 20:1-11", "Zophar is stirred to answer.", "camp-morning", [env("b1-env", "job-ashes", -22), mus("b1-mus", "mus-job-debate", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("The Joy of the Wicked Is Brief", "twenty"),
    opening(),
    N("1.1", "JOB 20:1", "[agitated] Then Zophar the Naamathite answered,", { gap: 0.9 }),
    L("1.2", "zophar", "JOB 20:2", "Therefore my thoughts answer me, even by reason of my haste that is in me.", { gap: 0.8 }),
    L("1.3", "zophar", "JOB 20:3", "[offended] I have heard the reproof which puts me to shame. The spirit of my understanding answers me.", { gap: 0.8 }),
    L("1.4", "zophar", "JOB 20:4", "[lecturing] Don’t you know this from old time, since man was placed on earth,", { gap: 0.8 }),
    L("1.5", "zophar", "JOB 20:5", "[grim] that the triumphing of the wicked is short, the joy of the godless but for a moment?", { gap: 0.8 }),
    L("1.6", "zophar", "JOB 20:6-8", "[scornful] Though his height mount up to the heavens, and his head reach to the clouds, yet he will perish forever like his own dung. Those who have seen him will say, ‘Where is he?’ He will fly away as a dream, and will not be found. Yes, he will be chased away like a vision of the night.", { gap: 0.8 }),
    L("1.7", "zophar", "JOB 20:9-11", "The eye which saw him will see him no more, neither will his place see him any more. His children will seek the favor of the poor. His hands will give back his wealth. His bones are full of his youth, but youth will lie down with him in the dust.", { gap: 2.5 }),
  ]),
  sc("s2", "The heritage of the wicked", "JOB 20:12-29", "Sweet evil turned to poison.", "camp-morning", [env("b2-env", "job-ashes", -22), mus("b2-mus", "mus-job-debate", -18)], [
    L("2.1", "zophar", "JOB 20:12-14", "[mocking] Though wickedness is sweet in his mouth, though he hide it under his tongue, though he spare it, and will not let it go, but keep it still within his mouth, yet his food in his bowels is turned. It is cobra venom within him.", { gap: 0.8 }),
    L("2.2", "zophar", "JOB 20:15-17", "[cold] He has swallowed down riches, and he will vomit them up again. God will cast them out of his belly. He will suck cobra venom. The viper’s tongue will kill him. He will not look at the rivers, the flowing streams of honey and butter.", { gap: 0.8 }),
    L("2.3", "zophar", "JOB 20:18-19", "He will restore that for which he labored, and will not swallow it down. He will not rejoice according to the substance that he has gotten. For he has oppressed and forsaken the poor. He has violently taken away a house, and he will not build it up.", { gap: 0.8 }),
    L("2.4", "zophar", "JOB 20:20-22", "[harsh] Because he knew no quietness within him, he will not save anything of that in which he delights. There was nothing left that he didn’t devour, therefore his prosperity will not endure. In the fullness of his sufficiency, distress will overtake him. The hand of everyone who is in misery will come on him.", { gap: 0.8 }),
    L("2.5", "zophar", "JOB 20:23-25", "[menacing] When he is about to fill his belly, God will cast the fierceness of his wrath on him. It will rain on him while he is eating. He will flee from the iron weapon. The bronze arrow will strike him through. He draws it out, and it comes out of his body. Yes, the glittering point comes out of his liver. Terrors are on him.", { gap: 0.8 }),
    L("2.6", "zophar", "JOB 20:26", "All darkness is laid up for his treasures. An unfanned fire will devour him. It will consume that which is left in his tent.", { gap: 0.8 }),
    L("2.7", "zophar", "JOB 20:27-28", "[grave] The heavens will reveal his iniquity. The earth will rise up against him. The increase of his house will depart. They will rush away in the day of his wrath.", { gap: 0.8 }),
    L("2.8", "zophar", "JOB 20:29", "[final] This is the portion of a wicked man from God, the heritage appointed to him by God.", { gap: 3.0 }),
  ]),
]);

export const JOB_21 = ep(21, 34, "twenty-one", "Why Do the Wicked Live?", "poetry",
  "Job answers: the wicked live, grow old and prosper, and go down to Sheol in peace; how then can you comfort me with nonsense?",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "job"], [
  sc("s1", "Listen carefully", "JOB 21:1-6", "Bear with me.", "camp-morning", [env("b1-env", "job-ashes", -22), mus("b1-mus", "mus-job-debate", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("Why Do the Wicked Live?", "twenty-one"),
    opening(),
    N("1.1", "JOB 21:1", "[urgent] Then Job answered,", { gap: 0.9 }),
    L("1.2", "job", "JOB 21:2-3", "[earnest] Listen diligently to my speech. Let this be your consolation. Allow me, and I also will speak. After I have spoken, mock on.", { gap: 0.8 }),
    L("1.3", "job", "JOB 21:4-5", "[troubled] As for me, is my complaint to man? Why shouldn’t I be impatient? Look at me, and be astonished. Lay your hand on your mouth.", { gap: 0.8 }),
    L("1.4", "job", "JOB 21:6", "[a shudder] When I remember, I am troubled. Horror takes hold of my flesh.", { gap: 2.5 }),
  ]),
  sc("s2", "The wicked prosper", "JOB 21:7-34", "Their houses are safe from fear.", "camp-morning", [env("b2-env", "job-ashes", -22), mus("b2-mus", "mus-job-debate", -18)], [
    L("2.1", "job", "JOB 21:7-8", "[bitter wonder] Why do the wicked live, become old, yes, and grow mighty in power? Their child is established with them in their sight, their offspring before their eyes.", { gap: 0.8 }),
    L("2.2", "job", "JOB 21:9-11", "[pointed] Their houses are safe from fear, neither is the rod of God upon them. Their bulls breed without fail. Their cows calve, and don’t miscarry. They send out their little ones like a flock. Their children dance.", { gap: 0.8 }),
    L("2.3", "job", "JOB 21:12", "They sing to the tambourine and harp, and rejoice at the sound of the pipe.", { gap: 0.8 }),
    L("2.4", "job", "JOB 21:13-15", "[bitter] They spend their days in prosperity. In an instant they go down to Sheol. They tell God, ‘Depart from us, for we don’t want to know about your ways. What is the Almighty, that we should serve him? What profit should we have, if we pray to him?", { gap: 0.8 }),
    L("2.5", "job", "JOB 21:16", "Behold, their prosperity is not in their hand. The counsel of the wicked is far from me.", { gap: 0.8 }),
    L("2.6", "job", "JOB 21:17-19", "[challenging] How often is it that the lamp of the wicked is put out, that their calamity comes on them, that God distributes sorrows in his anger? How often is it that they are as stubble before the wind, as chaff that the storm carries away? You say, ‘God lays up his iniquity for his children.’ Let him recompense it to himself, that he may know it.", { gap: 0.8 }),
    L("2.7", "job", "JOB 21:20-21", "Let his own eyes see his destruction. Let him drink of the wrath of the Almighty. For what does he care for his house after him, when the number of his months is cut off?", { gap: 0.8 }),
    L("2.8", "job", "JOB 21:22", "[searching] Shall any teach God knowledge, since he judges those who are high?", { gap: 0.8 }),
    L("2.9", "job", "JOB 21:23-25", "[grave] One dies in his full strength, being wholly at ease and quiet. His pails are full of milk. The marrow of his bones is moistened. Another dies in bitterness of soul, and never tastes of good.", { gap: 0.8 }),
    L("2.10", "job", "JOB 21:26", "They lie down alike in the dust. The worm covers them.", { gap: 0.8 }),
    L("2.11", "job", "JOB 21:27-29", "[wry] Behold, I know your thoughts, the plans with which you would wrong me. For you say, ‘Where is the house of the prince? Where is the tent in which the wicked lived?’ Haven’t you asked wayfaring men? Don’t you know their evidences,", { gap: 0.8 }),
    L("2.12", "job", "JOB 21:30-32", "that the evil man is reserved to the day of calamity, that they are led out to the day of wrath? Who will declare his way to his face? Who will repay him what he has done? Yet he will be borne to the grave. Men will keep watch over the tomb.", { gap: 0.8 }),
    L("2.13", "job", "JOB 21:33", "The clods of the valley will be sweet to him. All men will draw after him, as there were innumerable before him.", { gap: 0.8 }),
    L("2.14", "job", "JOB 21:34", "[cold, final] So how can you comfort me with nonsense, because in your answers there remains only falsehood?", { gap: 3.0 }),
  ]),
]);

export const JOB_22 = ep(22, 30, "twenty-two", "Acquaint Yourself with Him", "poetry",
  "Eliphaz’s last speech: charges against Job, and a call to return to the Almighty and be built up.",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "eliphaz"], [
  sc("s1", "Is not your wickedness great?", "JOB 22:1-20", "Eliphaz’s charges.", "camp-morning", [env("b1-env", "job-ashes", -22), mus("b1-mus", "mus-job-debate", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("Acquaint Yourself with Him", "twenty-two"),
    opening(),
    N("1.1", "JOB 22:1", "[cool] Then Eliphaz the Temanite answered,", { gap: 0.9 }),
    L("1.2", "eliphaz", "JOB 22:2-4", "[probing] Can a man be profitable to God? Surely he who is wise is profitable to himself. Is it any pleasure to the Almighty that you are righteous? Or does it benefit him that you make your ways perfect? Is it for your piety that he reproves you, that he enters with you into judgment?", { gap: 0.8 }),
    L("1.3", "eliphaz", "JOB 22:5", "[accusing] Isn’t your wickedness great? Neither is there any end to your iniquities.", { gap: 0.8 }),
    L("1.4", "eliphaz", "JOB 22:6-8", "[harsh] For you have taken pledges from your brother for nothing, and stripped the naked of their clothing. You haven’t given water to the weary to drink, and you have withheld bread from the hungry. But as for the mighty man, he had the earth. The honorable man, he lived in it.", { gap: 0.8 }),
    L("1.5", "eliphaz", "JOB 22:9", "You have sent widows away empty, and the arms of the fatherless have been broken.", { gap: 0.8 }),
    L("1.6", "eliphaz", "JOB 22:10-11", "[grave] Therefore snares are around you. Sudden fear troubles you, or darkness, so that you can not see, and floods of waters cover you.", { gap: 0.8 }),
    L("1.7", "eliphaz", "JOB 22:12", "[grand] Isn’t God in the heights of heaven? See the height of the stars, how high they are!", { gap: 0.8 }),
    L("1.8", "eliphaz", "JOB 22:13-15", "[mocking] You say, ‘What does God know? Can he judge through the thick darkness? Thick clouds are a covering to him, so that he doesn’t see. He walks on the vault of the sky.’ Will you keep the old way, which wicked men have trodden,", { gap: 0.8 }),
    L("1.9", "eliphaz", "JOB 22:16-18", "who were snatched away before their time, whose foundation was poured out as a stream, who said to God, ‘Depart from us!’ and, ‘What can the Almighty do for us?’ Yet he filled their houses with good things, but the counsel of the wicked is far from me.", { gap: 0.8 }),
    L("1.10", "eliphaz", "JOB 22:19-20", "The righteous see it, and are glad. The innocent ridicule them, saying, ‘Surely those who rose up against us are cut off. The fire has consumed their remnant.", { gap: 2.5 }),
  ]),
  sc("s2", "Acquaint yourself with him", "JOB 22:21-30", "Return to the Almighty.", "camp-morning", [env("b2-env", "job-ashes", -22), mus("b2-mus", "mus-job-hope", -18)], [
    L("2.1", "eliphaz", "JOB 22:21", "[earnest, warmer] Acquaint yourself with him now, and be at peace. By it, good will come to you.", { gap: 0.8 }),
    L("2.2", "eliphaz", "JOB 22:22", "[urging] Please receive instruction from his mouth, and lay up his words in your heart.", { gap: 0.8 }),
    L("2.3", "eliphaz", "JOB 22:23-25", "[warm] If you return to the Almighty, you will be built up, if you put away unrighteousness far from your tents. Lay your treasure in the dust, the gold of Ophir among the stones of the brooks. The Almighty will be your treasure, and precious silver to you.", { gap: 0.8 }),
    L("2.4", "eliphaz", "JOB 22:26-28", "[bright] For then you will delight yourself in the Almighty, and will lift up your face to God. You will make your prayer to him, and he will hear you. You will pay your vows. You will also decree a thing, and it will be established to you. Light will shine on your ways.", { gap: 0.8 }),
    L("2.5", "eliphaz", "JOB 22:29", "[gentle] When they cast down, you will say, ‘be lifted up.’ He will save the humble person.", { gap: 0.8 }),
    L("2.6", "eliphaz", "JOB 22:30", "[firm] He will even deliver him who is not innocent. Yes, he will be delivered through the cleanness of your hands.", { gap: 3.0 }),
  ]),
]);

export const JOB_23 = ep(23, 17, "twenty-three", "I Shall Come Forth Like Gold", "poetry",
  "“Oh that I knew where I might find him!” — he goes forward and back and cannot see God, yet when he has tried me, I will come forth like gold.",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "job"], [
  sc("s1", "Where I might find him", "JOB 23:1-7", "Job longs to stand before God.", "camp-morning", [env("b1-env", "job-ashes", -22), mus("b1-mus", "mus-job-worship", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("I Shall Come Forth Like Gold", "twenty-three"),
    opening(),
    N("1.1", "JOB 23:1", "[weary] Then Job answered,", { gap: 0.9 }),
    L("1.2", "job", "JOB 23:2", "[heavy] Even today my complaint is rebellious. His hand is heavy in spite of my groaning.", { gap: 0.8 }),
    L("1.3", "job", "JOB 23:3-4", "[longing] Oh that I knew where I might find him! That I might come even to his seat! I would set my cause in order before him, and fill my mouth with arguments.", { gap: 0.8 }),
    L("1.4", "job", "JOB 23:5-7", "[earnest] I would know the words which he would answer me, and understand what he would tell me. Would he contend with me in the greatness of his power? No, but he would listen to me. There the upright might reason with him, so I should be delivered forever from my judge.", { gap: 2.5 }),
  ]),
  sc("s2", "Like gold", "JOB 23:8-17", "He knows the way I take.", "camp-morning", [env("b2-env", "job-ashes", -22), mus("b2-mus", "mus-job-hope", -18)], [
    L("2.1", "job", "JOB 23:8-9", "[searching] If I go east, he is not there. If I go west, I can’t find him. He works to the north, but I can’t see him. He turns south, but I can’t catch a glimpse of him.", { gap: 0.8 }),
    L("2.2", "job", "JOB 23:10", "[steady, certain] But he knows the way that I take. When he has tried me, I will come out like gold.", { gap: 0.8 }),
    L("2.3", "job", "JOB 23:11-12", "[firm] My foot has held fast to his steps. I have kept his way, and not turned away. I haven’t gone back from the commandment of his lips. I have treasured up the words of his mouth more than my necessary food.", { gap: 0.8 }),
    L("2.4", "job", "JOB 23:13-14", "[awe] But he stands alone, and who can oppose him? What his soul desires, even that he does. For he performs that which is appointed for me. Many such things are with him.", { gap: 0.8 }),
    L("2.5", "job", "JOB 23:15-16", "[trembling] Therefore I am terrified at his presence. When I consider, I am afraid of him. For God has made my heart faint. The Almighty has terrified me.", { gap: 0.8 }),
    L("2.6", "job", "JOB 23:17", "[quietly] Because I was not cut off before the darkness, neither did he cover the thick darkness from my face.", { gap: 3.0 }),
  ]),
]);

export const JOB_24 = ep(24, 25, "twenty-four", "Rebels Against the Light", "poetry",
  "Why does the Almighty not set times of judgment? The poor are driven out, and the wicked work in the dark.",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "job"], [
  sc("s1", "Why are times not kept?", "JOB 24:1-12", "The oppressed cry out.", "camp-morning", [env("b1-env", "job-ashes", -22), mus("b1-mus", "mus-job-debate", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("Rebels Against the Light", "twenty-four"),
    opening(),
    L("1.1", "job", "JOB 24:1", "[troubled] Why aren’t times laid up by the Almighty? Why don’t those who know him see his days?", { gap: 0.8 }),
    L("1.2", "job", "JOB 24:2-4", "[grave] There are people who remove the landmarks. They violently take away flocks, and feed them. They drive away the donkey of the fatherless, and they take the widow’s ox for a pledge. They turn the needy out of the way. The poor of the earth all hide themselves.", { gap: 0.8 }),
    L("1.3", "job", "JOB 24:5-6", "[pitying] Behold, as wild donkeys in the desert, they go out to their work, seeking diligently for food. The wilderness yields them bread for their children. They cut their food in the field. They glean the vineyard of the wicked.", { gap: 0.8 }),
    L("1.4", "job", "JOB 24:7-9", "[sorrowful] They lie all night naked without clothing, and have no covering in the cold. They are wet with the showers of the mountains, and embrace the rock for lack of a shelter. There are those who pluck the fatherless from the breast, and take a pledge of the poor,", { gap: 0.8 }),
    L("1.5", "job", "JOB 24:10-11", "so that they go around naked without clothing. Being hungry, they carry the sheaves. They make oil within the walls of these men. They tread wine presses, and suffer thirst.", { gap: 0.8 }),
    L("1.6", "job", "JOB 24:12", "[anguished] From out of the populous city, men groan. The soul of the wounded cries out, yet God doesn’t regard the folly.", { gap: 2.5 }),
  ]),
  sc("s2", "Rebels against the light", "JOB 24:13-25", "Those who work in the dark.", "camp-morning", [env("b2-env", "job-night", -22), mus("b2-mus", "mus-job-debate", -18)], [
    L("2.1", "job", "JOB 24:13", "[dark] These are of those who rebel against the light. They don’t know its ways, nor stay in its paths.", { gap: 0.8 }),
    L("2.2", "job", "JOB 24:14-16", "[low] The murderer rises with the light. He kills the poor and needy. In the night he is like a thief. The eye also of the adulterer waits for the twilight, saying, ‘No eye will see me.’ He disguises his face. In the dark they dig through houses. They shut themselves up in the daytime. They don’t know the light.", { gap: 0.8 }),
    L("2.3", "job", "JOB 24:17", "[ominous] For the morning is to all of them like thick darkness, for they know the terrors of the thick darkness.", { gap: 0.8 }),
    L("2.4", "job", "JOB 24:18-20", "[bitter] They are foam on the surface of the waters. Their portion is cursed on the earth. They don’t turn into the way of the vineyards. Drought and heat consume the snow waters, so does Sheol those who have sinned. The womb will forget him. The worm will feed sweetly on him. He will be no more remembered. Unrighteousness will be broken as a tree.", { gap: 0.8 }),
    L("2.5", "job", "JOB 24:21", "He devours the barren who don’t bear. He shows no kindness to the widow.", { gap: 0.8 }),
    L("2.6", "job", "JOB 24:22-24", "[grave] Yet God preserves the mighty by his power. He rises up who has no assurance of life. God gives them security, and they rest in it. His eyes are on their ways. They are exalted; yet a little while, and they are gone. Yes, they are brought low, they are taken out of the way as all others, and are cut off as the tops of the ears of grain.", { gap: 0.8 }),
    L("2.7", "job", "JOB 24:25", "[challenging] If it isn’t so now, who will prove me a liar, and make my speech worth nothing?", { gap: 3.0 }),
  ]),
]);

export const JOB_25 = ep(25, 6, "twenty-five", "How Can Man Be Clean?", "poetry",
  "Bildad’s short last speech: dominion and fear are with God; how can man be clean before him?",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "bildad"], [
  sc("s1", "Dominion and fear", "JOB 25:1-6", "Even the moon is not bright in his eyes.", "camp-morning", [env("b1-env", "job-night", -22), mus("b1-mus", "mus-job-debate", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("How Can Man Be Clean?", "twenty-five"),
    opening(),
    N("1.1", "JOB 25:1", "[measured] Then Bildad the Shuhite answered,", { gap: 0.9 }),
    L("1.2", "bildad", "JOB 25:2", "[grand] Dominion and fear are with him. He makes peace in his high places.", { gap: 0.8 }),
    L("1.3", "bildad", "JOB 25:3", "[awe] Can his armies be counted? On whom does his light not arise?", { gap: 0.8 }),
    L("1.4", "bildad", "JOB 25:4", "[solemn] How then can man be just with God? Or how can he who is born of a woman be clean?", { gap: 0.8 }),
    L("1.5", "bildad", "JOB 25:5", "[cold] Behold, even the moon has no brightness, and the stars are not pure in his sight;", { gap: 0.8 }),
    L("1.6", "bildad", "JOB 25:6", "[contemptuous] How much less man, who is a worm, and the son of man, who is a worm!", { gap: 3.0 }),
  ]),
]);

export const JOB_26 = ep(26, 14, "twenty-six", "The Edges of His Ways", "poetry",
  "Job mocks his friends’ help, then speaks of God, who hangs the earth on nothing — and these are only the edges of his ways.",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "job"], [
  sc("s1", "How you have helped", "JOB 26:1-4", "Job’s sarcasm.", "camp-morning", [env("b1-env", "job-ashes", -22), mus("b1-mus", "mus-job-court", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("The Edges of His Ways", "twenty-six"),
    opening(),
    N("1.1", "JOB 26:1", "[sarcastic] Then Job answered,", { gap: 0.9 }),
    L("1.2", "job", "JOB 26:2-3", "[wry] How have you helped him who is without power! How have you saved the arm that has no strength! How have you counseled him who has no wisdom, and plentifully declared sound knowledge!", { gap: 0.8 }),
    L("1.3", "job", "JOB 26:4", "[sharp] To whom have you uttered words? Whose spirit came out of you?", { gap: 2.5 }),
  ]),
  sc("s2", "The edges of his ways", "JOB 26:5-14", "The God who hangs the earth on nothing.", "camp-morning", [env("b2-env", "job-night", -22), mus("b2-mus", "mus-job-court", -18)], [
    L("2.1", "job", "JOB 26:5-6", "[hushed, awe] The departed spirits tremble, those beneath the waters and all that live in them. Sheol is naked before God, and Abaddon has no covering.", { gap: 0.8 }),
    L("2.2", "job", "JOB 26:7-9", "[wonder] He stretches out the north over empty space, and hangs the earth on nothing. He binds up the waters in his thick clouds, and the cloud is not burst under them. He encloses the face of his throne, and spreads his cloud on it.", { gap: 0.8 }),
    L("2.3", "job", "JOB 26:10-11", "[grand] He has described a boundary on the surface of the waters, and to the confines of light and darkness. The pillars of heaven tremble and are astonished at his rebuke.", { gap: 0.8 }),
    L("2.4", "job", "JOB 26:12-13", "[rising] He stirs up the sea with his power, and by his understanding he strikes through Rahab. By his Spirit the heavens are garnished. His hand has pierced the swift serpent.", { gap: 0.8 }),
    L("2.5", "job", "JOB 26:14", "[slow, whispering] Behold, these are but the outskirts of his ways. How small a whisper do we hear of him! But the thunder of his power who can understand?", { gap: 3.0 }),
  ]),
]);

export const JOB_27 = ep(27, 23, "twenty-seven", "My Integrity", "poetry",
  "As God lives, Job will not let go of his integrity; and he speaks of the portion of the wicked.",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "job"], [
  sc("s1", "My integrity", "JOB 27:1-6", "Job’s oath.", "camp-morning", [env("b1-env", "job-ashes", -22), mus("b1-mus", "mus-job-debate", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("My Integrity", "twenty-seven"),
    opening(),
    N("1.1", "JOB 27:1", "[a beat] Job again took up his parable, and said,", { gap: 0.9 }),
    L("1.2", "job", "JOB 27:2", "[solemn oath] As God lives, who has taken away my right, the Almighty, who has made my soul bitter", { gap: 0.8 }),
    L("1.3", "job", "JOB 27:3-4", "[earnest] (for the length of my life is still in me, and the spirit of God is in my nostrils); surely my lips will not speak unrighteousness, neither will my tongue utter deceit.", { gap: 0.8 }),
    L("1.4", "job", "JOB 27:5", "[firm] Far be it from me that I should justify you. Until I die I will not put away my integrity from me.", { gap: 0.8 }),
    L("1.5", "job", "JOB 27:6", "[resolute] I hold fast to my righteousness, and will not let it go. My heart will not reproach me so long as I live.", { gap: 2.5 }),
  ]),
  sc("s2", "The portion of the wicked", "JOB 27:7-23", "What hope has the godless?", "camp-morning", [env("b2-env", "job-ashes", -22), mus("b2-mus", "mus-job-debate", -18)], [
    L("2.1", "job", "JOB 27:7", "[stern] Let my enemy be as the wicked. Let him who rises up against me be as the unrighteous.", { gap: 0.8 }),
    L("2.2", "job", "JOB 27:8-10", "[searching] For what is the hope of the godless, when he is cut off, when God takes away his life? Will God hear his cry when trouble comes on him? Will he delight himself in the Almighty, and call on God at all times?", { gap: 0.8 }),
    L("2.3", "job", "JOB 27:11-12", "I will teach you about the hand of God. I will not conceal that which is with the Almighty. Behold, all of you have seen it yourselves; why then have you become altogether vain?", { gap: 0.8 }),
    L("2.4", "job", "JOB 27:13-15", "[grave] This is the portion of a wicked man with God, the heritage of oppressors, which they receive from the Almighty. If his children are multiplied, it is for the sword. His offspring will not be satisfied with bread. Those who remain of him will be buried in death. His widows will make no lamentation.", { gap: 0.8 }),
    L("2.5", "job", "JOB 27:16-18", "Though he heap up silver as the dust, and prepare clothing as the clay; he may prepare it, but the just will put it on, and the innocent will divide the silver. He builds his house as the moth, as a booth which the watchman makes.", { gap: 0.8 }),
    L("2.6", "job", "JOB 27:19", "[dark] He lies down rich, but he will not do so again. He opens his eyes, and he is not.", { gap: 0.8 }),
    L("2.7", "job", "JOB 27:20-22", "[ominous] Terrors overtake him like waters. A storm steals him away in the night. The east wind carries him away, and he departs. It sweeps him out of his place. For it hurls at him, and does not spare, as he flees away from his hand.", { gap: 0.8 }),
    L("2.8", "job", "JOB 27:23", "[final] Men will clap their hands at him, and will hiss him out of his place.", { gap: 3.0 }),
  ]),
]);

export const JOB_28 = ep(28, 28, "twenty-eight", "Where Shall Wisdom Be Found?", "poetry",
  "Men dig for silver and gold in the dark of the earth, but where shall wisdom be found? “The fear of the Lord, that is wisdom.”",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "job"], [
  sc("s1", "A mine for silver", "JOB 28:1-11", "Men search the earth’s depths.", "camp-morning", [env("b1-env", "job-night", -22), mus("b1-mus", "mus-job-court", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("Where Shall Wisdom Be Found?", "twenty-eight"),
    opening(),
    L("1.1", "job", "JOB 28:1-2", "[calm, storytelling] Surely there is a mine for silver, and a place for gold which they refine. Iron is taken out of the earth, and copper is smelted out of the ore.", { gap: 0.8 }),
    L("1.2", "job", "JOB 28:3-5", "[wonder] Man sets an end to darkness, and searches out, to the furthest bound, the stones of obscurity and of thick darkness. He breaks open a shaft away from where people live. They are forgotten by the foot. They hang far from men, they swing back and forth. As for the earth, out of it comes bread. Underneath it is turned up as it were by fire.", { gap: 0.8 }),
    L("1.3", "job", "JOB 28:6", "Sapphires come from its rocks. It has dust of gold.", { gap: 0.8 }),
    L("1.4", "job", "JOB 28:7-8", "[quiet] That path no bird of prey knows, neither has the falcon’s eye seen it. The proud animals have not trodden it, nor has the fierce lion passed by there.", { gap: 0.8 }),
    L("1.5", "job", "JOB 28:9-11", "[vivid] He puts his hand on the flinty rock, and he overturns the mountains by the roots. He cuts out channels among the rocks. His eye sees every precious thing. He binds the streams that they don’t trickle. The thing that is hidden he brings out to light.", { gap: 2.5 }),
  ]),
  sc("s2", "Where is wisdom?", "JOB 28:12-28", "Only God knows its place.", "camp-morning", [env("b2-env", "job-night", -22), mus("b2-mus", "mus-job-hope", -18)], [
    L("2.1", "job", "JOB 28:12", "[long pause] [searching] But where will wisdom be found? Where is the place of understanding?", { gap: 0.8 }),
    L("2.2", "job", "JOB 28:13-14", "[slow] Man doesn’t know its price, and it isn’t found in the land of the living. The deep says, ‘It isn’t in me.’ The sea says, ‘It isn’t with me.", { gap: 0.8 }),
    L("2.3", "job", "JOB 28:15-17", "[measured] It can’t be gotten for gold, neither will silver be weighed for its price. It can’t be valued with the gold of Ophir, with the precious onyx, or the sapphire. Gold and glass can’t equal it, neither will it be exchanged for jewels of fine gold.", { gap: 0.8 }),
    L("2.4", "job", "JOB 28:18-19", "No mention will be made of coral or of crystal. Yes, the price of wisdom is above rubies. The topaz of Ethiopia will not equal it. It won’t be valued with pure gold.", { gap: 0.8 }),
    L("2.5", "job", "JOB 28:20-22", "[searching, quieter] Where then does wisdom come from? Where is the place of understanding? Seeing it is hidden from the eyes of all living, and kept close from the birds of the sky. Destruction and Death say, ‘We have heard a rumor of it with our ears.", { gap: 0.8 }),
    L("2.6", "job", "JOB 28:23", "[reverent] God understands its way, and he knows its place.", { gap: 0.8 }),
    L("2.7", "job", "JOB 28:24-26", "[awe] For he looks to the ends of the earth, and sees under the whole sky. He establishes the force of the wind. Yes, he measures out the waters by measure. When he made a decree for the rain, and a way for the lightning of the thunder,", { gap: 0.8 }),
    L("2.8", "job", "JOB 28:27", "[slow, weighty] then he saw it, and declared it. He established it, yes, and searched it out.", { gap: 0.8 }),
    L("2.9", "job", "JOB 28:28", "[a beat] [slow, every word] To man he said, ‘Behold, the fear of the Lord, that is wisdom. To depart from evil is understanding.", { gap: 3.0 }),
  ]),
]);

export const JOB_29 = ep(29, 25, "twenty-nine", "The Months of Old", "poetry",
  "Job remembers the days when God watched over him, the young men stepped aside and he was eyes to the blind and feet to the lame.",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "job"], [
  sc("s1", "The months of old", "JOB 29:1-10", "When God’s lamp shone on his head.", "camp-morning", [env("b1-env", "job-estate", -22), mus("b1-mus", "mus-job-blessing", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("The Months of Old", "twenty-nine"),
    opening(),
    N("1.1", "JOB 29:1", "[a beat] Job again took up his parable, and said,", { gap: 0.9 }),
    L("1.2", "job", "JOB 29:2", "[wistful] Oh that I were as in the months of old, as in the days when God watched over me;", { gap: 0.8 }),
    L("1.3", "job", "JOB 29:3-4", "[warm, remembering] when his lamp shone on my head, and by his light I walked through darkness, as I was in my prime, when the friendship of God was in my tent,", { gap: 0.8 }),
    L("1.4", "job", "JOB 29:5-6", "[tender] when the Almighty was yet with me, and my children were around me, when my steps were washed with butter, and the rock poured out streams of oil for me,", { gap: 0.8 }),
    L("1.5", "job", "JOB 29:7-9", "[proud, warm] when I went out to the city gate, when I prepared my seat in the street. The young men saw me and hid themselves. The aged rose up and stood. The princes refrained from talking, and laid their hand on their mouth.", { gap: 0.8 }),
    L("1.6", "job", "JOB 29:10", "The voice of the nobles was hushed, and their tongue stuck to the roof of their mouth.", { gap: 2.5 }),
  ]),
  sc("s2", "I put on righteousness", "JOB 29:11-25", "Eyes to the blind.", "camp-morning", [env("b2-env", "job-estate", -22), mus("b2-mus", "mus-job-blessing", -18)], [
    L("2.1", "job", "JOB 29:11", "[warm] For when the ear heard me, then it blessed me, and when the eye saw me, it commended me,", { gap: 0.8 }),
    L("2.2", "job", "JOB 29:12-13", "[earnest] because I delivered the poor who cried, and the fatherless also, who had no one to help him, the blessing of him who was ready to perish came on me, and I caused the widow’s heart to sing for joy.", { gap: 0.8 }),
    L("2.3", "job", "JOB 29:14-16", "[strong] I put on righteousness, and it clothed me. My justice was as a robe and a diadem. I was eyes to the blind, and feet to the lame. I was a father to the needy. I researched the cause of him whom I didn’t know.", { gap: 0.8 }),
    L("2.4", "job", "JOB 29:17", "I broke the jaws of the unrighteous and plucked the prey out of his teeth.", { gap: 0.8 }),
    L("2.5", "job", "JOB 29:18-20", "[peaceful] Then I said, ‘I will die in my own house, I will count my days as the sand. My root is spread out to the waters. The dew lies all night on my branch. My glory is fresh in me. My bow is renewed in my hand.", { gap: 0.8 }),
    L("2.6", "job", "JOB 29:21-23", "[warm] Men listened to me, waited, and kept silence for my counsel. After my words they didn’t speak again. My speech fell on them. They waited for me as for the rain. Their mouths drank as with the spring rain.", { gap: 0.8 }),
    L("2.7", "job", "JOB 29:24", "I smiled on them when they had no confidence. They didn’t reject the light of my face.", { gap: 0.8 }),
    L("2.8", "job", "JOB 29:25", "[slow, wistful] I chose out their way, and sat as chief. I lived as a king in the army, as one who comforts the mourners.", { gap: 3.0 }),
  ]),
]);

export const JOB_30 = ep(30, 31, "thirty", "Now They Mock Me", "poetry",
  "But now the young mock him, terrors are turned on him, and he cries to God without answer; his harp is turned to mourning.",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "job"], [
  sc("s1", "Now they mock me", "JOB 30:1-15", "Derision and terror.", "camp-morning", [env("b1-env", "job-ashes", -22), mus("b1-mus", "mus-job-worship", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("Now They Mock Me", "thirty"),
    opening(),
    L("1.1", "job", "JOB 30:1-3", "[bitter] But now those who are younger than I have me in derision, whose fathers I considered unworthy to put with my sheep dogs. Of what use is the strength of their hands to me, men in whom ripe age has perished? They are gaunt from lack and famine. They gnaw the dry ground, in the gloom of waste and desolation.", { gap: 0.8 }),
    L("1.2", "job", "JOB 30:4-6", "They pluck salt herbs by the bushes. The roots of the broom tree are their food. They are driven out from among men. They cry after them as after a thief, so that they live in frightful valleys, and in holes of the earth and of the rocks.", { gap: 0.8 }),
    L("1.3", "job", "JOB 30:7", "They bray among the bushes. They are gathered together under the nettles.", { gap: 0.8 }),
    L("1.4", "job", "JOB 30:8", "[scornful] They are children of fools, yes, children of wicked men. They were flogged out of the land.", { gap: 0.8 }),
    L("1.5", "job", "JOB 30:9-10", "[hurt] Now I have become their song. Yes, I am a byword to them. They abhor me, they stand aloof from me, and don’t hesitate to spit in my face.", { gap: 0.8 }),
    L("1.6", "job", "JOB 30:11-13", "[raw] For he has untied his cord, and afflicted me; and they have thrown off restraint before me. On my right hand rise the rabble. They thrust aside my feet. They cast their ways of destruction up against me. They mar my path. They promote my destruction without anyone’s help.", { gap: 0.8 }),
    L("1.7", "job", "JOB 30:14", "As through a wide breach they come. They roll themselves in amid the ruin.", { gap: 0.8 }),
    L("1.8", "job", "JOB 30:15", "[afraid] Terrors have turned on me. They chase my honor as the wind. My welfare has passed away as a cloud.", { gap: 2.5 }),
  ]),
  sc("s2", "I cry to you", "JOB 30:16-31", "No answer.", "camp-morning", [env("b2-env", "job-night", -22), mus("b2-mus", "mus-job-worship", -18)], [
    L("2.1", "job", "JOB 30:16-18", "[broken] Now my soul is poured out within me. Days of affliction have taken hold of me. In the night season my bones are pierced in me, and the pains that gnaw me take no rest. My garment is disfigured by great force. It binds me about as the collar of my tunic.", { gap: 0.8 }),
    L("2.2", "job", "JOB 30:19", "[anguished] He has cast me into the mire. I have become like dust and ashes.", { gap: 0.8 }),
    L("2.3", "job", "JOB 30:20-22", "[a cry] I cry to you, and you do not answer me. I stand up, and you gaze at me. You have turned to be cruel to me. With the might of your hand you persecute me. You lift me up to the wind, and drive me with it. You dissolve me in the storm.", { gap: 0.8 }),
    L("2.4", "job", "JOB 30:23-24", "[dark] For I know that you will bring me to death, to the house appointed for all living. “However doesn’t one stretch out a hand in his fall? Or in his calamity therefore cry for help?", { gap: 0.8 }),
    L("2.5", "job", "JOB 30:25", "[pleading] Didn’t I weep for him who was in trouble? Wasn’t my soul grieved for the needy?", { gap: 0.8 }),
    L("2.6", "job", "JOB 30:26-28", "[bitter] When I looked for good, then evil came. When I waited for light, darkness came. My heart is troubled, and doesn’t rest. Days of affliction have come on me. I go mourning without the sun. I stand up in the assembly, and cry for help.", { gap: 0.8 }),
    L("2.7", "job", "JOB 30:29-30", "[lonely] I am a brother to jackals, and a companion to ostriches. My skin grows black and peels from me. My bones are burned with heat.", { gap: 0.8 }),
    L("2.8", "job", "JOB 30:31", "[very quietly] Therefore my harp has turned to mourning, and my pipe into the voice of those who weep.", { gap: 3.0 }),
  ]),
]);

export const JOB_31 = ep(31, 40, "thirty-one", "Let the Almighty Answer Me", "poetry",
  "Job’s final oath of innocence — his eyes, his servants, the poor, his gold — and his signature: “Let the Almighty answer me!”",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "job"], [
  sc("s1", "A covenant with my eyes", "JOB 31:1-23", "If I have walked with falsehood…", "camp-morning", [env("b1-env", "job-ashes", -22), mus("b1-mus", "mus-job-debate", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("Let the Almighty Answer Me", "thirty-one"),
    opening(),
    L("1.1", "job", "JOB 31:1-3", "[solemn] I made a covenant with my eyes; how then should I look lustfully at a young woman? For what is the portion from God above, and the heritage from the Almighty on high? Is it not calamity to the unrighteous, and disaster to the workers of iniquity?", { gap: 0.8 }),
    L("1.2", "job", "JOB 31:4", "[earnest] Doesn’t he see my ways, and count all my steps?", { gap: 0.8 }),
    L("1.3", "job", "JOB 31:5-7", "[an oath] If I have walked with falsehood, and my foot has hurried to deceit (let me be weighed in an even balance, that God may know my integrity); if my step has turned out of the way, if my heart walked after my eyes, if any defilement has stuck to my hands,", { gap: 0.8 }),
    L("1.4", "job", "JOB 31:8", "then let me sow, and let another eat. Yes, let the produce of my field be rooted out.", { gap: 0.8 }),
    L("1.5", "job", "JOB 31:9-11", "[firm] If my heart has been enticed to a woman, and I have laid wait at my neighbor’s door, then let my wife grind for another, and let others sleep with her. For that would be a heinous crime. Yes, it would be an iniquity to be punished by the judges,", { gap: 0.8 }),
    L("1.6", "job", "JOB 31:12", "for it is a fire that consumes to destruction, and would root out all my increase.", { gap: 0.8 }),
    L("1.7", "job", "JOB 31:13-14", "[earnest] If I have despised the cause of my male servant or of my female servant, when they contended with me, what then will I do when God rises up? When he visits, what will I answer him?", { gap: 0.8 }),
    L("1.8", "job", "JOB 31:15", "[reverent] Didn’t he who made me in the womb make him? Didn’t one fashion us in the womb?", { gap: 0.8 }),
    L("1.9", "job", "JOB 31:16-18", "[warm] If I have withheld the poor from their desire, or have caused the eyes of the widow to fail, or have eaten my morsel alone, and the fatherless has not eaten of it (no, from my youth he grew up with me as with a father, I have guided her from my mother’s womb);", { gap: 0.8 }),
    L("1.10", "job", "JOB 31:19-21", "if I have seen any perish for want of clothing, or that the needy had no covering; if his heart hasn’t blessed me, if he hasn’t been warmed with my sheep’s fleece; if I have lifted up my hand against the fatherless, because I saw my help in the gate;", { gap: 0.8 }),
    L("1.11", "job", "JOB 31:22", "then let my shoulder fall from the shoulder blade, and my arm be broken from the bone.", { gap: 0.8 }),
    L("1.12", "job", "JOB 31:23", "[grave] For calamity from God is a terror to me. Because of his majesty, I can do nothing.", { gap: 2.5 }),
  ]),
  sc("s2", "Here is my signature", "JOB 31:24-40", "Let the Almighty answer.", "camp-morning", [env("b2-env", "job-ashes", -22), mus("b2-mus", "mus-job-debate", -18)], [
    L("2.1", "job", "JOB 31:24-25", "[searching] If I have made gold my hope, and have said to the fine gold, ‘You are my confidence;’ If I have rejoiced because my wealth was great, and because my hand had gotten much;", { gap: 0.8 }),
    L("2.2", "job", "JOB 31:26-28", "[firm] if I have seen the sun when it shined, or the moon moving in splendor, and my heart has been secretly enticed, and my hand threw a kiss from my mouth; this also would be an iniquity to be punished by the judges, for I would have denied the God who is above.", { gap: 0.8 }),
    L("2.3", "job", "JOB 31:29-31", "[honest] If I have rejoiced at the destruction of him who hated me, or lifted up myself when evil found him (I have certainly not allowed my mouth to sin by asking his life with a curse); if the men of my tent have not said, ‘Who can find one who has not been filled with his meat?", { gap: 0.8 }),
    L("2.4", "job", "JOB 31:32-34", "(the foreigner has not camped in the street, but I have opened my doors to the traveler); if like Adam I have covered my transgressions, by hiding my iniquity in my heart, because I feared the great multitude, and the contempt of families terrified me, so that I kept silence, and didn’t go out of the door—", { gap: 0.8 }),
    L("2.5", "job", "JOB 31:35", "[rising, urgent] oh that I had one to hear me! Behold, here is my signature! Let the Almighty answer me! Let the accuser write my indictment!", { gap: 0.8 }),
    L("2.6", "job", "JOB 31:36-37", "[defiant] Surely I would carry it on my shoulder, and I would bind it to me as a crown. I would declare to him the number of my steps. I would go near to him like a prince.", { gap: 0.8 }),
    L("2.7", "job", "JOB 31:38-39", "[steady] If my land cries out against me, and its furrows weep together; if I have eaten its fruits without money, or have caused its owners to lose their life,", { gap: 0.8 }),
    L("2.8", "job", "JOB 31:40", "let briers grow instead of wheat, and stinkweed instead of barley."),
    N("2.9", "JOB 31:40", "[a beat] The words of Job are ended.", { gap: 3.0 }),
  ]),
]);

export const JOB_32 = ep(32, 22, "thirty-two", "Elihu Speaks", "poetry",
  "The three friends fall silent. Young Elihu, angry with Job and with them, has waited because they were older — and now he is full of words.",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "elihu"], [
  sc("s1", "Three men ceased", "JOB 32:1-6", "Elihu’s anger is kindled.", "camp-morning", [env("b1-env", "job-ashes", -22), mus("b1-mus", "mus-job-debate", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("Elihu Speaks", "thirty-two"),
    opening(),
    N("1.1", "JOB 32:1", "[measured] So these three men ceased to answer Job, because he was righteous in his own eyes.", { gap: 0.9 }),
    N("1.2", "JOB 32:2", "[a beat, sharper] Then the wrath of Elihu the son of Barachel, the Buzite, of the family of Ram, was kindled against Job. His wrath was kindled because he justified himself rather than God.", { gap: 0.9 }),
    N("1.3", "JOB 32:3", "Also his wrath was kindled against his three friends, because they had found no answer, and yet had condemned Job.", { gap: 0.9 }),
    N("1.4", "JOB 32:4", "Now Elihu had waited to speak to Job, because they were older than he.", { gap: 0.9 }),
    N("1.5", "JOB 32:5", "[grave] When Elihu saw that there was no answer in the mouth of these three men, his wrath was kindled.", { gap: 0.9 }),
    N("1.6", "JOB 32:6", "Elihu the son of Barachel the Buzite answered,", { gap: 0.4 }),
    L("1.7", "elihu", "JOB 32:6", "[eager, careful] I am young, and you are very old. Therefore I held back, and didn’t dare show you my opinion.", { gap: 2.5 }),
  ]),
  sc("s2", "Full of words", "JOB 32:7-22", "The breath of the Almighty gives understanding.", "camp-morning", [env("b2-env", "job-ashes", -22), mus("b2-mus", "mus-job-debate", -18)], [
    L("2.1", "elihu", "JOB 32:7", "[respectful] I said, ‘Days should speak, and multitude of years should teach wisdom.", { gap: 0.8 }),
    L("2.2", "elihu", "JOB 32:8-9", "[earnest] But there is a spirit in man, and the Spirit of the Almighty gives them understanding. It is not the great who are wise, nor the aged who understand justice.", { gap: 0.8 }),
    L("2.3", "elihu", "JOB 32:10-12", "[bolder] Therefore I said, ‘Listen to me; I also will show my opinion.’ “Behold, I waited for your words, and I listened for your reasoning, while you searched out what to say. Yes, I gave you my full attention, but there was no one who convinced Job, or who answered his words, among you.", { gap: 0.8 }),
    L("2.4", "elihu", "JOB 32:13-14", "Beware lest you say, ‘We have found wisdom. God may refute him, not man;’ for he has not directed his words against me; neither will I answer him with your speeches.", { gap: 0.8 }),
    L("2.5", "elihu", "JOB 32:15-17", "[impatient] They are amazed. They answer no more. They don’t have a word to say. Shall I wait, because they don’t speak, because they stand still, and answer no more? I also will answer my part, and I also will show my opinion.", { gap: 0.8 }),
    L("2.6", "elihu", "JOB 32:18", "[bursting] For I am full of words. The spirit within me constrains me.", { gap: 0.8 }),
    L("2.7", "elihu", "JOB 32:19-20", "[urgent] Behold, my breast is as wine which has no vent; like new wineskins it is ready to burst. I will speak, that I may be refreshed. I will open my lips and answer.", { gap: 0.8 }),
    L("2.8", "elihu", "JOB 32:21", "[firm] Please don’t let me respect any man’s person, neither will I give flattering titles to any man.", { gap: 0.8 }),
    L("2.9", "elihu", "JOB 32:22", "[earnest] For I don’t know how to give flattering titles, or else my Maker would soon take me away.", { gap: 3.0 }),
  ]),
]);

export const JOB_33 = ep(33, 33, "thirty-three", "God Speaks in Dreams", "poetry",
  "Elihu tells Job that God speaks — in dreams, in pain on a bed — and redeems a soul from going down to the pit.",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "elihu"], [
  sc("s1", "Hear my speech", "JOB 33:1-13", "Elihu addresses Job.", "camp-morning", [env("b1-env", "job-ashes", -22), mus("b1-mus", "mus-job-debate", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("God Speaks in Dreams", "thirty-three"),
    opening(),
    L("1.1", "elihu", "JOB 33:1-3", "[earnest] However, Job, please hear my speech, and listen to all my words. See now, I have opened my mouth. My tongue has spoken in my mouth. My words will utter the uprightness of my heart. That which my lips know they will speak sincerely.", { gap: 0.8 }),
    L("1.2", "elihu", "JOB 33:4-5", "[reverent] The Spirit of God has made me, and the breath of the Almighty gives me life. If you can, answer me. Set your words in order before me, and stand up.", { gap: 0.8 }),
    L("1.3", "elihu", "JOB 33:6-7", "[gentle] Behold, I am toward God even as you are. I am also formed out of the clay. Behold, my terror will not make you afraid, neither will my pressure be heavy on you.", { gap: 0.8 }),
    L("1.4", "elihu", "JOB 33:8-10", "[pointed] Surely you have spoken in my hearing, I have heard the voice of your words, saying, ‘I am clean, without disobedience. I am innocent, neither is there iniquity in me. Behold, he finds occasions against me. He counts me for his enemy.", { gap: 0.8 }),
    L("1.5", "elihu", "JOB 33:11", "He puts my feet in the stocks. He marks all my paths.", { gap: 0.8 }),
    L("1.6", "elihu", "JOB 33:12-13", "[firm] Behold, I will answer you. In this you are not just, for God is greater than man. Why do you strive against him, because he doesn’t give account of any of his matters?", { gap: 2.5 }),
  ]),
  sc("s2", "God speaks", "JOB 33:14-33", "A ransom for the soul.", "camp-morning", [env("b2-env", "job-night", -22), mus("b2-mus", "mus-job-hope", -18)], [
    L("2.1", "elihu", "JOB 33:14", "[slow, wise] For God speaks once, yes twice, though man pays no attention.", { gap: 0.8 }),
    L("2.2", "elihu", "JOB 33:15-17", "[hushed] In a dream, in a vision of the night, when deep sleep falls on men, in slumbering on the bed, then he opens the ears of men, and seals their instruction, that he may withdraw man from his purpose, and hide pride from man.", { gap: 0.8 }),
    L("2.3", "elihu", "JOB 33:18", "He keeps back his soul from the pit, and his life from perishing by the sword.", { gap: 0.8 }),
    L("2.4", "elihu", "JOB 33:19-21", "[grave] He is chastened also with pain on his bed, with continual strife in his bones, so that his life abhors bread, and his soul dainty food. His flesh is so consumed away that it can’t be seen. His bones that were not seen stick out.", { gap: 0.8 }),
    L("2.5", "elihu", "JOB 33:22", "Yes, his soul draws near to the pit, and his life to the destroyers.", { gap: 0.8 }),
    L("2.6", "elihu", "JOB 33:23", "[hopeful] If there is beside him an angel, an interpreter, one among a thousand, to show to man what is right for him,", { gap: 0.8 }),
    L("2.7", "elihu", "JOB 33:24-25", "[warm] then God is gracious to him, and says, ‘Deliver him from going down to the pit, I have found a ransom.’ His flesh will be fresher than a child’s. He returns to the days of his youth.", { gap: 0.8 }),
    L("2.8", "elihu", "JOB 33:26-27", "[joyful] He prays to God, and he is favorable to him, so that he sees his face with joy. He restores to man his righteousness. He sings before men, and says, ‘I have sinned, and perverted that which was right, and it didn’t profit me.", { gap: 0.8 }),
    L("2.9", "elihu", "JOB 33:28-30", "[bright] He has redeemed my soul from going into the pit. My life will see the light.’ “Behold, God does all these things, twice, yes three times, with a man, to bring back his soul from the pit, that he may be enlightened with the light of the living.", { gap: 0.8 }),
    L("2.10", "elihu", "JOB 33:31-32", "[urgent] Mark well, Job, and listen to me. Hold your peace, and I will speak. If you have anything to say, answer me. Speak, for I desire to justify you.", { gap: 0.8 }),
    L("2.11", "elihu", "JOB 33:33", "[gentle] If not, listen to me. Hold your peace, and I will teach you wisdom.", { gap: 3.0 }),
  ]),
]);

export const JOB_34 = ep(34, 37, "thirty-four", "Far Be It from God", "poetry",
  "Elihu insists: far be it from God to do wickedness; his eyes are on the ways of man, and Job speaks without knowledge.",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "elihu"], [
  sc("s1", "Let us choose justice", "JOB 34:1-15", "God will not do wickedly.", "camp-morning", [env("b1-env", "job-ashes", -22), mus("b1-mus", "mus-job-debate", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("Far Be It from God", "thirty-four"),
    opening(),
    N("1.1", "JOB 34:1", "[measured] Moreover Elihu answered,", { gap: 0.9 }),
    L("1.2", "elihu", "JOB 34:2-4", "[calling] Hear my words, you wise men. Give ear to me, you who have knowledge. For the ear tries words, as the palate tastes food. Let us choose for us that which is right. Let us know among ourselves what is good.", { gap: 0.8 }),
    L("1.3", "elihu", "JOB 34:5-7", "[pointed] For Job has said, ‘I am righteous, God has taken away my right. Notwithstanding my right I am considered a liar. My wound is incurable, though I am without disobedience.’ What man is like Job, who drinks scorn like water,", { gap: 0.8 }),
    L("1.4", "elihu", "JOB 34:8-9", "who goes in company with the workers of iniquity, and walks with wicked men? For he has said, ‘It profits a man nothing that he should delight himself with God.", { gap: 0.8 }),
    L("1.5", "elihu", "JOB 34:10-11", "[strong] Therefore listen to me, you men of understanding: far be it from God, that he should do wickedness, from the Almighty, that he should commit iniquity. For the work of a man he will give to him, and cause every man to find according to his ways.", { gap: 0.8 }),
    L("1.6", "elihu", "JOB 34:12-13", "[firm] Yes surely, God will not do wickedly, neither will the Almighty pervert justice. Who put him in charge of the earth? Or who has appointed him over the whole world?", { gap: 0.8 }),
    L("1.7", "elihu", "JOB 34:14-15", "[grave] If he set his heart on himself, if he gathered to himself his spirit and his breath, all flesh would perish together, and man would turn again to dust.", { gap: 2.5 }),
  ]),
  sc("s2", "Without knowledge", "JOB 34:16-37", "His eyes are on the ways of man.", "camp-morning", [env("b2-env", "job-ashes", -22), mus("b2-mus", "mus-job-debate", -18)], [
    L("2.1", "elihu", "JOB 34:16-18", "[earnest] If now you have understanding, hear this. Listen to the voice of my words. Should even one who hates justice govern? Will you condemn him who is righteous and mighty, who says to a king, ‘Vile!’ or to nobles, ‘Wicked!’?", { gap: 0.8 }),
    L("2.2", "elihu", "JOB 34:19-20", "[reverent] He doesn’t respect the persons of princes, nor respect the rich more than the poor, for they all are the work of his hands. In a moment they die, even at midnight. The people are shaken and pass away. The mighty are taken away without a hand.", { gap: 0.8 }),
    L("2.3", "elihu", "JOB 34:21-23", "[solemn] For his eyes are on the ways of a man. He sees all his goings. There is no darkness, nor thick gloom, where the workers of iniquity may hide themselves. For he doesn’t need to consider a man further, that he should go before God in judgment.", { gap: 0.8 }),
    L("2.4", "elihu", "JOB 34:24-26", "He breaks mighty men in pieces in ways past finding out, and sets others in their place. Therefore he takes knowledge of their works. He overturns them in the night, so that they are destroyed. He strikes them as wicked men in the open sight of others;", { gap: 0.8 }),
    L("2.5", "elihu", "JOB 34:27-28", "because they turned away from following him, and wouldn’t pay attention to any of his ways, so that they caused the cry of the poor to come to him. He heard the cry of the afflicted.", { gap: 0.8 }),
    L("2.6", "elihu", "JOB 34:29-30", "[grave] When he gives quietness, who then can condemn? When he hides his face, who then can see him? He is over a nation or a man alike, that the godless man may not reign, that there be no one to ensnare the people.", { gap: 0.8 }),
    L("2.7", "elihu", "JOB 34:31-33", "[searching] For has any said to God, ‘I am guilty, but I will not offend any more. Teach me that which I don’t see. If I have done iniquity, I will do it no more’? Shall his recompense be as you desire, that you refuse it? For you must choose, and not I. Therefore speak what you know.", { gap: 0.8 }),
    L("2.8", "elihu", "JOB 34:34", "Men of understanding will tell me, yes, every wise man who hears me:", { gap: 0.8 }),
    L("2.9", "elihu", "JOB 34:35-36", "[sharp] Job speaks without knowledge. His words are without wisdom.’ I wish that Job were tried to the end, because of his answering like wicked men.", { gap: 0.8 }),
    L("2.10", "elihu", "JOB 34:37", "[stern] For he adds rebellion to his sin. He claps his hands among us, and multiplies his words against God.", { gap: 3.0 }),
  ]),
]);

export const JOB_35 = ep(35, 16, "thirty-five", "Look to the Heavens", "poetry",
  "Elihu asks what Job’s righteousness gives to God, and why the afflicted cry out but do not ask, “Where is God my Maker?”",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "elihu"], [
  sc("s1", "What profit?", "JOB 35:1-8", "Look at the clouds, higher than you.", "camp-morning", [env("b1-env", "job-ashes", -22), mus("b1-mus", "mus-job-debate", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("Look to the Heavens", "thirty-five"),
    opening(),
    N("1.1", "JOB 35:1", "[measured] Moreover Elihu answered,", { gap: 0.9 }),
    L("1.2", "elihu", "JOB 35:2-4", "[pointed] Do you think this to be your right, or do you say, ‘My righteousness is more than God’s,’ that you ask, ‘What advantage will it be to you? What profit will I have, more than if I had sinned?’ I will answer you, and your companions with you.", { gap: 0.8 }),
    L("1.3", "elihu", "JOB 35:5", "[grand] Look to the skies, and see. See the skies, which are higher than you.", { gap: 0.8 }),
    L("1.4", "elihu", "JOB 35:6-8", "[probing] If you have sinned, what effect do you have against him? If your transgressions are multiplied, what do you do to him? If you are righteous, what do you give him? Or what does he receive from your hand? Your wickedness may hurt a man as you are, and your righteousness may profit a son of man.", { gap: 2.5 }),
  ]),
  sc("s2", "They cry out", "JOB 35:9-16", "Songs in the night.", "camp-morning", [env("b2-env", "job-night", -22), mus("b2-mus", "mus-job-debate", -18)], [
    L("2.1", "elihu", "JOB 35:9", "[grave] By reason of the multitude of oppressions they cry out. They cry for help by reason of the arm of the mighty.", { gap: 0.8 }),
    L("2.2", "elihu", "JOB 35:10-12", "[gentle] But no one says, ‘Where is God my Maker, who gives songs in the night, who teaches us more than the animals of the earth, and makes us wiser than the birds of the sky?’ There they cry, but no one answers, because of the pride of evil men.", { gap: 0.8 }),
    L("2.3", "elihu", "JOB 35:13-15", "[firm] Surely God will not hear an empty cry, neither will the Almighty regard it. How much less when you say you don’t see him. The cause is before him, and you wait for him! But now, because he has not visited in his anger, neither does he greatly regard arrogance,", { gap: 0.8 }),
    L("2.4", "elihu", "JOB 35:16", "[stern] therefore Job opens his mouth with empty talk, and he multiplies words without knowledge.", { gap: 3.0 }),
  ]),
]);

export const JOB_36 = ep(36, 33, "thirty-six", "God Is Great", "poetry",
  "Elihu speaks on God’s behalf: he disciplines to save; he is great beyond our knowing, drawing up the drops of water and filling his hands with lightning.",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "elihu"], [
  sc("s1", "Bear with me", "JOB 36:1-15", "God does not despise anyone.", "camp-morning", [env("b1-env", "job-ashes", -22), mus("b1-mus", "mus-job-debate", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("God Is Great", "thirty-six"),
    opening(),
    N("1.1", "JOB 36:1", "[a beat] Elihu also continued, and said,", { gap: 0.9 }),
    L("1.2", "elihu", "JOB 36:2-4", "[earnest] Bear with me a little, and I will show you; for I still have something to say on God’s behalf. I will get my knowledge from afar, and will ascribe righteousness to my Maker. For truly my words are not false. One who is perfect in knowledge is with you.", { gap: 0.8 }),
    L("1.3", "elihu", "JOB 36:5-6", "[strong] Behold, God is mighty, and doesn’t despise anyone. He is mighty in strength of understanding. He doesn’t preserve the life of the wicked, but gives justice to the afflicted.", { gap: 0.8 }),
    L("1.4", "elihu", "JOB 36:7", "[warm] He doesn’t withdraw his eyes from the righteous, but with kings on the throne, he sets them forever, and they are exalted.", { gap: 0.8 }),
    L("1.5", "elihu", "JOB 36:8-10", "[grave] If they are bound in fetters, and are taken in the cords of afflictions, then he shows them their work, and their transgressions, that they have behaved themselves proudly. He also opens their ears to instruction, and commands that they return from iniquity.", { gap: 0.8 }),
    L("1.6", "elihu", "JOB 36:11-13", "[bright] If they listen and serve him, they will spend their days in prosperity, and their years in pleasures. But if they don’t listen, they will perish by the sword; they will die without knowledge. “But those who are godless in heart lay up anger. They don’t cry for help when he binds them.", { gap: 0.8 }),
    L("1.7", "elihu", "JOB 36:14", "They die in youth. Their life perishes among the unclean.", { gap: 0.8 }),
    L("1.8", "elihu", "JOB 36:15", "[gentle] He delivers the afflicted by their affliction, and opens their ear in oppression.", { gap: 2.5 }),
  ]),
  sc("s2", "God is great", "JOB 36:16-33", "The storm gathers.", "camp-morning", [env("b2-env", "job-storm", -22), mus("b2-mus", "mus-job-court", -18)], [
    L("2.1", "elihu", "JOB 36:16-18", "[urgent] Yes, he would have allured you out of distress, into a wide place, where there is no restriction. That which is set on your table would be full of fatness. “But you are full of the judgment of the wicked. Judgment and justice take hold of you. Don’t let riches entice you to wrath, neither let the great size of a bribe turn you aside.", { gap: 0.8 }),
    L("2.2", "elihu", "JOB 36:19-21", "Would your wealth sustain you in distress, or all the might of your strength? Don’t desire the night, when people are cut off in their place. Take heed, don’t regard iniquity; for you have chosen this rather than affliction.", { gap: 0.8 }),
    L("2.3", "elihu", "JOB 36:22-24", "[rising, awe] Behold, God is exalted in his power. Who is a teacher like him? Who has prescribed his way for him? Or who can say, ‘You have committed unrighteousness’? “Remember that you magnify his work, about which men have sung.", { gap: 0.8 }),
    L("2.4", "elihu", "JOB 36:25", "All men have looked on it. Man sees it afar off.", { gap: 0.8 }),
    L("2.5", "elihu", "JOB 36:26", "[reverent] Behold, God is great, and we don’t know him. The number of his years is unsearchable.", { gap: 0.8 }),
    L("2.6", "elihu", "JOB 36:27-28", "[wonder] For he draws up the drops of water, which distill in rain from his vapor, which the skies pour down and which drop on man abundantly.", { gap: 0.8 }),
    L("2.7", "elihu", "JOB 36:29-31", "[awe] Indeed, can anyone understand the spreading of the clouds and the thunderings of his pavilion? Behold, he spreads his light around him. He covers the bottom of the sea. For by these he judges the people. He gives food in abundance.", { gap: 0.8 }),
    S("2.8", "job-thunder", "He covers his hands with the lightning (36:32); the storm is staging.", { distance: "far", gain: -4, seconds: 7, gap: 0 }),
    L("2.9", "elihu", "JOB 36:32", "[grand] He covers his hands with the lightning, and commands it to strike the mark.", { gap: 0.8 }),
    L("2.10", "elihu", "JOB 36:33", "[rumbling] Its noise tells about him, and the livestock also, concerning the storm that comes up.", { gap: 3.0 }),
  ]),
]);

export const JOB_37 = ep(37, 24, "thirty-seven", "His Voice Thunders", "poetry",
  "Elihu trembles at God’s thunder, his snow and rain: “Stand still, and consider the wondrous works of God.”",
  "The ash heap outside Job’s town in the land of Uz, where Job and his friends sit.", ["narrator", "elihu"], [
  sc("s1", "His voice thunders", "JOB 37:1-13", "Thunder, snow and rain.", "camp-morning", [env("b1-env", "job-storm", -22), mus("b1-mus", "mus-job-court", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("His Voice Thunders", "thirty-seven"),
    opening(),
    S("1.1", "job-thunder", "God thunders with his voice (37:2-5); the thunder is staging.", { distance: "far", gain: -3, seconds: 7, gap: 0 }),
    L("1.2", "elihu", "JOB 37:1", "[trembling] Yes, at this my heart trembles, and is moved out of its place.", { gap: 0.8 }),
    L("1.3", "elihu", "JOB 37:2-3", "[urgent, awe] Hear, oh, hear the noise of his voice, the sound that goes out of his mouth. He sends it out under the whole sky, and his lightning to the ends of the earth.", { gap: 0.8 }),
    L("1.4", "elihu", "JOB 37:4", "[booming] After it a voice roars. He thunders with the voice of his majesty. He doesn’t hold back anything when his voice is heard.", { gap: 0.8 }),
    L("1.5", "elihu", "JOB 37:5", "[awe] God thunders marvelously with his voice. He does great things, which we can’t comprehend.", { gap: 0.8 }),
    L("1.6", "elihu", "JOB 37:6-8", "[vivid] For he says to the snow, ‘Fall on the earth,’ likewise to the shower of rain, and to the showers of his mighty rain. He seals up the hand of every man, that all men whom he has made may know it. Then the animals take cover, and remain in their dens.", { gap: 0.8 }),
    L("1.7", "elihu", "JOB 37:9-11", "[wonder] Out of its room comes the storm, and cold out of the north. By the breath of God, ice is given, and the width of the waters is frozen. Yes, he loads the thick cloud with moisture. He spreads abroad the cloud of his lightning.", { gap: 0.8 }),
    L("1.8", "elihu", "JOB 37:12-13", "It is turned around by his guidance, that they may do whatever he commands them on the surface of the habitable world, whether it is for correction, or for his land, or for loving kindness, that he causes it to come.", { gap: 2.5 }),
  ]),
  sc("s2", "Consider the wonders", "JOB 37:14-24", "Awesome majesty.", "camp-morning", [env("b2-env", "job-storm", -22), mus("b2-mus", "mus-job-whirlwind", -18)], [
    L("2.1", "elihu", "JOB 37:14", "[hushed] Listen to this, Job. Stand still, and consider the wondrous works of God.", { gap: 0.8 }),
    L("2.2", "elihu", "JOB 37:15-17", "[searching] Do you know how God controls them, and causes the lightning of his cloud to shine? Do you know the workings of the clouds, the wondrous works of him who is perfect in knowledge? You whose clothing is warm when the earth is still by reason of the south wind?", { gap: 0.8 }),
    L("2.3", "elihu", "JOB 37:18-20", "[probing] Can you, with him, spread out the sky, which is strong as a cast metal mirror? Teach us what we will tell him, for we can’t make our case by reason of darkness. Will it be told him that I would speak? Or should a man wish that he were swallowed up?", { gap: 0.8 }),
    L("2.4", "elihu", "JOB 37:21", "[quieter] Now men don’t see the light which is bright in the skies, but the wind passes, and clears them.", { gap: 0.8 }),
    L("2.5", "elihu", "JOB 37:22", "[luminous] Out of the north comes golden splendor. With God is awesome majesty.", { gap: 0.8 }),
    L("2.6", "elihu", "JOB 37:23", "[reverent] We can’t reach the Almighty. He is exalted in power. In justice and great righteousness, he will not oppress.", { gap: 0.8 }),
    L("2.7", "elihu", "JOB 37:24", "[slow, final] Therefore men revere him. He doesn’t regard any who are wise of heart.", { gap: 3.0 }),
  ]),
]);

export const JOB_38 = ep(38, 41, "thirty-eight", "Out of the Whirlwind", "poetry",
  "The LORD answers Job out of the whirlwind: “Where were you when I laid the foundations of the earth?” — the sea, the dawn, the snow, the stars, the lions and the ravens.",
  "The ash heap in the land of Uz, where the LORD answers Job out of the whirlwind.", ["narrator", "lord"], [
  sc("s1", "Out of the whirlwind", "JOB 38:1-15", "The LORD speaks.", "mountain", [env("b1-env", "job-whirlwind", -22), mus("b1-mus", "mus-job-whirlwind", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("Out of the Whirlwind", "thirty-eight"),
    opening(),
    N("1.1", "JOB 38:1", "[a hush] [grave] Then the LORD answered Job out of the whirlwind,", { gap: 0.9 }),
    S("1.2", "job-presence", "The LORD answers out of the whirlwind (38:1).", { at: "1.1.end", offset: -0.5, distance: "far", gain: -4 }),
    G("1.3", "JOB 38:2", "[thundering] Who is this who darkens counsel by words without knowledge?", { gap: 0.8 }),
    G("1.4", "JOB 38:3", "[commanding] Brace yourself like a man, for I will question you, then you answer me!", { gap: 0.8 }),
    G("1.5", "JOB 38:4-6", "[majestic] Where were you when I laid the foundations of the earth? Declare, if you have understanding. Who determined its measures, if you know? Or who stretched the line on it? What were its foundations fastened on? Or who laid its cornerstone,", { gap: 0.8 }),
    G("1.6", "JOB 38:7", "[wonder] when the morning stars sang together, and all the sons of God shouted for joy?", { gap: 0.8 }),
    G("1.7", "JOB 38:8-10", "[grand] Or who shut up the sea with doors, when it broke out of the womb, when I made clouds its garment, and wrapped it in thick darkness, marked out for it my bound, set bars and doors,", { gap: 0.8 }),
    G("1.8", "JOB 38:11", "[firm] and said, ‘You may come here, but no further. Your proud waves shall be stopped here’?", { gap: 0.8 }),
    G("1.9", "JOB 38:12-14", "[probing] Have you commanded the morning in your days, and caused the dawn to know its place, that it might take hold of the ends of the earth, and shake the wicked out of it? It is changed as clay under the seal, and presented as a garment.", { gap: 0.8 }),
    G("1.10", "JOB 38:15", "From the wicked, their light is withheld. The high arm is broken.", { gap: 2.5 }),
  ]),
  sc("s2", "The springs of the sea", "JOB 38:16-30", "The depths, death and light.", "mountain", [env("b2-env", "job-sea", -22), mus("b2-mus", "mus-job-whirlwind", -18)], [
    G("2.1", "JOB 38:16", "[deep, slow] Have you entered into the springs of the sea? Or have you walked in the recesses of the deep?", { gap: 0.8 }),
    G("2.2", "JOB 38:17-18", "[grave] Have the gates of death been revealed to you? Or have you seen the gates of the shadow of death? Have you comprehended the earth in its width? Declare, if you know it all.", { gap: 0.8 }),
    G("2.3", "JOB 38:19-21", "[majestic] What is the way to the dwelling of light? As for darkness, where is its place, that you should take it to its bound, that you should discern the paths to its house? Surely you know, for you were born then, and the number of your days is great!", { gap: 0.8 }),
    G("2.4", "JOB 38:22-24", "[wonder] Have you entered the storehouses of the snow, or have you seen the storehouses of the hail, which I have reserved against the time of trouble, against the day of battle and war? By what way is the lightning distributed, or the east wind scattered on the earth?", { gap: 0.8 }),
    G("2.5", "JOB 38:25-27", "[grand] Who has cut a channel for the flood water, or the path for the thunderstorm, to cause it to rain on a land where there is no man, on the wilderness, in which there is no man, to satisfy the waste and desolate ground, to cause the tender grass to grow?", { gap: 0.8 }),
    G("2.6", "JOB 38:28-30", "Does the rain have a father? Or who fathers the drops of dew? Whose womb did the ice come out of? Who has given birth to the gray frost of the sky? The waters become hard like stone, when the surface of the deep is frozen.", { gap: 2.5 }),
  ]),
  sc("s3", "The stars and the storm", "JOB 38:31-41", "Orion, the clouds and the young lions.", "mountain", [env("b3-env", "job-whirlwind", -22), mus("b3-mus", "mus-job-whirlwind", -18)], [
    G("3.1", "JOB 38:31-32", "[majestic] Can you bind the cluster of the Pleiades, or loosen the cords of Orion? Can you lead the constellations out in their season? Or can you guide the Bear with her cubs?", { gap: 0.8 }),
    G("3.2", "JOB 38:33-34", "[probing] Do you know the laws of the heavens? Can you establish its dominion over the earth? “Can you lift up your voice to the clouds, that abundance of waters may cover you?", { gap: 0.8 }),
    G("3.3", "JOB 38:35-37", "[grand] Can you send out lightnings, that they may go? Do they report to you, ‘Here we are’? Who has put wisdom in the inward parts? Or who has given understanding to the mind? Who can count the clouds by wisdom? Or who can pour out the containers of the sky,", { gap: 0.8 }),
    G("3.4", "JOB 38:38", "when the dust runs into a mass, and the clods of earth stick together?", { gap: 0.8 }),
    G("3.5", "JOB 38:39-40", "[gentler] Can you hunt the prey for the lioness, or satisfy the appetite of the young lions, when they crouch in their dens, and lie in wait in the thicket?", { gap: 0.8 }),
    G("3.6", "JOB 38:41", "[tender] Who provides for the raven his prey, when his young ones cry to God, and wander for lack of food?", { gap: 3.0 }),
  ]),
]);

export const JOB_39 = ep(39, 30, "thirty-nine", "The Wild Ox and the Horse", "poetry",
  "The LORD speaks of the mountain goats, the wild donkey and the wild ox, the ostrich, the war horse, the hawk and the eagle.",
  "The ash heap in the land of Uz, where the LORD answers Job out of the whirlwind.", ["narrator", "lord"], [
  sc("s1", "The mountain goats", "JOB 39:1-18", "Creatures no man tames.", "mountain", [env("b1-env", "job-whirlwind", -22), mus("b1-mus", "mus-job-whirlwind", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("The Wild Ox and the Horse", "thirty-nine"),
    opening(),
    G("1.1", "JOB 39:1-3", "[majestic, gentle] Do you know the time when the mountain goats give birth? Do you watch when the doe bears fawns? Can you count the months that they fulfill? Or do you know the time when they give birth? They bow themselves. They bear their young. They end their labor pains.", { gap: 0.8 }),
    G("1.2", "JOB 39:4", "Their young ones become strong. They grow up in the open field. They go out, and don’t return again.", { gap: 0.8 }),
    G("1.3", "JOB 39:5-7", "[wry] Who has set the wild donkey free? Or who has loosened the bonds of the swift donkey, whose home I have made the wilderness, and the salt land his dwelling place? He scorns the tumult of the city, neither does he hear the shouting of the driver.", { gap: 0.8 }),
    G("1.4", "JOB 39:8", "The range of the mountains is his pasture. He searches after every green thing.", { gap: 0.8 }),
    G("1.5", "JOB 39:9-11", "[probing] Will the wild ox be content to serve you? Or will he stay by your feeding trough? Can you hold the wild ox in the furrow with his harness? Or will he till the valleys after you? Will you trust him, because his strength is great? Or will you leave to him your labor?", { gap: 0.8 }),
    G("1.6", "JOB 39:12", "Will you confide in him, that he will bring home your seed, and gather the grain of your threshing floor?", { gap: 0.8 }),
    G("1.7", "JOB 39:13-15", "[light] The wings of the ostrich wave proudly, but are they the feathers and plumage of love? For she leaves her eggs on the earth, warms them in the dust, and forgets that the foot may crush them, or that the wild animal may trample them.", { gap: 0.8 }),
    G("1.8", "JOB 39:16-18", "She deals harshly with her young ones, as if they were not hers. Though her labor is in vain, she is without fear, because God has deprived her of wisdom, neither has he imparted to her understanding. When she lifts up herself on high, she scorns the horse and his rider.", { gap: 2.5 }),
  ]),
  sc("s2", "The horse", "JOB 39:19-25", "He laughs at fear.", "mountain", [env("b2-env", "job-whirlwind", -22), mus("b2-mus", "mus-job-whirlwind", -18)], [
    S("2.1", "job-horse", "The war horse paws the valley and charges at the sound of the trumpet (39:21-25).", { distance: "mid", gain: -6, seconds: 9, gap: 0 }),
    G("2.2", "JOB 39:19-20", "[rising, vivid] Have you given the horse might? Have you clothed his neck with a quivering mane? Have you made him to leap as a locust? The glory of his snorting is awesome.", { gap: 0.8 }),
    G("2.3", "JOB 39:21-23", "[thrilling] He paws in the valley, and rejoices in his strength. He goes out to meet the armed men. He mocks at fear, and is not dismayed, neither does he turn back from the sword. The quiver rattles against him, the flashing spear and the javelin.", { gap: 0.8 }),
    G("2.4", "JOB 39:24-25", "[fierce] He eats up the ground with fierceness and rage, neither does he stand still at the sound of the trumpet. As often as the trumpet sounds he snorts, ‘Aha!’ He smells the battle afar off, the thunder of the captains, and the shouting.", { gap: 2.5 }),
  ]),
  sc("s3", "The hawk and the eagle", "JOB 39:26-30", "At your command?", "mountain", [env("b3-env", "job-whirlwind", -22), mus("b3-mus", "mus-job-whirlwind", -18)], [
    S("3.1", "job-eagle", "The eagle mounts up and makes his nest on high (39:27).", { distance: "far", gain: -6, seconds: 6, gap: 0 }),
    G("3.2", "JOB 39:26", "[majestic] Is it by your wisdom that the hawk soars, and stretches her wings toward the south?", { gap: 0.8 }),
    G("3.3", "JOB 39:27-29", "[soaring] Is it at your command that the eagle mounts up, and makes his nest on high? On the cliff he dwells and makes his home, on the point of the cliff and the stronghold. From there he spies out the prey. His eyes see it afar off.", { gap: 0.8 }),
    G("3.4", "JOB 39:30", "[grave] His young ones also suck up blood. Where the slain are, there he is.", { gap: 3.0 }),
  ]),
]);

export const JOB_40 = ep(40, 24, "forty", "Behemoth", "poetry",
  "The LORD asks whether the one who argues will answer; Job lays his hand on his mouth. The LORD speaks again from the whirlwind: an arm like God’s, and Behemoth.",
  "The ash heap in the land of Uz, where the LORD answers Job out of the whirlwind.", ["narrator", "lord", "job"], [
  sc("s1", "I am of small account", "JOB 40:1-5", "Job answers.", "mountain", [env("b1-env", "job-whirlwind", -22), mus("b1-mus", "mus-job-whirlwind", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("Behemoth", "forty"),
    opening(),
    N("1.1", "JOB 40:1", "[a beat] [majestic] Moreover the LORD answered Job,", { gap: 0.9 }),
    G("1.2", "JOB 40:2", "[probing] Shall he who argues contend with the Almighty? He who argues with God, let him answer it.", { gap: 0.8 }),
    N("1.3", "JOB 40:3", "[quietly] Then Job answered the LORD,", { gap: 0.9 }),
    L("1.4", "job", "JOB 40:4", "[humbled] Behold, I am of small account. What will I answer you? I lay my hand on my mouth.", { gap: 0.8 }),
    L("1.5", "job", "JOB 40:5", "[very quietly] I have spoken once, and I will not answer; Yes, twice, but I will proceed no further.", { gap: 2.5 }),
  ]),
  sc("s2", "An arm like God’s", "JOB 40:6-14", "The LORD speaks again.", "mountain", [env("b2-env", "job-whirlwind", -22), mus("b2-mus", "mus-job-whirlwind", -18)], [
    N("2.1", "JOB 40:6", "[a hush] [thundering] Then the LORD answered Job out of the whirlwind:", { gap: 0.9 }),
    S("2.2", "job-presence", "The LORD answers again out of the whirlwind (40:6).", { at: "2.1.end", offset: -0.4, distance: "far", gain: -5 }),
    G("2.3", "JOB 40:7", "[commanding] Now brace yourself like a man. I will question you, and you will answer me.", { gap: 0.8 }),
    G("2.4", "JOB 40:8", "[grave] Will you even annul my judgment? Will you condemn me, that you may be justified?", { gap: 0.8 }),
    G("2.5", "JOB 40:9", "[grand] Or do you have an arm like God? Can you thunder with a voice like him?", { gap: 0.8 }),
    G("2.6", "JOB 40:10-12", "[majestic] Now deck yourself with excellency and dignity. Array yourself with honor and majesty. Pour out the fury of your anger. Look at everyone who is proud, and bring him low. Look at everyone who is proud, and humble him. Crush the wicked in their place.", { gap: 0.8 }),
    G("2.7", "JOB 40:13-14", "Hide them in the dust together. Bind their faces in the hidden place. Then I will also admit to you that your own right hand can save you.", { gap: 2.5 }),
  ]),
  sc("s3", "Behemoth", "JOB 40:15-24", "The chief of the ways of God.", "mountain", [env("b3-env", "job-whirlwind", -22), mus("b3-mus", "mus-job-whirlwind", -18)], [
    G("3.1", "JOB 40:15", "[wonder] See now behemoth, which I made as well as you. He eats grass as an ox.", { gap: 0.8 }),
    G("3.2", "JOB 40:16-18", "[vivid] Look now, his strength is in his thighs. His force is in the muscles of his belly. He moves his tail like a cedar. The sinews of his thighs are knit together. His bones are like tubes of bronze. His limbs are like bars of iron.", { gap: 0.8 }),
    G("3.3", "JOB 40:19-21", "[grand] He is the chief of the ways of God. He who made him gives him his sword. Surely the mountains produce food for him, where all the animals of the field play. He lies under the lotus trees, in the covert of the reed, and the marsh.", { gap: 0.8 }),
    G("3.4", "JOB 40:22-23", "The lotuses cover him with their shade. The willows of the brook surround him. Behold, if a river overflows, he doesn’t tremble. He is confident, though the Jordan swells even to his mouth.", { gap: 0.8 }),
    G("3.5", "JOB 40:24", "[probing] Shall any take him when he is on the watch, or pierce through his nose with a snare?", { gap: 3.0 }),
  ]),
]);

export const JOB_41 = ep(41, 34, "forty-one", "Leviathan", "poetry",
  "The LORD speaks of Leviathan, whom no one can draw out with a hook — whose breath kindles coals, who is king over all the sons of pride.",
  "The ash heap in the land of Uz, where the LORD answers Job out of the whirlwind.", ["narrator", "lord"], [
  sc("s1", "Can you draw out Leviathan?", "JOB 41:1-11", "No one dares stir him up.", "mountain", [env("b1-env", "job-sea", -22), mus("b1-mus", "mus-job-whirlwind", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("Leviathan", "forty-one"),
    opening(),
    S("1.1", "job-leviathan", "Leviathan in the deep (41:1, 31); the churning water is staging.", { distance: "far", gain: -5, seconds: 9, gap: 0 }),
    G("1.2", "JOB 41:1-3", "[majestic, probing] Can you draw out Leviathan with a fish hook, or press down his tongue with a cord? Can you put a rope into his nose, or pierce his jaw through with a hook? Will he make many petitions to you, or will he speak soft words to you?", { gap: 0.8 }),
    G("1.3", "JOB 41:4", "Will he make a covenant with you, that you should take him for a servant forever?", { gap: 0.8 }),
    G("1.4", "JOB 41:5-7", "[wry] Will you play with him as with a bird? Or will you bind him for your girls? Will traders barter for him? Will they part him among the merchants? Can you fill his skin with barbed irons, or his head with fish spears?", { gap: 0.8 }),
    G("1.5", "JOB 41:8-9", "[warning] Lay your hand on him. Remember the battle, and do so no more. Behold, the hope of him is in vain. Won’t one be cast down even at the sight of him?", { gap: 0.8 }),
    G("1.6", "JOB 41:10", "[grand] None is so fierce that he dare stir him up. Who then is he who can stand before me?", { gap: 0.8 }),
    G("1.7", "JOB 41:11", "[majestic] Who has first given to me, that I should repay him? Everything under the heavens is mine.", { gap: 2.5 }),
  ]),
  sc("s2", "His mighty strength", "JOB 41:12-34", "King over all the proud.", "mountain", [env("b2-env", "job-sea", -22), mus("b2-mus", "mus-job-whirlwind", -18)], [
    G("2.1", "JOB 41:12-14", "[vivid] I will not keep silence concerning his limbs, nor his mighty strength, nor his goodly frame. Who can strip off his outer garment? Who will come within his jaws? Who can open the doors of his face? Around his teeth is terror.", { gap: 0.8 }),
    G("2.2", "JOB 41:15-17", "Strong scales are his pride, shut up together with a close seal. One is so near to another, that no air can come between them. They are joined to one another. They stick together, so that they can’t be pulled apart.", { gap: 0.8 }),
    G("2.3", "JOB 41:18", "[wonder] His sneezing flashes out light. His eyes are like the eyelids of the morning.", { gap: 0.8 }),
    G("2.4", "JOB 41:19-21", "[fiery] Out of his mouth go burning torches. Sparks of fire leap out. Out of his nostrils a smoke goes, as of a boiling pot over a fire of reeds. His breath kindles coals. A flame goes out of his mouth.", { gap: 0.8 }),
    G("2.5", "JOB 41:22-24", "[grave] There is strength in his neck. Terror dances before him. The flakes of his flesh are joined together. They are firm on him. They can’t be moved. His heart is as firm as a stone, yes, firm as the lower millstone.", { gap: 0.8 }),
    G("2.6", "JOB 41:25", "When he raises himself up, the mighty are afraid. They retreat before his thrashing.", { gap: 0.8 }),
    G("2.7", "JOB 41:26-28", "[grand] If one attacks him with the sword, it can’t prevail; nor the spear, the dart, nor the pointed shaft. He counts iron as straw, and bronze as rotten wood. The arrow can’t make him flee. Sling stones are like chaff to him.", { gap: 0.8 }),
    G("2.8", "JOB 41:29-30", "Clubs are counted as stubble. He laughs at the rushing of the javelin. His undersides are like sharp potsherds, leaving a trail in the mud like a threshing sledge.", { gap: 0.8 }),
    G("2.9", "JOB 41:31-32", "[vivid] He makes the deep to boil like a pot. He makes the sea like a pot of ointment. He makes a path shine after him. One would think the deep had white hair.", { gap: 0.8 }),
    G("2.10", "JOB 41:33", "[slow] On earth there is not his equal, that is made without fear.", { gap: 0.8 }),
    G("2.11", "JOB 41:34", "[majestic, final] He sees everything that is high. He is king over all the sons of pride.", { gap: 3.0 }),
  ]),
]);

export const JOB_42 = ep(42, 17, "forty-two", "Now My Eye Sees You", "historical-narrative",
  "Job answers the LORD: “I had heard of you by the hearing of the ear, but now my eye sees you.” The LORD rebukes the three friends, Job prays for them, and the LORD restores Job twice over.",
  "The ash heap in the land of Uz, and then Job’s house, full again.", ["narrator", "lord", "job"], [
  sc("s1", "Now my eye sees you", "JOB 42:1-6", "Job’s answer.", "mountain", [env("b1-env", "job-ashes", -22), mus("b1-mus", "mus-job-worship", -18, { from: "1.0", lead: 1.0, fadeIn: 4 })], [
    disclaimer("Now My Eye Sees You", "forty-two"),
    opening(),
    N("1.1", "JOB 42:1", "[humbled, quiet] Then Job answered the LORD:", { gap: 0.4 }),
    L("1.2", "job", "JOB 42:2-3", "[reverent, humble] I know that you can do all things, and that no purpose of yours can be restrained. You asked, ‘Who is this who hides counsel without knowledge?’ therefore I have uttered that which I didn’t understand, things too wonderful for me, which I didn’t know.", { distance: "close" }),
    L("1.3", "job", "JOB 42:4-6", "[awed, tender] You said, ‘Listen, now, and I will speak; I will question you, and you will answer me.’ I had heard of you by the hearing of the ear, but now my eye sees you. Therefore I abhor myself, and repent in dust and ashes.", { distance: "close", gap: 1.6 }),
  ]),
  sc("s2", "My servant Job", "JOB 42:7-9", "The LORD speaks to Eliphaz.", "palace-hall", [env("b2-env", "job-court", -22), mus("b2-mus", "mus-job-court", -18)], [
    N("2.1", "JOB 42:7", "[grave] It was so, that after the LORD had spoken these words to Job, the LORD said to Eliphaz the Temanite,", { gap: 0.3 }),
    S("2.2", "job-presence", "The LORD speaks to Eliphaz (42:7).", { at: "2.1.end", offset: -0.4, distance: "far", gain: -6 }),
    G("2.3", "JOB 42:7", "[firm, majestic] My wrath is kindled against you, and against your two friends; for you have not spoken of me the thing that is right, as my servant Job has."),
    G("2.4", "JOB 42:8", "[gracious, majestic] Now therefore, take to yourselves seven bulls and seven rams, and go to my servant Job, and offer up for yourselves a burnt offering; and my servant Job shall pray for you, for I will accept him, that I not deal with you according to your folly. For you have not spoken of me the thing that is right, as my servant Job has.", { gap: 0.8 }),
    N("2.5", "JOB 42:9", "[softer] So Eliphaz the Temanite and Bildad the Shuhite and Zophar the Naamathite went and did what the LORD commanded them, and the LORD accepted Job.", { gap: 1.2 }),
  ]),
  sc("s3", "The LORD restored", "JOB 42:10-17", "Twice as much, and full of days.", "camp-morning", [env("b3-env", "job-estate", -22), mus("b3-mus", "mus-job-restoration", -18)], [
    N("3.1", "JOB 42:10", "[warm, rising] The LORD restored Job’s prosperity when he prayed for his friends. The LORD gave Job twice as much as he had before."),
    S("3.2", "job-celebration", "His brothers, sisters and friends came and ate bread with him in his house (42:11).", { distance: "mid", gain: -8, seconds: 10, gap: 0 }),
    N("3.3", "JOB 42:11", "[warm] Then all his brothers, all his sisters, and all those who had been of his acquaintance before, came to him and ate bread with him in his house. They comforted him, and consoled him concerning all the evil that the LORD had brought on him. Everyone also gave him a piece of money, and everyone a ring of gold."),
    N("3.4", "JOB 42:12-13", "[joyful] So the LORD blessed the latter end of Job more than his beginning. He had fourteen thousand sheep, six thousand camels, one thousand yoke of oxen, and a thousand female donkeys. He had also seven sons and three daughters."),
    N("3.5", "JOB 42:14-15", "[tender, smiling] He called the name of the first, Jemimah; and the name of the second, Keziah; and the name of the third, Keren Happuch. In all the land were no women found so beautiful as the daughters of Job. Their father gave them an inheritance among their brothers."),
    N("3.6", "JOB 42:16-17", "[slow, concluding] After this Job lived one hundred forty years, and saw his sons, and his sons’ sons, to four generations. So Job died, being old and full of days.", { gap: 4.0 }),
  ]),
]);

export const JOB_MORE_EPISODES: Episode[] = [JOB_2, JOB_3, JOB_4, JOB_5, JOB_6, JOB_7, JOB_8, JOB_9, JOB_10, JOB_11, JOB_12, JOB_13, JOB_14, JOB_15, JOB_16, JOB_17, JOB_18, JOB_19, JOB_20, JOB_21, JOB_22, JOB_23, JOB_24, JOB_25, JOB_26, JOB_27, JOB_28, JOB_29, JOB_30, JOB_31, JOB_32, JOB_33, JOB_34, JOB_35, JOB_36, JOB_37, JOB_38, JOB_39, JOB_40, JOB_41, JOB_42];
