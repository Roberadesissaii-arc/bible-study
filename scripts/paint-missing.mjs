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
// a chapter's picture for the Bible Reader's card: the card darkens its left side for the title, so the scene's
// main subject sits right of centre
const FRAME = "Compose the main subject right of centre; keep the left third of the frame calmer and darker.";
// recurring people in Joshua, described the same way in every brief so they look the same in every chapter
// (Joshua and Rahab follow their People portraits)
const JOSHUA = "Joshua (a strong, weathered Israelite commander in his late fifties: dark curly hair and a short beard both streaked with grey, a dark brown head-wrap, a mustard-ochre tunic, a slate-blue-grey mantle over one shoulder, a woven leather belt)";
const JOSHUA_OLD = "the aged Joshua (the same man now very old: white curly hair and white beard, the same dark brown head-wrap, mustard-ochre tunic and slate-blue-grey mantle, leaning on a wooden staff)";
const RAHAB = "Rahab (a woman of about thirty with long wavy black hair, gold hoop earrings, a deep red striped shawl over her head and a red mantle over a cream linen tunic)";
const CALEB = "Caleb (an old but powerful man of eighty-five, broad-shouldered, long white hair and full white beard, an olive-green mantle over a brown tunic, a sword at his belt)";
const ELEAZAR = "Eleazar the high priest (an elderly priest with a grey beard in white linen with a blue robe, a jewelled breastpiece and a linen turban)";
const ARK = "the ark of the covenant (a gold-covered chest with two golden cherubim on its lid, carried on poles on the shoulders of priests in white linen)";
const C = (id, what) => ({ id, kind: "chapters", prompt: `${what} ${FRAME} ${STYLE}` });
const S = (id, what) => ({ id, kind: "scenes", prompt: `${what} ${STYLE}` });
// apostles repainted so that no two look alike: each brief sets his own face, age, build, colours, pose, place and time
const UNIQUE = "Waist-up portrait, a little right of centre, with a face clearly distinct from any other apostle. Do NOT use a red or striped cloak, do NOT show him gazing upward, and avoid a sunset lake background unless stated.";
const A = (id, who) => ({ id, kind: "people", prompt: `${who} ${UNIQUE} ${STYLE}` });
// Revelation's chapter pictures match the book's existing scene paintings (luminous, golden, epic), not the house style
const REV_STYLE = "Style: a richly detailed, luminous epic illustration for a modern illustrated Bible — glowing golden light, dramatic radiant clouds, vivid saturated colour, ornate detail, majestic and reverent; expressive faces with Middle Eastern features. Wide 16:9 composition. Absolutely no text, letters, numbers, titles, captions, borders or watermarks.";
const R = (id, what) => ({ id, kind: "chapters", prompt: `${what} ${FRAME} ${REV_STYLE}` });

