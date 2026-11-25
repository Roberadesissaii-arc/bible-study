// Paints the pictures the app was missing, in the same style as its existing portraits and scenes:
//   • a portrait for every family-tree person without a page (ids starting "x-")  → public/people/<id>.webp (+ thumb)
//   • a picture for every timeline event that has no person to show               → public/timeline/<id>.webp (+ thumb)
// Uses xAI's image model (grok-imagine-image-2.0); needs XAI_API_KEY in .env.local (never printed).
//   node scripts/paint-missing.mjs            paint everything still missing (skips what already exists)
//   node scripts/paint-missing.mjs --dry-run  list what would be painted
//   node scripts/paint-missing.mjs --only x-seth,creation
// Needs ffmpeg for the .webp files. Originals are kept in assets/generated/.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const envFile = join(root, ".env.local");
const key = process.env.XAI_API_KEY || (existsSync(envFile) ? (readFileSync(envFile, "utf8").match(/^XAI_API_KEY=(.+)$/m)?.[1] ?? "").trim() : "");
const args = process.argv.slice(2), dry = args.includes("--dry-run");
const only = (args[args.indexOf("--only") + 1] ?? "").split(",").filter((x) => args.includes("--only") && x);

// The house style, read off the existing portraits (Ruth, Abraham, Miriam, David, Boaz): graphic-novel ink and colour.
const STYLE = "Style: a detailed graphic-novel illustration for a modern illustrated Bible — clean confident ink outlines, smooth cel shading with soft painted gradients, a warm natural palette, expressive realistic faces with Middle Eastern features and warm skin tones, historically grounded clothing, hair and objects of the biblical period. Wide 16:9 composition. Absolutely no text, letters, numbers, captions, borders or watermarks.";
const PORTRAIT = "The person is shown from the waist up, a little left or right of centre, filling about half the height of the frame, with a clear, characterful expression, and a detailed background of their own setting with a few small figures in the distance. Golden-hour or clear daylight.";
const P = (id, who) => ({ id, kind: "people", prompt: `${who} ${PORTRAIT} ${STYLE}` });
const T = (id, what) => ({ id, kind: "timeline", prompt: `${what} ${STYLE}` });

export const BRIEFS = [
  // ── family-tree people ──
  P("x-seth", "Seth, the third son of Adam and Eve: a young man in simple hide-and-linen clothing, calm and hopeful, standing in an early, untamed green valley at the edge of cultivated fields."),
  P("x-lamech", "Lamech, the father of Noah: a very old man with a long white beard, weathered and gentle, leaning on a staff, looking at a small child (Noah) beside him, in a rocky pre-flood landscape."),
  P("x-shem", "Shem, eldest son of Noah: a strong bearded man in a wool cloak, looking up at a rainbow over wet hills, the great wooden ark resting on the mountain behind him."),
  P("x-noahs-wife", "Noah's wife (not named in Scripture): a dignified older woman with a headscarf, weathered hands holding a clay lamp, standing at the open door of the great wooden ark with animals walking out behind her."),
  P("x-ham", "Ham, son of Noah: a sturdy bearded man with a staff, newly come down from the mountains of Ararat, the beached ark and young vineyards behind him."),
  P("x-japheth", "Japheth, son of Noah: a younger bearded man looking out toward far coastlands and islands from a high hill, wind in his cloak, the ark small in the distance."),
  P("x-terah", "Terah, father of Abraham: an old man of Ur in fine Mesopotamian robes and a turban, a ziggurat and the river city of Ur behind him, a caravan of camels being loaded for the journey to Haran."),
  P("x-keturah-sons", "The six sons of Abraham and Keturah (Zimran, Jokshan, Medan, Midian, Ishbak and Shuah) as young herdsmen together, standing by their tents and camels in the eastern desert at sunset."),
  P("x-ishmael-sons", "The sons of Ishmael, twelve princes of desert tribes: a group of proud young Bedouin chiefs on horses and camels, banners of cloth, a vast red desert behind them; the nearest one in focus."),
  P("x-bethuel", "Bethuel, father of Rebekah: an older Aramean man of Haran with a grey beard and striped robes, standing in the doorway of his house beside a well where camels drink."),
  P("x-laban", "Laban, father of Leah and Rachel: a shrewd middle-aged Aramean herdsman with a thick beard and rich striped robes, arms folded, flocks of sheep and goats behind him in the hills of Haran."),
  P("x-er-onan-shelah", "Er, Onan and Shelah, the three sons of Judah: three young men of Canaan standing together in front of a stone house in the hill country, the youngest a boy."),
  P("x-shuas-daughter", "Shua's daughter, Judah's Canaanite wife (not named): a young Canaanite woman with braided hair and bronze jewellery, carrying a water jar, in the hill town of Adullam."),
  P("x-perez", "Perez, son of Judah and Tamar and ancestor of David: a confident young man of the tribe of Judah with dark curly hair, standing in a wheat field near Bethlehem."),
  P("x-tamar-gen38", "Tamar, Judah's daughter-in-law (Genesis 38): a determined young woman in a deep-coloured veil, holding a signet seal, a staff and a cord, at a crossroads at the town gate of Enaim."),
  P("x-zerah", "Zerah, twin brother of Perez: a young man with a scarlet thread tied around his wrist, standing in the hill country of Judah, looking thoughtful."),
  P("x-amram", "Amram, father of Moses, of the tribe of Levi: a Hebrew slave in Egypt, a worn but steady middle-aged man in rough linen, mud-brick buildings and overseers in the background."),
  P("x-jochebed", "Jochebed, mother of Moses: a Hebrew woman kneeling at the reeds of the Nile, gently setting a woven basket on the water, love and fear on her face."),
  P("x-aaron-sons", "The four sons of Aaron (Nadab, Abihu, Eleazar and Ithamar) as young priests in white linen tunics and sashes, standing together before the tabernacle tent in the wilderness."),
  P("x-elisheba", "Elisheba, wife of Aaron: a gracious Hebrew woman in a blue and white mantle, standing among the tents of Israel in the wilderness with the cloud over the tabernacle behind her."),
  P("x-gershom", "Gershom, elder son of Moses: a young shepherd of Midian with a staff, sheep around him, the rugged red mountains of Midian behind."),
  P("x-eliezer", "Eliezer, younger son of Moses: a boy in a simple tunic beside his mother's tent in the Sinai wilderness, the holy mountain in the distance."),
  P("x-kish", "Kish, a Benjamite of Gibeah and father of Saul: a well-to-do farmer with a grey beard, standing by his donkeys in the hills of Benjamin."),
  P("x-jonathan", "Jonathan, son of King Saul and friend of David: a brave young prince with a bow over his shoulder and a quiver of arrows, standing in a field outside Gibeah, loyal and warm."),
  P("x-ahinoam-saul", "Ahinoam, wife of King Saul: a regal Israelite woman with a simple gold circlet, standing in a modest early royal house at Gibeah."),
  P("x-merab", "Merab, Saul's elder daughter: a young Israelite princess in fine woven clothes, standing at a window of the royal house at Gibeah."),
  P("x-salmon", "Salmon, father of Boaz: a strong man of Judah in the time of the conquest, standing outside Bethlehem with fields and new stone walls behind him."),
  P("x-obed", "Obed, son of Ruth and Boaz, as a small child laughing in the arms of his grandmother Naomi, harvest fields of Bethlehem behind them."),
  P("x-jesse", "Jesse of Bethlehem, father of David: an old shepherd-farmer with a white beard and a horn of oil in his hand, his sons and flocks on the hills behind him."),
  P("x-mahlon", "Mahlon, Naomi's son and Ruth's first husband: a gentle young Judean man, thin and pale, standing in the fields of Moab."),
  P("x-elimelech", "Elimelech, Naomi's husband: a middle-aged man of Bethlehem leading his family away during the famine, dry fields behind him and the road to Moab ahead."),
  P("x-chilion", "Chilion, Naomi's younger son: a young man of Judah, quiet and thoughtful, standing in the hill country of Moab."),
  P("x-elkanah", "Elkanah of Ramah, husband of Hannah: a kind middle-aged man in a pilgrim's cloak, offering a portion of the sacrifice at the house of the Lord at Shiloh."),
  P("x-samuel-sons", "Joel and Abijah, the sons of Samuel, judges at Beersheba: two richly dressed young men sitting at the city gate of Beersheba, one taking a bag of silver."),
  P("x-joash", "Joash the Abiezrite of Ophrah, father of Gideon: an older farmer standing by an oak tree and a winepress in the hills of Manasseh."),
  P("x-shaphat", "Shaphat of Abel Meholah, father of Elisha: a farmer standing by twelve yoke of oxen in a ploughed field."),
  P("x-reuel", "Reuel, also called Jethro, priest of Midian: a wise old priest with a white beard and a dark striped cloak, standing by his tent with his flocks and the mountains of Midian behind."),
  P("x-chileab", "Chileab, son of David and Abigail: a gentle young prince in Hebron, kind-faced, in fine royal clothing."),
  P("x-shephatiah", "Shephatiah, son of David and Abital: a young prince of Israel standing on a terrace of the royal city of Hebron."),
  P("x-ithream", "Ithream, son of David and Eglah: a young prince of Israel in the courtyard of the palace at Hebron."),
  P("x-rehoboam", "Rehoboam, king after Solomon: a proud young king in purple and gold with a crown, sitting on a throne at Shechem, frowning, his young advisers around him."),
  P("x-naamah", "Naamah the Ammonite, mother of Rehoboam: a noble Ammonite woman with gold jewellery and a dark veil, in a palace chamber in Jerusalem."),
  P("x-talmai", "Talmai, king of Geshur: an Aramean king with a braided beard and a tall crown, on the terrace of his small kingdom by the Golan hills."),
  P("x-eliam", "Eliam, father of Bathsheba and one of David's mighty men: a seasoned warrior with a sword and shield, grey in his beard, before the walls of Jerusalem."),
  P("x-zechariah", "Zechariah the priest, father of John the Baptist: an old priest in white linen holding a censer of incense in the temple, a look of astonishment, light falling from above."),
  P("x-elizabeth", "Elizabeth, relative of Mary and mother of John the Baptist: an older woman, radiant with joy, hands on her expectant belly, in the doorway of a stone house in the hill country of Judea."),
  P("x-jesus", "Jesus of Nazareth: a man in his early thirties with shoulder-length dark brown hair and a short beard, a warm, kind and steady expression, wearing a simple cream tunic and a brown mantle, the Sea of Galilee and fishing boats behind him."),
  P("x-joseph-nazareth", "Joseph of Nazareth, the carpenter: a strong, kind man with a dark beard, a wood plane in his hands, at his workbench in a Nazareth workshop with wood shavings and tools."),
  P("x-bethany", "The family home at Bethany: a modest stone house among olive trees on the slope of the Mount of Olives, its door open and an oil lamp lit."),
  P("x-mary-bethany", "Mary of Bethany: a young woman sitting at Jesus' feet listening with deep attention, an alabaster jar of perfume beside her, in a house in Bethany."),
  P("x-john-father", "Jonah (also called John), father of Simon Peter and Andrew: an old Galilean fisherman mending nets by his boat on the shore of Bethsaida."),
  P("x-alphaeus", "Alphaeus, father of Levi (Matthew): an older man of Capernaum standing in a busy market street near the lakeside customs house."),
  P("x-zebedee", "Zebedee, a Galilean fisherman and father of James and John: a burly older fisherman sitting in his boat with hired men, mending nets, looking up in surprise."),
  P("x-cush", "Cush, son of Ham: a tall, strong man of the ancient world with dark skin, standing by a great river in a southern land of palms and grasslands."),
  P("x-job-children", "The ten children of Job, seven sons and three daughters, feasting together in the eldest brother's house, laughing around a long table with bread and wine."),
  P("x-manoah", "Manoah of the tribe of Dan, father of Samson: a humble farmer kneeling with his face to the ground beside a stone altar as a flame rises up toward the sky."),
  P("x-manoahs-wife", "Manoah's wife, mother of Samson (not named in Scripture): a woman sitting alone in a field, looking up in awe at a bright figure of light, wheat around her."),
  P("x-nun", "Nun, father of Joshua, of the tribe of Ephraim: an old Hebrew man in the wilderness camp, his hand on the shoulder of his son."),
  P("x-beor", "Beor, father of Balaam: an old Mesopotamian diviner with dark robes and a grey beard, by the river Euphrates at Pethor."),
  P("x-amoz", "Amoz, father of the prophet Isaiah: a dignified older man of Jerusalem, with a scroll under his arm, standing in a Jerusalem street."),
  P("x-amittai", "Amittai, father of the prophet Jonah: an old man of Gath Hepher in Galilee, standing among olive trees."),
  P("x-abihail", "Abihail, father of Esther: a Jewish exile in Persia, a quiet man in a blue cloak in the city of Susa."),
  P("x-nabal", "Nabal, Abigail's first husband: a rich, surly man with a scowl, feasting with a cup of wine at his sheep-shearing in Carmel."),
  P("x-uriah", "Uriah the Hittite, Bathsheba's first husband: a loyal soldier in armour with a spear, sleeping at the palace door in Jerusalem rather than going home."),
  P("x-paltiel", "Paltiel, Michal's second husband: a young man weeping as he walks behind Michal on the road, before turning back."),
  P("x-lappidoth", "Lappidoth, husband of Deborah: a quiet, steady man of Ephraim standing near the palm tree where Deborah judged Israel."),
  P("x-mordecai", "Mordecai, Esther's cousin who raised her: a Jewish official in Persian robes, sitting at the king's gate of the citadel of Susa, wise and watchful."),
  // ── writers of books who have no page of their own (shown on the Reader's “Who wrote …” card) ──
  P("x-author-luke", "Luke the physician, writer of the Gospel of Luke and Acts: a thoughtful Greek-speaking man of about forty with a short beard, writing carefully on a scroll at a table by an oil lamp, a physician's satchel and other scrolls beside him, a Mediterranean harbour town through the window."),
  P("x-author-jeremiah", "Jeremiah, the weeping prophet: a lean, sorrowful man with tears in his eyes and a wooden yoke on his shoulders, standing before the walls of Jerusalem with dark clouds gathering."),
  P("x-author-ezekiel", "Ezekiel, priest and prophet in exile: an intense bearded man in priestly linen by the river Chebar in Babylon, looking up in awe at a brilliant storm of light and wheels in the sky."),
  P("x-author-ezra", "Ezra the scribe: a dignified scholar with a long beard standing on a wooden platform in Jerusalem, holding open a great scroll of the Law before the gathered people."),
  P("x-author-nehemiah", "Nehemiah, cupbearer to the Persian king and rebuilder of Jerusalem's walls: a determined man in Persian-style robes with a trowel in one hand and a sword at his side, workers rebuilding the stone wall behind him."),
  P("x-author-hosea", "Hosea the prophet: a tender, grieving man of the northern kingdom holding a small bag of silver, looking toward a woman walking away in the distance, the hills of Israel at dusk."),
  P("x-author-joel", "Joel the prophet: a solemn man blowing a ram's-horn trumpet on a hill above fields stripped bare by locusts, a dark swarm on the horizon."),
  P("x-author-amos", "Amos, the shepherd-prophet from Tekoa: a sunburnt shepherd with a staff and sycamore figs in a basket, standing among his sheep on the rough Judean hills, a plumb line hanging from his hand."),
  P("x-author-obadiah", "Obadiah the prophet: a stern older man standing on a rocky height facing the red cliffs of Edom in the distance."),
  P("x-author-micah", "Micah the prophet from Moresheth: a plain-spoken country man in simple clothes, standing at the edge of a village in the lowlands with Bethlehem's hills behind him."),
  P("x-author-nahum", "Nahum the prophet: an older man with a fierce, steady gaze, standing on a hill as a storm breaks over the far-off walls of Nineveh."),
  P("x-author-habakkuk", "Habakkuk the prophet: a man standing watch on a stone tower at dawn, a writing tablet in his hands, looking out over the land and waiting."),
  P("x-author-zephaniah", "Zephaniah the prophet, of the royal line: a young man in fine but plain robes in a Jerusalem street at dusk, with a lamp, looking grave."),
  P("x-author-haggai", "Haggai the prophet: an elderly man standing among the unfinished stones of the rebuilt temple in Jerusalem, encouraging the builders."),
  P("x-author-zechariah", "Zechariah the prophet after the exile: a young visionary priest at night among myrtle trees, looking up at horsemen of light in the sky over Jerusalem."),
  P("x-author-malachi", "Malachi the prophet: a serious man standing at the temple courts in Jerusalem holding a scroll, the morning sun rising behind the temple."),
  P("x-author-james", "James, the brother of Jesus and leader of the church in Jerusalem: a plain, weathered man with a beard and calloused hands, knees worn from prayer, writing a letter in a simple Jerusalem room."),
  P("x-author-jude", "Jude, brother of James: a humble, earnest man with a beard writing a short letter by lamplight, his face urgent and caring."),
  P("x-author-chronicler", "The Chronicler, a temple scribe after the exile: an older Levite scribe in linen surrounded by scrolls of genealogies and records, writing by the light of a window in the temple archives."),
  // ── timeline events without a person ──
  T("creation", "Creation, Genesis 1: the first light breaking over the dark waters of the deep, sky and sea being separated, clouds parting in great beams of light over an endless ocean, no people."),
  T("kingdom-divided", "The kingdom divided, 1 Kings 11–12: the prophet Ahijah tearing his new cloak into twelve pieces and handing ten of them to young Jeroboam on a road outside Jerusalem, the city behind them."),
  T("jerusalem-falls", "Jerusalem falls, 2 Kings 25: the Babylonian army burning Jerusalem and the temple at dusk, smoke rising, captives led away in a long line in the foreground."),
  T("sermon-on-the-mount", "The Sermon on the Mount, Matthew 5: Jesus sitting on a grassy hillside above the Sea of Galilee teaching a large crowd seated on the slope, morning light."),
  T("into-jerusalem", "Into Jerusalem, Mark 11: Jesus riding a young donkey down the Mount of Olives toward Jerusalem while a joyful crowd waves palm branches and spreads cloaks on the road."),
  T("crucified", "Crucified, Luke 23: three crosses on the hill of Golgotha outside Jerusalem under a darkened sky, seen from a distance, mourning women standing far off in the foreground. Reverent and restrained, no gore."),
  T("three-thousand", "Pentecost, Acts 2: Peter preaching to a great crowd of many nations in a Jerusalem street, people listening, some being baptised in a pool, a sense of wonder."),
  T("stephen", "Stephen, Acts 7: Stephen kneeling and looking up to an opened, shining heaven, his face like an angel's, an angry crowd behind him and a young man named Saul holding their cloaks. Restrained, no violence shown."),
  T("gaza-road", "The Gaza road, Acts 8: Philip running beside the chariot of the Ethiopian court official on the desert road; the official, in fine robes, reads aloud from a scroll."),
  T("enoch", "Enoch walked with God, Genesis 5 and Hebrews 11: an old man walking on a quiet path into a soft, bright light, then no longer seen, a peaceful landscape at dawn."),
  T("patriarchs", "The patriarchs as strangers and pilgrims, Hebrews 11:13: Abraham, Isaac and Jacob as nomads beside their tents, looking toward a shining city far away on the horizon."),
  T("red-sea", "The Red Sea, Exodus 14: the Israelites walking on dry ground between great walls of water, Moses with his staff raised, families and animals, a pillar of cloud and fire behind."),
  T("all-of-them", "A great cloud of witnesses, Hebrews 11:39–12:1: many people of faith from every age — Noah, Abraham, Moses, Rahab, Gideon, David and others — standing together on a hillside under a vast sky, looking toward the dawn."),
];