export const BRIEFS = [
  // ── the twelve: distinct portraits ──
  A("andrew", "Andrew, Simon Peter's younger brother, from Bethsaida: lean and wiry, about thirty, light-brown curly hair cut short, a short neat light-brown beard, friendly open face with a broad smile; a sea-green and grey wool tunic with a rope belt; on a grassy hillside above the Sea of Galilee in fresh morning light, holding out a small basket with five barley loaves and two small fish (John 6:9)."),
  A("james", "James son of Zebedee, called a son of thunder: broad-shouldered and powerful, about thirty-five, thick black hair and a full heavy black beard, fierce dark eyes and a stern intense expression; a deep indigo-blue cloak over a coarse brown tunic; standing in a fishing boat on a wind-whipped lake under storm clouds at dusk, gripping a taut sail rope (Mark 3:17)."),
  A("philip", "Philip of Bethsaida: slim and quick, late twenties, short straight dark-brown hair, clean-shaven with light stubble, an eager practical face; a mustard-yellow tunic with a plain brown mantle over one shoulder; on a dusty village road at bright midday, half-turned and beckoning with an open hand as if saying “Come and see” (John 1:46)."),
  A("nathanael", "Nathanael (Bartholomew) of Cana: older, about forty-five, greying wavy hair and a grey-streaked trimmed beard, thoughtful skeptical eyes with a faint half-smile; a cream linen tunic and an olive-brown mantle; seated in the dappled shade under a large fig tree with a scroll resting on his knee (John 1:48)."),
  A("thomas", "Thomas, called Didymus (the twin): mid-thirties, sharp angular features, cropped dark hair and a short boxed beard, an expression of awe dawning after doubt; a slate-grey cloak over a dark tunic; inside a lamp-lit upper room at night, hands half-raised and open in wonder (John 20:28). No other figure shown."),
  A("simon-zealot", "Simon the Zealot: rugged and weathered, about forty, a shaved head with dark stubble, a thin scar across one eyebrow, a short rough black beard, wiry build; a coarse dark-brown and black wool cloak with a leather belt; standing with arms crossed on a rocky Judean hilltop at early dawn, mist in the valleys, a determined but peaceful look (Luke 6:15)."),
  A("thaddaeus", "Thaddaeus, also called Judas son of James: gentle and young, mid-twenties, a round kind face, long dark hair tied back, a soft short beard; a light sky-blue tunic with a white mantle; in a courtyard in the evening among oil lamps, leaning forward as if asking an earnest question (John 14:22)."),
  A("john", "John son of Zebedee, the disciple whom Jesus loved: the youngest of the twelve, about twenty, slender, long wavy chestnut-brown hair, only a faint soft beard, warm earnest eyes; a white linen tunic with a soft grey-blue mantle; standing at the Beautiful Gate of the temple in Jerusalem in clear morning light, with the colonnades behind him (Acts 3:1)."),
  A("judas", "Judas Iscariot, the treasurer of the twelve: thin and gaunt, about thirty, sharp nose and narrow watchful eyes, short neatly trimmed black beard, dark hair; a dark charcoal and deep crimson-black mantle; in a shadowy room lit by a single candle, clutching a leather money bag close to his chest, glancing sideways, troubled; serious, not a caricature (John 12:6)."),
  // ── Daniel's visions, for the Reader's "Picture this" panel ──
  S("great-tree", "Daniel 4:10-17, Nebuchadnezzar's dream: an immense tree at the centre of the earth whose top reaches the sky, visible to the ends of the earth, full of fruit, birds in its branches and animals sheltering beneath; a shining holy watcher descends from heaven calling out; beside it the same tree shown cut down, only its stump left in the grass, bound with a band of iron and bronze."),
  S("ancient-of-days", "Daniel 7:9-14: thrones set in heaven; the Ancient of Days takes his seat, his clothing white as snow and his hair like pure wool, his throne flaming with fire on wheels of burning fire; a stream of fire flows out before him; thousands upon thousands serve him; the books are opened; and one like a son of man comes with the clouds of the sky and is led before him. Majestic and reverent; the Ancient of Days shown as a radiant, partly veiled figure of light."),
  S("awake-and-shine", "Daniel 12:1-3: Michael the great prince, a mighty armoured angel, stands guard over the people; across a wide valley at dawn many who slept in the dust of the earth rise up; and the wise shine like the brightness of the sky, like stars, glowing figures among the rising crowd."),
  // ── chapter pictures (Daniel; chapters 2, 7 and 8 reuse the scene paintings — see src/content/chapter-images.ts) ──
  C("DAN-1", "Daniel 1: in a rich Babylonian palace hall, four young Jewish captives in simple robes — Daniel and his three friends — politely refuse a table of the king's rich meats and wine, asking instead for vegetables and water; the king's steward watches, uncertain; golden lamps and blue-glazed walls."),
  C("DAN-3", "Daniel 3: a colossal blazing furnace in Babylon; inside the roaring flames four men walk unbound and unharmed — three young men in robes and a fourth figure shining with intense white-gold light, without wings; in the left foreground King Nebuchadnezzar, crowned and richly robed, half-risen and astonished, his counselors behind him; a towering golden image far in the distance."),
  C("DAN-4", "Daniel 4: King Nebuchadnezzar humbled, living in an open field among cattle, wet with the dew, his hair long and wild like feathers and his nails grown like claws, eating grass; far behind him the walls and towers of Babylon at dawn; a single enormous tree on the horizon."),
  C("DAN-5", "Daniel 5: King Belshazzar's great feast at night, nobles drinking from gold and silver temple vessels; a mysterious human hand writes glowing words on the plaster wall beside the lampstand; the king, pale and terrified, rises from his couch; candlelight and deep shadows."),
  C("DAN-6", "Daniel 6: the old prophet Daniel stands calm and unharmed inside a stone lions' den, hands open, while several great lions lie quietly around him with their mouths closed; a shaft of morning light falls from the opening above where King Darius, anxious, looks down."),
  C("DAN-9", "Daniel 9: the elderly Daniel in sackcloth, kneeling in prayer at evening beside an open scroll of the prophet Jeremiah, ashes on his head; the angel Gabriel, in the form of a man, arrives swiftly in a soft light at the doorway; oil lamp, quiet room in Babylon."),
  C("DAN-10", "Daniel 10: on the bank of the great river Tigris, a radiant man clothed in linen with a belt of fine gold, his face like lightning and his eyes like flaming torches, stands over the water; the old prophet Daniel has fallen to his knees, overwhelmed, while his companions flee in the distance."),
  C("DAN-11", "Daniel 11: a vision of kings at war — two vast ancient armies of the north and the south face each other across a desert plain under a dramatic sky, chariots, cavalry, banners and war elephants, a distant fortress; seen from a hill where a lone old man in robes, Daniel, watches the vision."),
  C("DAN-12", "Daniel 12: at dusk on the riverbank, the old prophet Daniel looks up at a man clothed in linen standing above the waters of the river, with two other figures on either bank; the sky above is filled with shining stars, bright and countless; hopeful, quiet, luminous."),
  // ── the six smallest books ──
  C("OBA-1", "Obadiah 1: the proud people of Edom in their city carved into the clefts of red sandstone cliffs, high as an eagle's nest, standing aloof on a ledge and watching as Jerusalem burns in the far distance, smoke rising over its walls."),
  C("PHM-1", "Philemon: in a courtyard of a house in Colossae where a small church gathers, the young man Onesimus, once a runaway slave, returns and hands a letter from Paul to his master Philemon, who reads it and reaches out to embrace him as a brother; believers look on warmly."),
  C("2JN-1", "2 John: the aged apostle, the elder, sits at a wooden table by lamplight writing a short letter on papyrus with a reed pen; through an open doorway a mother and her children can be seen in the warm light of their home."),
  C("3JN-1", "3 John: Gaius welcomes travelling teachers into his home at dusk, offering them water, bread and a place to rest, their dusty walking staffs leaning by the door; in the shadowed street behind, a proud man, Diotrephes, turns away with arms folded."),
  C("JUD-1", "Jude: a lone faithful believer holding a scroll close stands firm on a rocky shore under a stormy sky, with dry clouds driven by the wind, bare uprooted autumn trees, wild foaming waves and wandering stars above; symbolic and dramatic, no monsters."),
  C("HAG-1", "Haggai 1: in ruined Jerusalem the prophet Haggai, an older man with a staff, speaks urgently to the governor Zerubbabel and the high priest Joshua beside the rubble of the destroyed temple, while behind them people stand by their fine paneled houses; then workers begin carrying timber from the hills."),
  C("HAG-2", "Haggai 2: builders lay the stones of the new, smaller temple in Jerusalem; old men who remember the first temple weep while younger workers cheer; the prophet Haggai encourages them, and the governor Zerubbabel wears a signet ring that catches the morning light."),
  // ── Proverbs: each chapter's most memorable image ──
  C("PRO-1", "Proverbs 1:20-21: Wisdom, shown as a dignified woman in flowing robes, calls aloud at the busy gate of an ancient city, at the head of the noisy streets, while a father nearby instructs his young son."),
  C("PRO-2", "Proverbs 2:4: a young man searching for wisdom as for hidden treasure — kneeling in a rocky hillside cave, lamp in hand, uncovering a chest of silver and an old scroll that shines brighter than the silver."),
  C("PRO-3", "Proverbs 3:5-6, 18: a young traveller walking a straight path through a wide valley in early morning light, the way ahead clear and bright, a great fruitful tree of life beside the path."),
  C("PRO-4", "Proverbs 4:18: an old father and his son on a road at dawn, the father pointing ahead as the light grows brighter and brighter toward full day; behind them the road is still in darkness."),
  C("PRO-5", "Proverbs 5:15-18: a husband and wife, faithful and joyful together, drawing fresh water from their own stone well in a quiet courtyard at evening; modest and warm."),
  C("PRO-6", "Proverbs 6:6-11: in a sunny field, close-up of busy ants carrying grain to their nest in long lines, while in the background a sluggard sleeps in the shade with folded hands and his field lies untended."),
  C("PRO-7", "Proverbs 7:6-9: seen from behind a lattice window at twilight, a naive young man walks down a narrow city street toward a dark corner; lamps are being lit; a sense of warning; modest, nothing explicit."),
  C("PRO-8", "Proverbs 8:1-3: Wisdom, a radiant dignified woman in robes, stands on a high place beside the road where the paths meet, calling out to the people passing by at the entrance of the city gates."),
  C("PRO-9", "Proverbs 9:1-5: Wisdom's house with seven carved pillars on a hill, a table set with bread and mixed wine, her servant girls going out to invite the simple to come in and eat."),
  C("PRO-10", "Proverbs 10:4-5: harvest in summer — a diligent young man gathering golden wheat into sheaves under a bright sky, while in the far background another sleeps in the shade during the harvest."),
  C("PRO-11", "Proverbs 11:1: an honest merchant in an ancient market weighing grain on a balance scale with true stone weights, a customer watching with trust; colourful stalls and baskets around them."),
  C("PRO-12", "Proverbs 12:4, 11: a hardworking farmer tilling his land with an ox at sunrise, his capable wife bringing bread and water across the furrows, their home behind them."),
  C("PRO-13", "Proverbs 13:20: two young men walking and listening closely to a wise old teacher along a country road in golden afternoon light."),
  C("PRO-14", "Proverbs 14:1: a wise woman building up her house — plastering its walls, children helping, the home sturdy and full of life — while a neglected, crumbling house stands at the far edge of the frame."),
  C("PRO-15", "Proverbs 15:1: in a village street two men face each other; one is shouting in anger, the other answers gently with an open hand, and the anger begins to leave the first man's face."),
  C("PRO-16", "Proverbs 16:9: a traveller at a crossroads in the hills, holding his plans on a small scroll, while a clear shaft of light falls on the path he is meant to take."),
  C("PRO-17", "Proverbs 17:1: a poor family sharing a dry piece of bread together in a quiet, peaceful small room, smiling; through the window a rich house is visible where people quarrel at a lavish feast."),
  C("PRO-18", "Proverbs 18:10: a mighty stone tower on a hill under a stormy sky, its door open and glowing with light, as people run into it for safety."),
  C("PRO-19", "Proverbs 19:17: a man kindly giving bread and a coin to a poor man sitting by the road, both faces warm with dignity, in the soft light of evening."),
  C("PRO-20", "Proverbs 20:29: the glory of young men is their strength, the splendour of old men is their grey hair — strong young men lifting stones for a wall while white-haired elders sit at the gate, giving counsel."),
  C("PRO-21", "Proverbs 21:31: a powerful warhorse made ready for battle, armoured and saddled, in an ancient camp at dawn; its rider pauses and looks up to the sky, knowing the victory belongs to the LORD."),
  C("PRO-22", "Proverbs 22:6: a father kneeling beside his small child, guiding the child's first steps along a garden path, a scroll of teaching in his other hand; warm morning light."),
  C("PRO-23", "Proverbs 23:4-5: a weary rich man in his treasury reaching after his gold, which sprouts wings and flies away like an eagle toward the sky."),
  C("PRO-24", "Proverbs 24:30-31: the field of a lazy man — a vineyard overgrown with thorns and nettles, its stone wall broken down, seen in quiet afternoon light by a passer-by who stops to look."),
  C("PRO-25", "Proverbs 25:11, 25: a messenger arriving from a far country with good news, handed a cup of cold water by a weary household; on a table, golden apples in a silver bowl catch the light."),
  C("PRO-26", "Proverbs 26:20-21: a campfire slowly going out because no more wood is added; around it two men who had been quarrelling now sit quietly, the gossip silent; night, embers glowing."),
  C("PRO-27", "Proverbs 27:17, 23: two blacksmiths sharpening iron against iron in a glowing forge, sparks flying; through the open doorway a shepherd tends and counts his flock on the hillside."),
  C("PRO-28", "Proverbs 28:1: a righteous man standing calm and bold on a rocky hill, a great lion resting beside him like a symbol of his courage, while in the valley below guilty men flee though no one chases them."),
  C("PRO-29", "Proverbs 29:14: a just king seated at the city gate judging the case of a poor widow and her child with fairness and care, elders and citizens watching."),
  C("PRO-30", "Proverbs 30:24-28: four small but wise creatures in one scene — rock badgers among the cliffs, a column of ants carrying food, a swarm of locusts advancing in ranks, and a lizard on the wall of a king's palace."),
  C("PRO-31", "Proverbs 31:10-31: the capable woman, strong and dignified, working at her distaff and spindle before dawn by lamplight, scarlet garments for her household nearby; through the window her field, vineyard and merchant ships on the horizon."),
  // ── Revelation (chapters 1, 4–18, 20–21 reuse the scene paintings) ──
  R("REV-2", "Revelation 2:1: one like a son of man — white hair like wool, eyes like a flame of fire, feet like burnished bronze, holding seven shining stars in his right hand — walks among seven golden lampstands; far below, the ancient cities of Ephesus, Smyrna, Pergamum and Thyatira on their hills and coasts."),
  R("REV-3", "Revelation 3:20: the risen Christ in a radiant white robe stands outside the closed wooden door of a modest house in the ancient city of Laodicea and knocks, warm lamplight glowing at the window; evening; the city and its hills behind."),
  R("REV-19", "Revelation 19:11-14: heaven opened, and a rider on a white horse called Faithful and True — eyes like a flame of fire, many crowns on his head, a robe dipped in blood — rides out of the clouds, followed by the armies of heaven on white horses, clothed in fine white linen; no lettering on any robe."),
  R("REV-22", "Revelation 22:1-5: a river of the water of life, bright as crystal, flowing from the throne of God and of the Lamb down the middle of the golden city's street; on either side of the river the tree of life bearing fruit, its leaves for the healing of the nations; no lamp or sun needed, everything lit by a radiant glory; people walking in peace."),
  // ── Genesis (chapter 1 reuses the creation painting, chapter 5 the Enoch painting) ──
  C("GEN-2", "Genesis 2: the garden of Eden at dawn, a river flowing out of it to water the garden, the tree of life and many fruit trees; the first man and woman stand together among tall plants and foliage that cover them, tasteful, no nudity; animals rest nearby; peaceful and new."),
  C("GEN-3", "Genesis 3:21-24: Adam and Eve, now clothed in simple garments of skins, walk out of the garden of Eden with heads bowed; behind them at the garden's east gate stand cherubim and a flaming sword turning every way, guarding the tree of life."),
  C("GEN-4", "Genesis 4: two brothers bring offerings at stone altars in the fields — Abel, a shepherd, offers the firstborn of his flock and his smoke rises straight up; Cain, a farmer, stands by his offering of produce, his face fallen and darkening with jealousy."),
  C("GEN-6", "Genesis 6:14-22: Noah and his sons building an enormous ark of gopher wood in a wide landscape, ribs of the hull rising high, timbers, ladders and pitch; people in the distance mock and ignore them."),
  C("GEN-7", "Genesis 7: torrential rain falls and the floodwaters rise over the land; the great ark floats on the dark rising water, its door shut; lightning on the horizon."),
  C("GEN-8", "Genesis 8:11: the ark resting on the mountains of Ararat as the waters recede; Noah at the window reaching out as a dove returns with a fresh olive leaf in its beak; morning light breaking through."),
  C("GEN-9", "Genesis 9:12-17: Noah and his family stand beside an altar on a green hillside after the flood, looking up at a great rainbow across the clearing sky, the ark resting on the mountains behind."),
  C("GEN-10", "Genesis 10: after the flood the families of Noah's sons spread out across the earth in caravans and on boats toward coasts, mountains and river plains, cities beginning to rise in the distance; a sense of the nations spreading."),
  C("GEN-11", "Genesis 11:1-9: the great brick tower of Babel rising unfinished on the plain of Shinar, scaffolding and kilns for baked bricks; the workers are confused, unable to understand one another, and begin to scatter in all directions."),
  C("GEN-12", "Genesis 12:1-5: Abram, Sarai and Lot set out from Haran with their servants, tents, camels, sheep and goats on a long road toward Canaan, Abram looking ahead with faith."),
  C("GEN-13", "Genesis 13:8-11: Abram and Lot stand on a hilltop looking out; Lot gazes toward the lush, well-watered plain of the Jordan and the cities in the distance, while Abram offers him the choice; their herds and herdsmen below."),
  C("GEN-14", "Genesis 14:18-20: Melchizedek, king of Salem and priest of God Most High, comes out to meet Abram with bread and wine and blesses him; Abram's tired men and rescued people behind, Lot among them."),
  C("GEN-15", "Genesis 15:5: Abram outside his tent at night looking up at a sky filled with countless stars as God tells him to count them if he can; desert hills, a quiet holy moment."),
  C("GEN-16", "Genesis 16:7-13: in the wilderness by a spring of water on the way to Shur, Hagar, a young pregnant Egyptian servant, kneels as the angel of the LORD speaks to her in soft light."),
  C("GEN-17", "Genesis 17: Abraham, an old man of ninety-nine, falls on his face in the desert before a radiant presence of light as God makes his covenant and gives him and Sarah their new names; tents and Sarah in the background."),
  C("GEN-18", "Genesis 18:1-8: at the oaks of Mamre in the heat of the day, Abraham hurries to welcome three mysterious travelers at the entrance of his tent, offering water, bread and a meal under the tree; Sarah listens from inside the tent."),
  C("GEN-19", "Genesis 19:23-26: fire and burning sulfur rain down on Sodom and Gomorrah at sunrise as Lot and his daughters flee up toward the hills; behind them his wife has turned and become a pillar of salt."),
  C("GEN-20", "Genesis 20: King Abimelech of Gerar, troubled after a warning dream, returns Sarah to Abraham with gifts of sheep, oxen and silver in his palace courtyard; Abraham humbled, Sarah dignified."),
  C("GEN-21", "Genesis 21:14-19: in the wilderness of Beersheba, Hagar sits a short way from her son Ishmael under a bush, weeping, when an angel calls from heaven and she sees a well of water appear."),
  C("GEN-22", "Genesis 22:9-13: on Mount Moriah, Abraham stands with a knife raised over an altar of wood where his son Isaac lies bound, when the angel of the LORD calls out to stop him; a ram is caught by its horns in a thicket nearby. Restrained and reverent."),
  C("GEN-23", "Genesis 23: Abraham, an old grieving man, stands at the entrance of the cave of Machpelah near Hebron, weighing out silver to Ephron the Hittite before the elders at the city gate, to bury Sarah."),
  C("GEN-24", "Genesis 24:15-20: at a well outside the city of Nahor at evening, the young Rebekah draws water and gives it to Abraham's old servant and his ten camels, her water jar on her shoulder."),
  C("GEN-25", "Genesis 25:29-34: inside a tent, Esau, a hungry hunter come in from the field with his bow, eagerly reaches for a bowl of red lentil stew that Jacob offers him in exchange for his birthright."),
  C("GEN-26", "Genesis 26:18-22: Isaac's servants digging and reopening wells in the dry valley of Gerar, water springing up, herdsmen arguing at a distance, Isaac watching calmly."),
  C("GEN-27", "Genesis 27:18-27: in a dim tent, the old blind Isaac lays his hands on Jacob, who wears his brother's clothes and goat skins on his hands and neck, while Rebekah watches anxiously from the shadows."),
  C("GEN-28", "Genesis 28:10-17: Jacob asleep on the ground at Bethel with a stone for a pillow, dreaming of a stairway set up on the earth reaching to heaven, angels going up and down on it in golden light."),
  C("GEN-29", "Genesis 29:9-11: at a well in the fields of Haran, Jacob rolls the heavy stone from the well's mouth as the shepherdess Rachel arrives with her father's sheep; he waters her flock, moved to tears."),
  C("GEN-30", "Genesis 30:37-43: Jacob tending his flocks at the watering troughs, peeled striped branches of poplar and almond set in the water, his strong speckled and spotted sheep and goats multiplying, Rachel and Leah with their young children nearby."),
  C("GEN-31", "Genesis 31:44-49: Jacob and Laban set up a heap of stones as a witness at Mizpah in the hill country of Gilead, their families, camels and flocks behind them, parting in an uneasy peace."),
  C("GEN-32", "Genesis 32:24-30: by the ford of the Jabbok at night, Jacob wrestles with a mysterious man until the dawn breaks; the river and his empty camp behind them."),
  C("GEN-33", "Genesis 33:4: Esau runs to meet Jacob, embraces him and falls on his neck, and they weep; Jacob's wives, children and flocks wait behind; four hundred men in the distance."),
  C("GEN-34", "Genesis 34:30-31: in Jacob's tent, the old father Jacob, deeply troubled, confronts his sons Simeon and Levi, who stand defiant; the city of Shechem in the distance; no violence shown."),
  C("GEN-35", "Genesis 35:14-20: Jacob sets up a stone pillar and pours oil on it at Bethel; on the road to Bethlehem he grieves beside a pillar on Rachel's grave, holding his newborn son Benjamin."),
  C("GEN-36", "Genesis 36: the red-rock hill country of Seir in Edom, the tents, herds and chiefs of Esau's descendants settled among the mountains; Esau, older now, surveying his people."),
  C("GEN-37", "Genesis 37:23-28: Joseph's brothers strip him of his richly ornamented coat and sell him to a caravan of Midianite traders with camels, who lead him away toward Egypt; the empty dry pit nearby."),
  C("GEN-38", "Genesis 38:25-26: Tamar, standing with dignity, holds out a signet, a cord and a staff to show their owner; Judah recognizes his own seal and staff and lowers his head; modest, townspeople in the background."),
  C("GEN-39", "Genesis 39:11-12: in an Egyptian household, Joseph runs out of a room, leaving his outer garment behind in the grasp of Potiphar's wife; modest, nothing explicit."),
  C("GEN-40", "Genesis 40: in an Egyptian prison, Joseph listens and interprets the dreams of Pharaoh's cupbearer and baker, the cupbearer hopeful and the baker worried; symbols of vines and baskets of bread faintly in the air."),
  C("GEN-41", "Genesis 41:41-43: Pharaoh puts his signet ring on Joseph's hand and a gold chain around his neck, dressing him in fine linen; Joseph rides in Pharaoh's second chariot as people bow; granaries and the Nile behind."),
  C("GEN-42", "Genesis 42:6-8: Joseph, now governor of Egypt in Egyptian dress, stands before his ten brothers who bow to the ground to buy grain; he recognizes them, but they do not recognize him."),
  C("GEN-43", "Genesis 43:29-34: at a feast in Joseph's house, Joseph sees his young brother Benjamin and has to turn away to hide his tears; the brothers seated in order of age, amazed."),
  C("GEN-44", "Genesis 44:12-17: Joseph's steward pulls a silver cup out of young Benjamin's grain sack as the brothers tear their clothes in despair beside their donkeys on the road out of the city."),
  C("GEN-45", "Genesis 45:1-3: Joseph weeps aloud and reveals himself to his astonished brothers, embracing Benjamin, as the Egyptian attendants are sent out of the hall."),
  C("GEN-46", "Genesis 46:29: in Goshen, Joseph in his chariot meets his aged father Jacob and falls on his neck, weeping for a long time; the wagons of Jacob's family behind."),
  C("GEN-47", "Genesis 47:7-10: the aged Jacob, leaning on his staff, blesses Pharaoh in the royal court, Joseph standing between them, Egyptian officials looking on."),
  C("GEN-48", "Genesis 48:13-20: the old Jacob, nearly blind, crosses his arms to lay his right hand on the head of the younger grandson Ephraim and his left on Manasseh, as Joseph looks on surprised."),
  C("GEN-49", "Genesis 49: the dying Jacob, propped on his bed, gathers his twelve sons around him and blesses each one; lamplight, grief and reverence."),
  C("GEN-50", "Genesis 50:15-21: in Egypt, Joseph's brothers kneel before him in fear; Joseph, weeping, lifts them up and reassures them; a long funeral caravan to Canaan visible through the doorway."),
  // ── Joshua (recurring people described identically; Joshua ages from chapter 13: "Joshua was old") ──
  C("JOS-1", `Joshua 1: at dawn on the high east bank of the Jordan, ${JOSHUA} stands alone, strong and resolute, looking across the river toward the promised land and the distant hills; the vast tent camp of Israel stretches behind him in the morning mist.`),
  C("JOS-2", `Joshua 2:15: at night ${RAHAB} leans from a window of her house built into the great stone wall of Jericho, letting two Israelite spies in plain dark cloaks down the outside of the wall on a thick rough rope; a scarlet cord hangs from the window frame; moonlight, city towers above.`),
  C("JOS-3", `Joshua 3: priests in white linen carrying ${ARK} stand firm in the middle of the Jordan riverbed on dry ground while the waters are heaped up in a towering wall upstream; the people of Israel with families and flocks cross past them; ${JOSHUA} watches from the bank.`),
  C("JOS-4", `Joshua 4: at Gilgal, twelve men, one from each tribe, carry great smooth river stones up from the Jordan on their shoulders, and ${JOSHUA} directs them as they set up the twelve stones as a memorial; children watch and ask what the stones mean; late golden light.`),
  C("JOS-5", `Joshua 5:13-15: near Jericho at evening, ${JOSHUA} has fallen to his knees with his sandals removed before a tall commanding man in shining armour holding a drawn sword, the commander of the LORD's army; the walls of Jericho dark in the distance.`),
  C("JOS-6", `Joshua 6:20: the massive walls of Jericho collapsing in clouds of dust as priests blow rams' horns and the army of Israel shouts; ${ARK} behind them; one section of wall still standing with a scarlet cord hanging from its window; ${JOSHUA} raises his arm.`),
  C("JOS-7", `Joshua 7:20-23: inside a tent, men dig up from the ground a beautiful embroidered Babylonian robe, silver coins and a bar of gold hidden by Achan (a man in a dusty brown tunic, head bowed in guilt); ${JOSHUA}, grieving, stands at the entrance.`),
  C("JOS-8", `Joshua 8:18-19: on a hill, ${JOSHUA} holds out a long javelin toward the city of Ai as smoke rises from the city behind its walls and Israelite soldiers rush from an ambush in the rocks below; morning light.`),
  C("JOS-9", `Joshua 9:3-13: the Gibeonite messengers in worn-out patched clothes and sandals, carrying dry crumbling bread and cracked, mended wineskins, bow before ${JOSHUA} and the elders of Israel at the camp of Gilgal, pretending to have come from a far country.`),
  C("JOS-10", `Joshua 10:12-14: above the valley near Gibeon the sun hangs unmoving in the sky and the pale moon over the valley of Aijalon; great hailstones fall on the fleeing Amorite armies; ${JOSHUA} stands on a ridge with his arm raised; dramatic, luminous.`),
  C("JOS-11", `Joshua 11:6-9: by the waters of Merom, the overturned chariots of the northern kings burn and riderless horses scatter as Israel's soldiers surge through the camp; ${JOSHUA} leads the charge; smoke and dust.`),
  C("JOS-12", `Joshua 12: at sunset, ${JOSHUA} stands on a high ridge beside ${ELEAZAR}, looking out over a wide land of valleys and hills dotted with the conquered cities of many kings, their fallen banners and broken gates below; a sense of a long campaign completed.`),
  C("JOS-13", `Joshua 13:1: ${JOSHUA_OLD} sits on a rock at dusk looking west toward the coastland of the Philistines and the hills that remain to be taken, a scroll on his knee; the tents of Israel below.`),
  C("JOS-14", `Joshua 14:6-12: at Gilgal, ${CALEB} stands before ${JOSHUA_OLD}, pointing strongly toward the high hill country of Hebron, asking for the mountain promised to him; the two old friends face each other; men of Judah behind Caleb.`),
  C("JOS-15", `Joshua 15:18-19: Achsah, Caleb's young daughter in a blue headscarf, sits on a donkey asking her father for springs of water; ${CALEB} gestures toward green springs in a dry southern valley; her husband Othniel stands nearby.`),
  C("JOS-16", `Joshua 16: the tribe of Ephraim settling the green terraced hill country of Ephraim: families building stone houses and planting vines and olive groves among the hills, while far off a Canaanite town still stands on a hill; warm afternoon light.`),
  C("JOS-17", `Joshua 17:3-6: the five daughters of Zelophehad, young women in colourful headscarves, stand together boldly before ${ELEAZAR} and ${JOSHUA_OLD} to receive their inheritance among their father's brothers; leaders of Manasseh around them.`),
  C("JOS-18", `Joshua 18:1-10: at Shiloh the tabernacle tent of meeting stands in the centre of the camp; before its entrance ${JOSHUA_OLD} casts lots before the LORD while three men from each of the remaining tribes set out with scrolls to survey the land.`),
  C("JOS-19", `Joshua 19:49-50: ${JOSHUA_OLD} oversees builders raising the stone walls and houses of his own small city, Timnath Serah, in the hill country of Ephraim; terraced hills and olive trees around.`),
  C("JOS-20", `Joshua 20: on a road through the hills a frightened man runs toward a walled city of refuge on a hill, where the elders wait at the open gate to hear his case; in the distance behind him a pursuer; afternoon light.`),
  C("JOS-21", `Joshua 21: Levite families with their belongings arrive at a small walled town with green pasturelands around it, welcomed by the townspeople; priests in white linen among them; a peaceful scene.`),
  C("JOS-22", `Joshua 22:10-12: beside the Jordan the men of Reuben, Gad and half of Manasseh have built a huge altar of stones; across the river, Phinehas the priest (a younger priest in white linen) and ten leaders approach to question them; tense but restrained.`),
  C("JOS-23", `Joshua 23: ${JOSHUA_OLD} speaks his farewell to the gathered elders, heads, judges and officers of Israel in a stone courtyard, his hand raised, urging them to love the LORD; their faces serious and moved.`),
  C("JOS-24", `Joshua 24:15,26: at Shechem, ${JOSHUA_OLD} stands beside a great standing stone he has set up under a large oak by the sanctuary, declaring before all the people that he and his house will serve the LORD; a huge crowd on the hillside listens.`),
  // ── Bible Cinema cast portraits (shown on the player's cast chips); each face distinct ──
  P("cast-daniel-young", "Daniel as a youth of about seventeen, newly brought to Babylon: thick black curly hair, the first trace of a beard, warm thoughtful dark eyes and a calm, resolute face; a plain cream linen tunic with a brown sash; behind him the blue glazed-brick walls of a Babylonian palace with golden lion reliefs. The same person who is later the grey-haired prophet in a blue robe with gold-trimmed edges."),
  P("cast-shadrach", "Shadrach (Hananiah), a young Jewish noble of about eighteen taken to Babylon: broad-shouldered and strong-jawed, short tightly curled black hair, a confident steady gaze; a rust-red Babylonian court tunic with a gold-embroidered collar; a palace corridor with tall cedar columns behind him."),
  P("cast-meshach", "Meshach (Mishael), a slender young Jewish noble of about seventeen: long wavy dark-brown hair tied back, a narrow face with bright earnest eyes and a gentle smile; a teal-green court tunic with a woven silver belt; a palace garden with date palms and a canal behind him."),
  P("cast-abednego", "Abednego (Azariah), a tall young Jewish noble of about nineteen: close-cropped black hair, a short neat black beard, a serious composed face with high cheekbones; a deep indigo court mantle over a white tunic; evening light in a Babylonian courtyard behind him."),
  P("cast-ashpenaz", "Ashpenaz, chief official over the king's household in Babylon: a plump clean-shaven man of about fifty, shaved head, kohl-lined anxious eyes, gold earrings; a richly embroidered saffron and blue robe; holding a clay tablet; a palace hall with blue glazed bricks."),
  P("cast-steward", "The Babylonian steward appointed over Daniel and his friends: a lean, careful man of about forty with a short trimmed beard and a striped head-cloth, a plain brown and ochre tunic; holding a basket of vegetables, a kitchen storeroom with jars behind him."),
  P("cast-arioch", "Arioch, captain of King Nebuchadnezzar's guard: a hard, muscular soldier of about forty with a square braided black beard, a bronze helmet and scale armour over a red tunic, a spear in hand; torch-lit palace gate behind him."),
  P("cast-chaldean", "A Chaldean wise man of Babylon's court: an elderly astrologer with a long grey braided beard and sly narrow eyes, a tall dark-blue conical cap with gold stars, a fringed robe; holding a star chart on a clay tablet; a ziggurat at night behind him."),
  P("cast-herald", "The royal herald of Babylon: a big barrel-chested man with a curled black beard, a gold-banded cap, a crimson ceremonial robe; standing on a platform, arm raised mid-proclamation, a vast crowd and a distant golden statue on the plain behind him."),
  P("cast-counselor", "A royal counselor at Nebuchadnezzar's court: a thin nervous older man with a grey pointed beard, a dark green robe with gold trim and a ribbed felt cap; wide frightened eyes lit by firelight."),
  P("cast-belshazzar", "Belshazzar, the young king of Babylon: about thirty, handsome but arrogant, a curled black beard with gold rings, a tall jewelled crown, a purple and gold royal robe; holding a gold goblet at a lamp-lit banquet, a hint of fear in his eyes."),
  P("cast-queen", "The queen mother of Babylon at Belshazzar's court: a dignified woman of about sixty, silver-streaked black hair under a gold diadem and a fine linen veil, a deep blue gown with gold embroidery; calm, wise, commanding expression; palace banquet hall behind her."),
  P("cast-darius", "Darius the Mede, king, about sixty-two: a dignified grey-bearded Median king with a fluted felt crown and a long saffron and white robe of the Medes, troubled thoughtful eyes; standing at dawn near a stone pit."),
  P("cast-heavenly", "A heavenly messenger as Daniel saw him: a tall man clothed in white linen with a belt of fine gold, his face shining with soft light like lightning and his eyes glowing, calm and majestic, no wings; standing above a wide river at dusk."),
  P("cast-spy-a", "The older of Joshua's two spies at Jericho: an Israelite man of about forty, weathered face, short dark beard with grey at the chin, dark hooded travelling cloak over a brown tunic, watchful eyes; night, the stone wall of Jericho behind him."),
  P("cast-spy-b", "The younger of Joshua's two spies at Jericho: an Israelite man in his early twenties, thin and alert, curly brown hair, a light stubble, a grey hooded cloak; nervous, wide-eyed; night street of Jericho behind him."),
  P("cast-captain", "The captain of the king of Jericho's messengers: a hard Canaanite officer of about forty with a hooked nose and a short black beard, a bronze helmet and leather armour, a torch in hand at night by a wooden door."),
  P("cast-informant", "A Canaanite informant at the court of Jericho: a wiry, nervous man in his thirties with a thin moustache, a striped head-cloth and a dusty tunic, whispering urgently; a dim palace corridor behind him."),
  P("cast-king-jericho", "The king of Jericho: a cold, proud Canaanite king of about fifty, an oiled black beard, a gold circlet, a purple robe; seated on a carved throne in a torch-lit stone hall."),
  // ── book covers (titles are drawn by the app, so the art has no lettering) ──
  { id: "HEB", kind: "covers", prompt: `Book cover art for the letter to the Hebrews: a heavy ancient bronze anchor resting on a stone step before the great woven curtain of the tabernacle, the curtain torn from top to bottom with golden light pouring through the opening (Hebrews 6:19-20, 10:19-20); high above in luminous clouds, the faint silhouettes of the faithful of Hebrews 11 — a man beside an ark, a man with a staff before the sea, an old man under the stars — watching like a great cloud of witnesses. Deep blue night colours with warm gold light. ${FRAME} ${STYLE}` },
  { id: "PRO", kind: "covers", prompt: `Book cover art for Proverbs: Wisdom personified as a dignified woman in flowing white and deep red robes standing on a high place beside the open gates of an ancient Near Eastern city at sunrise, one hand raised as she calls out to the people passing below (Proverbs 8:1-3); an oil lamp burning on the gate's stone ledge, a straight path of warm light leading up the hill to her, a fruitful tree of life beside the gate. Warm dawn palette. ${FRAME} ${STYLE}` },
  { id: "ROM", kind: "covers", prompt: `Book cover art for Romans: a great old olive tree on a hillside at golden hour with a young wild branch grafted into it, the graft bound with cord and already in leaf (Romans 11:17-24); below, across the valley, the walls, temples and aqueducts of ancient Rome; in the foreground on a rock, an unrolled papyrus letter weighed down by a clay oil lamp. Warm gold and olive-green palette. ${FRAME} ${STYLE}` },
  // ── more book covers (no lettering) ──
  { id: "1JN", kind: "covers", prompt: `Book cover art for 1 John — "God is light" and "God is love" (1 John 1:5, 4:8): the aged apostle John, white-bearded and gentle, writing at a wooden table in a simple room in Ephesus at dawn, a beam of clear golden light falling through the window onto the letter, an oil lamp, a small group of young believers listening at the doorway like his "little children". Warm gold and soft blue palette. ${FRAME} ${STYLE}` },
  { id: "2JN", kind: "covers", prompt: `Book cover art for 2 John — "walk in truth and love" (2 John 1:4-6): the courtyard of a house church at evening where a dignified woman (the "elect lady") and her grown children gather around a small unrolled letter by lamplight, the front door slightly open onto a dark road where a lone traveller waits outside. Warm lamp light against deep twilight blue. ${FRAME} ${STYLE}` },
  { id: "3JN", kind: "covers", prompt: `Book cover art for 3 John — hospitality to travelling brothers (3 John 1:5-8): Gaius, a warm middle-aged man, welcoming two dusty travelling preachers at the door of his home at sunset, offering bread and water, a table set inside; a narrow street winding away behind them. Golden sunset palette. ${FRAME} ${STYLE}` },
  { id: "1PE", kind: "covers", prompt: `Book cover art for 1 Peter — living stones and gold refined by fire (1 Peter 2:5, 1:7): a radiant temple-like house being built of glowing stones laid one on another on a hillside, with a stone set in place by worn hands, and in the foreground a small crucible of molten gold over a fire; a fishing boat on a distant sea at dawn. Warm gold, stone and dawn-blue palette. ${FRAME} ${STYLE}` },
  { id: "JAS", kind: "covers", prompt: `Book cover art for James — faith shown by deeds and patience like the farmer (James 2:15-16, 5:7): a farmer standing in his ploughed field gazing at rain clouds gathering over the hills, early rain beginning to fall in silver streaks; at the edge of the field a doorway where bread and a warm cloak are handed to a poor traveller. Earthy greens and browns with silver rain light. ${FRAME} ${STYLE}` },
  { id: "1CO", kind: "covers", prompt: `Book cover art for 1 Corinthians — love and the one body (1 Corinthians 13, 12, 11:23-26): the harbour city of ancient Corinth beneath the great rock of Acrocorinth at golden hour, and in the foreground on a stone table a loaf of bread and a cup, a silent bronze gong and cymbal laid aside, and an ancient polished bronze mirror reflecting the light dimly. Warm gold and bronze palette. ${FRAME} ${STYLE}` },
  { id: "2CO", kind: "covers", prompt: `Book cover art for 2 Corinthians — treasure in jars of clay (2 Corinthians 4:6-7): a simple cracked clay jar on a rough wooden table in a dark room, brilliant golden light shining out through its cracks and filling the room; through the window the city of Corinth at night. Deep shadow with radiant gold light. ${FRAME} ${STYLE}` },
  { id: "PHP", kind: "covers", prompt: `Book cover art for Philippians — pressing on toward the goal, with joy (Philippians 3:13-14, 4:4): a runner in a simple ancient tunic straining forward along the stadium track at dawn, reaching toward the finish post and a victor's wreath, the Roman colony of Philippi with its forum and hills behind; light breaking warm and bright. Bright dawn gold and sky-blue palette. ${FRAME} ${STYLE}` },
  { id: "1CH", kind: "covers", prompt: `Book cover art for 1 Chronicles — the ark brought up to Jerusalem with music (1 Chronicles 15:25-28, 16:4-6): ${ARK} carried up the road toward the gates of Jerusalem in golden morning light; King David (a man in his late thirties with brown curly hair and a short beard, in a simple white linen ephod over a linen robe) dancing with joy before it; Levite singers in white linen lifting harps, lyres, cymbals and silver trumpets; families lining the road with palm branches; the stone walls of the city on the hill above. Warm gold and white linen against a deep blue sky. ${FRAME} ${STYLE}` },
  { id: "PHM", kind: "covers", prompt: `Book cover art for Philemon — "no longer as a slave, but more than a slave, a beloved brother" (Philemon 1:10-16): in a Roman house of custody at golden hour, Paul (a balding man in his fifties with dark curly hair at the sides and a short grey-streaked beard, a cream tunic and a deep red mantle, a light iron chain on one wrist) places a rolled, sealed letter into the hands of Onesimus (a young man of about twenty with short black curly hair, in a plain grey-brown tunic), his other hand resting on the young man's shoulder like a father; through the open doorway behind them the long road toward Colossae winds into warm hills; a broken iron shackle lies on the stone floor. Warm gold light against cool stone grey. ${FRAME} ${STYLE}` },
  { id: "COL", kind: "covers", prompt: `Book cover art for Colossians — "in him all things are held together" (Colossians 1:15-17, 4:7-9, 4:16): at dusk in the courtyard of a house in Colossae, Tychicus (a dusty traveller in his forties with a short dark beard and a travel-worn brown cloak) stands reading aloud from a partly open scroll to the small house church gathered on benches by lamplight, Onesimus (a young man of about twenty with short black curly hair, in a plain grey-brown tunic) standing at his side; behind them the Lycus valley and a snow-capped mountain fade into twilight, and above the hills the sky opens into a vast field of stars circling one radiant light. Deep twilight blue with warm lamp gold. ${FRAME} ${STYLE}` },
  { id: "1TH", kind: "covers", prompt: `Book cover art for 1 Thessalonians — "that you don't grieve like the rest, who have no hope" (1 Thessalonians 4:13-18): at dawn on a hillside above the harbour city of Thessalonica and the calm sea, a small group of believers in simple tunics and mantles stand beside a rock-cut tomb sealed with a round stone, some weeping and holding one another, others lifting their faces as the clouds over the sea break open with golden light and a mighty angel with great white wings raises a long silver trumpet. Peaceful and full of hope; soft dawn blue turning to gold. ${FRAME} ${STYLE}` },
  { id: "REV", kind: "covers", prompt: `Book cover art for Revelation — "Behold, I am making all things new" (Revelation 21:1-5, 21:10-11): the holy city, new Jerusalem, coming down out of heaven from God, its high walls of jasper and gates of pearl shining like a precious stone, clear as crystal, descending through radiant clouds over a sea like glass; on a rocky island shore in the foreground the aged apostle John (a gentle, white-bearded old man in a simple cream robe and brown mantle) kneels, looking up, one hand lifted against the light. Deep blue sky breaking into gold. ${FRAME} ${REV_STYLE}` },
  // ── people with their own page ──
  P("nebuchadnezzar", "King Nebuchadnezzar of Babylon, standing on the RIGHT side of the frame (right of centre), facing left toward his city: a powerful bearded Babylonian king in his prime, square-cut curled black beard, tall jewelled royal cap, rich blue-and-gold embroidered robes and gold armlets, proud and commanding, one hand raised as he surveys his city; on the left side of the frame, behind him, the blue-glazed Ishtar Gate with golden lions, ziggurat and terraced gardens of Babylon in warm evening light."),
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