if (!key && !dry) { console.error("XAI_API_KEY is not set in .env.local"); process.exit(1); }
const out = (b) => join(root, "public", b.kind, `${b.id}.webp`);
const todo = BRIEFS.filter((b) => (only.length ? only.includes(b.id) : true) && !existsSync(out(b)));
console.log(`${todo.length} picture(s) to paint${dry ? " (dry run)" : ""}`);
if (dry) { todo.forEach((b) => console.log(`  ${b.kind}/${b.id}`)); process.exit(0); }

const raw = join(root, "assets", "generated");
mkdirSync(raw, { recursive: true });
async function paint(b) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch("https://api.x.ai/v1/images/generations", {
        method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: "grok-imagine-image-2.0", prompt: b.prompt, aspect_ratio: "16:9", resolution: "1k", quality: "medium", response_format: "b64_json", n: 1 }),
        signal: AbortSignal.timeout(240_000),
      });
      if (res.status === 429) { await new Promise((r) => setTimeout(r, 4000 * (attempt + 1))); continue; }
      if (!res.ok) { console.log(`  ${b.id}: HTTP ${res.status}`); return false; }
      const b64 = (await res.json())?.data?.[0]?.b64_json;
      if (!b64) { console.log(`  ${b.id}: no image`); return false; }
      const file = join(raw, `${b.kind}-${b.id}.jpg`);
      writeFileSync(file, Buffer.from(b64, "base64"));
      const dir = join(root, "public", b.kind);
      mkdirSync(join(dir, "thumb"), { recursive: true });
      const big = b.kind === "people" ? 1200 : 1600, small = b.kind === "people" ? 480 : 640;
      execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", file, "-vf", `scale=${big}:-2`, "-c:v", "libwebp", "-quality", "78", out(b)]);
      execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", file, "-vf", `scale=${small}:-2`, "-c:v", "libwebp", "-quality", "74", join(dir, "thumb", `${b.id}.webp`)]);
      console.log(`  ✓ ${b.kind}/${b.id}`);
      return true;
    } catch (e) { console.log(`  ${b.id}: ${e.name === "TimeoutError" ? "timed out" : "error"}`); return false; }
  }
  return false;
}
let ok = 0, i = 0;
const worker = async () => { while (i < todo.length) { const b = todo[i++]; if (await paint(b)) ok++; } };
await Promise.all([worker(), worker(), worker()]);
console.log(`painted ${ok} of ${todo.length}`);
