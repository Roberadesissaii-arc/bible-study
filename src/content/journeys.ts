// Journeys drawn on illustrated maps (public/art/*.webp, generated with xAI grok-imagine-image-2.0).
// Coastlines in the art are artistic, so every stop is placed by hand against features visible in the image
// (coasts, lakes, rivers), using the site's modern coordinates as the guide. Positions are % of the image.
import { R, type Ref } from "@/lib/refs";
import { ACTS16_MAP_POS, ACTS16_PLACES, ACTS16_ROUTE } from "./atlas";

export type Certainty = "identified" | "approximate" | "region";
export interface Stop { id: string; name: string; x: number; y: number; label?: "left" | "right" | "below"; /** px nudge up (−) or down (+) for a label among close neighbours */ dy?: number; certainty: Certainty; ref: Ref; note: string; modern?: string }
export interface MapArt { src: string; width: number; height: number }
export interface Journey { view?: { k: number; x: number; y: number }; id: string; title: string; short: string; person: string; book: string; summary: string; map: MapArt; stops: Stop[]; sources: string[]; seas?: { label: string; x: number; y: number }[] }

const st = (id: string, name: string, x: number, y: number, certainty: Certainty, ref: string, note: string, modern?: string, label?: Stop["label"], dy?: number): Stop => ({ id, name, x, y, certainty, ref: R(ref), note, modern, label, dy });
const CREDIT = "Illustrated map generated with xAI grok-imagine-image-2.0 for this app. Coastlines are artistic; stops are placed by hand and are approximate.";
export const MAP_CREDIT = CREDIT;
const ISRAEL_NOTE = "Stops were placed using modern coordinates scaled from the Sea of Galilee and the north end of the Dead Sea as drawn on the illustration.";

export const JOURNEYS: Journey[] = [
  {
    id: "acts16", title: "Paul: the journey to Philippi", short: "Acts 16", person: "paul", book: "ACT",
    summary: "Paul revisits the churches, is kept from Asia and Bithynia, sees the vision of the man of Macedonia, and sails for Philippi.",
    map: { src: "/art/acts16-map.webp", width: 2400, height: 1350 },
    stops: ACTS16_ROUTE.map((id) => { const p = ACTS16_PLACES.find((x) => x.id === id)!; const pos = ACTS16_MAP_POS[id]; return { id, name: p.name.replace(" (region)", ""), x: pos.x, y: pos.y, label: pos.label, certainty: p.certainty, ref: p.ref, note: p.note, modern: p.modern }; }),
    sources: [
      "Stops come from the text of Acts 16:1–12, in the order of the passage.",
      "The road between regions in 16:6–8 is not stated in the text; the dotted line joins the stops in order and is not a surveyed route.",
    ],
    seas: [{ label: "Aegean Sea", x: 16, y: 62 }, { label: "Black Sea", x: 64, y: 6 }, { label: "Mediterranean", x: 70, y: 88 }],
  },
  {
    id: "abraham", title: "Abraham: from Ur to Canaan", short: "Genesis 11–22", person: "abraham", book: "GEN",
    summary: "From Ur of the Chaldees to Haran, then into Canaan at God’s call — Shechem, Bethel, a famine in Egypt, Hebron, Beersheba and Mount Moriah.",
    map: { src: "/art/crescent-map.webp", width: 2400, height: 1350 },
    stops: [
      st("ur", "Ur of the Chaldees", 66.0, 59.6, "identified", "Genesis 11:31", "Terah takes Abram, Sarai and Lot from Ur to go to Canaan.", "Tell el-Muqayyar, southern Iraq (traditional identification)", "left"),
      st("haran", "Haran", 45.0, 22.2, "identified", "Genesis 11:31-12:4", "They settle in Haran. After Terah dies, the LORD calls Abram to go to a land he will show him; he leaves at seventy-five.", "Harran, southeastern Turkey", "right"),
      st("shechem", "Shechem", 30.9, 46.2, "identified", "Genesis 12:6-7", "At the oak of Moreh the LORD appears: “I will give this land to your offspring.” Abram builds an altar.", "Tell Balata, near Nablus", "right", -5),
      st("bethel", "Bethel and Ai", 30.7, 48.4, "approximate", "Genesis 12:8", "He pitches his tent between Bethel and Ai and calls on the name of the LORD.", "Near Beitin", "left", -21),
      st("egypt", "Egypt", 16.5, 56.9, "region", "Genesis 12:10-20", "A famine drives Abram down to Egypt, where he passes Sarai off as his sister.", "The Nile delta region", "below"),
      st("hebron", "Hebron (Mamre)", 30.5, 52.0, "identified", "Genesis 13:14-18", "After parting from Lot, Abram settles by the oaks of Mamre at Hebron and builds an altar.", "Hebron", "left", -10),
      st("beersheba", "Beersheba", 29.9, 54.4, "identified", "Genesis 21:31-33", "Abraham plants a tamarisk tree and calls on the name of the LORD, the Everlasting God.", "Tel Be’er Sheva", "below"),
      st("moriah", "Mount Moriah", 30.8, 50.2, "approximate", "Genesis 22:1-14", "The testing of Abraham. He names the place “The LORD will provide.” Later tradition links Moriah with Jerusalem (2 Chronicles 3:1).", "Traditionally Jerusalem", "right", 5),
    ],
    sources: [
      "Stops follow Genesis 11:31–22:19 in the order of the text. The identification of Ur with Tell el-Muqayyar is traditional; some scholars propose a northern Ur.",
      "Mount Moriah’s location is given only as “the land of Moriah” in Genesis 22:2; 2 Chronicles 3:1 places the temple on Mount Moriah.",
    ],
    seas: [{ label: "Mediterranean", x: 12, y: 33 }, { label: "Persian Gulf", x: 79, y: 78 }, { label: "Red Sea", x: 25, y: 86 }],
  },
  {
    id: "exodus", title: "Moses: out of Egypt to Sinai", short: "Exodus 12–19", person: "moses", book: "EXO",
    summary: "From Rameses in the Nile delta, through the sea, past Marah and Elim, to the mountain of God, and later north to Kadesh.",
    map: { src: "/art/exodus-map.webp", width: 1500, height: 2000 },
    stops: [
      st("rameses", "Rameses", 20.0, 23.5, "approximate", "Exodus 12:37-42", "Israel sets out from Rameses after the Passover night.", "Probably Pi-Ramesses, near Qantir in the eastern delta", "right"),
      st("succoth", "Succoth", 22.0, 32.0, "approximate", "Exodus 12:37", "The first stop, with about six hundred thousand men on foot.", "Often linked with Tell el-Maskhuta", "left"),
      st("etham", "Etham", 28.0, 35.0, "region", "Exodus 13:20-22", "They camp at the edge of the wilderness; the LORD goes before them in a pillar of cloud and fire.", "Location unknown", "right"),
      st("sea", "The sea crossing", 26.0, 43.0, "region", "Exodus 14:21-31", "The waters divide and Israel crosses on dry ground. The exact place of the crossing is debated.", "Gulf of Suez or the lakes to its north are among the proposals", "right"),
      st("marah", "Marah", 31.3, 55.0, "approximate", "Exodus 15:22-25", "After three days without water they find bitter water, which the LORD makes sweet.", "Traditionally Ain Hawara", "right"),
      st("elim", "Elim", 33.3, 60.0, "approximate", "Exodus 15:27", "Twelve springs of water and seventy palm trees.", "Traditionally Wadi Gharandel", "right"),
      st("sin", "Wilderness of Sin", 38.3, 70.0, "region", "Exodus 16:1-15", "The people grumble, and the LORD sends quail and manna.", "Coastal plain of western Sinai (traditional)", "left"),
      st("rephidim", "Rephidim", 46.7, 72.5, "approximate", "Exodus 17:1-7", "Water from the rock at Massah and Meribah; then the battle with Amalek.", "Traditionally Wadi Feiran", "right"),
      st("sinai", "Mount Sinai", 56.0, 77.5, "approximate", "Exodus 19:1-6", "Israel camps before the mountain, where God gives the covenant and the law.", "Traditionally Jebel Musa; other locations are proposed", "right"),
      st("kadesh", "Kadesh", 68.7, 28.0, "approximate", "Numbers 13:25-33", "Later, the spies return to Kadesh with fruit from the land and a fearful report.", "Usually identified with Ein el-Qudeirat", "left"),
    ],
    sources: [
      "This follows the traditional southern route. The location of the sea crossing and of Mount Sinai are both debated, so those stops are marked as regions or approximate.",
      "Stops follow Exodus 12–19 and Numbers 13; for the full itinerary see Numbers 33.",
    ],
    seas: [{ label: "Mediterranean Sea", x: 34, y: 9 }, { label: "Gulf of Suez", x: 22, y: 63 }, { label: "Gulf of Aqaba", x: 72, y: 60 }, { label: "Red Sea", x: 66, y: 91 }],
  },
  {
    view: { k: 1.9, x: 39, y: 55 },
    id: "david", title: "David: fleeing from Saul", short: "1 Samuel 19–27", person: "david", book: "1SA",
    summary: "From Saul’s court to the cave of Adullam, the wilderness strongholds and finally Ziklag in Philistine territory.",
    map: { src: "/art/israel-map.webp", width: 1500, height: 2000 },
    stops: [
      st("gibeah", "Gibeah", 45.5, 48.95, "approximate", "1 Samuel 19:9-12", "Saul’s home. Saul tries to pin David to the wall with a spear, and Michal lets him down through a window.", "Tell el-Ful, north of Jerusalem (traditional)", "right"),
      st("ramah", "Ramah", 45.5, 47.6, "approximate", "1 Samuel 19:18-24", "David escapes to Samuel at Ramah and tells him everything Saul has done.", "er-Ram, north of Jerusalem", "left"),
      st("nob", "Nob", 46.1, 50.3, "approximate", "1 Samuel 21:1-9", "Ahimelech the priest gives David the holy bread and Goliath’s sword.", "Near Jerusalem; exact site uncertain", "right"),
      st("gath", "Gath", 31.7, 52.8, "identified", "1 Samuel 21:10-15", "David flees to Achish king of Gath and pretends to be insane to escape.", "Tell es-Safi", "left"),
      st("adullam", "Cave of Adullam", 36.5, 54.4, "approximate", "1 Samuel 22:1-2", "His family and about four hundred distressed and indebted men gather to him.", "Near Tel Adullam", "right"),
      st("mizpah-moab", "Mizpah of Moab", 66.3, 59.2, "region", "1 Samuel 22:3-5", "David leaves his parents with the king of Moab; the prophet Gad tells him to return to Judah.", "Location unknown", "right"),
      st("keilah", "Keilah", 37.2, 55.9, "identified", "1 Samuel 23:1-13", "David rescues the town from the Philistines, then leaves when he learns it would hand him over.", "Khirbet Qila", "left"),
      st("ziph", "Wilderness of Ziph", 41.9, 59.85, "approximate", "1 Samuel 23:14-18", "Jonathan finds David at Horesh and strengthens his hand in God.", "Near Tell Zif, southeast of Hebron", "right"),
      st("maon", "Wilderness of Maon", 41.5, 62.2, "approximate", "1 Samuel 23:24-28", "Saul closes in around the mountain; a raid by the Philistines calls him away.", "Near Tel Maon", "left"),
      st("engedi", "En Gedi", 49.6, 60.5, "identified", "1 Samuel 24:1-7", "In a cave David cuts off the edge of Saul’s robe but will not harm the LORD’s anointed.", "En Gedi oasis on the Dead Sea", "right"),
      st("ziklag", "Ziklag", 27.3, 62.4, "approximate", "1 Samuel 27:1-7", "Achish gives David the town of Ziklag, where he lives for a year and four months.", "Site debated (Tel Sera or Khirbet al-Ra’i)", "left"),
    ],
    sources: [
      "Stops follow the order of 1 Samuel 19–27. Some places (Nob, Mizpah of Moab, Ziklag) are not securely identified; they are marked approximate or as a region.",
      "Stops were placed using modern coordinates scaled from the Sea of Galilee and the north end of the Dead Sea as drawn on the illustration.",
    ],
    seas: [{ label: "Mediterranean Sea", x: 9, y: 30 }, { label: "Dead Sea", x: 54, y: 68 }, { label: "Sea of Galilee", x: 59, y: 18 }],
  },
  {
    id: "jacob", title: "Jacob: to Haran and home again", short: "Genesis 28–46", person: "jacob", book: "GEN",
    summary: "Running from Esau, Jacob dreams at Bethel, serves Laban in Haran for twenty years, wrestles at Peniel, and comes home to Canaan — and at the end goes down to Egypt.",
    map: { src: "/art/crescent-map.webp", width: 2400, height: 1350 },
    stops: [
      st("beersheba", "Beersheba", 29.9, 54.4, "identified", "Genesis 28:10", "Jacob leaves Beersheba for Haran, fleeing his brother Esau.", "Tel Be’er Sheva", "left"),
      st("bethel", "Bethel", 30.7, 48.4, "approximate", "Genesis 28:11-22", "He dreams of a stairway to heaven and the LORD repeats the promise to Abraham.", "Near Beitin", "left"),
      st("haran", "Haran", 45.0, 22.2, "identified", "Genesis 29:1-30", "At the well he meets Rachel and serves Laban seven years for her — and is given Leah first.", "Harran, southeastern Turkey", "right"),
      st("mizpah", "Mizpah of Gilead", 32.8, 44.6, "region", "Genesis 31:44-49", "Jacob and Laban set up a heap of stones as a witness: “The LORD watch between me and you.”", "Gilead, east of the Jordan; exact site unknown", "right"),
      st("peniel", "Peniel", 32.2, 46.4, "approximate", "Genesis 32:22-30", "By the ford of the Jabbok he wrestles until daybreak and is renamed Israel.", "Probably Tell edh-Dhahab on the Jabbok", "right"),
      st("shechem", "Shechem", 30.9, 46.2, "identified", "Genesis 33:18-20", "He buys land and sets up an altar: “God, the God of Israel.”", "Tell Balata, near Nablus", "left"),
      st("ephrath", "Ephrath (Bethlehem)", 30.5, 51.1, "approximate", "Genesis 35:16-20", "Rachel dies giving birth to Benjamin and is buried on the way to Bethlehem.", "Near Bethlehem", "left"),
      st("mamre", "Mamre (Hebron)", 30.6, 52.4, "identified", "Genesis 35:27-29", "Jacob comes home to his father Isaac, who dies old and full of days.", "Hebron", "right"),
      st("goshen", "Goshen in Egypt", 17.5, 55.6, "region", "Genesis 46:1-7", "In old age he goes down to Egypt with all his family to see Joseph.", "The eastern Nile delta", "below"),
    ],
    sources: [
      "Stops follow Genesis 28–46 in the order of the text. Peniel and Mizpah of Gilead are not securely identified.",
      "Canaan is small on this map; zoom in to separate the stops around Bethel, Shechem and Hebron.",
    ],
    seas: [{ label: "Mediterranean", x: 12, y: 33 }, { label: "Persian Gulf", x: 79, y: 78 }, { label: "Red Sea", x: 25, y: 86 }],
  },
  {
    view: { k: 1.5, x: 50, y: 32 },
    id: "joshua", title: "Joshua: into the land", short: "Joshua 2–24", person: "joshua", book: "JOS",
    summary: "From the camp at Shittim across the Jordan to Gilgal and Jericho, up into the hill country, north to Hazor, and finally the covenant at Shechem.",
    map: { src: "/art/israel-map.webp", width: 1500, height: 2000 },
    stops: [
      st("shittim", "Shittim", 60.6, 48.3, "approximate", "Joshua 2:1", "From the camp on the plains of Moab Joshua sends two spies to Jericho.", "Probably Tell el-Hammam, east of the Jordan", "right"),
      st("jordan", "The Jordan crossing", 55.4, 47.4, "region", "Joshua 3:14-17", "The priests’ feet touch the water, the river stands up in a heap, and Israel crosses on dry ground.", "Opposite Jericho", "right"),
      st("gilgal", "Gilgal", 54.1, 48.6, "approximate", "Joshua 4:19-24", "Twelve stones from the river are set up as a memorial.", "Between Jericho and the Jordan; site uncertain", "below"),
      st("jericho", "Jericho", 53.1, 47.2, "identified", "Joshua 6:1-20", "Seven days around the walls; on the seventh the wall falls down flat.", "Tell es-Sultan", "left"),
      st("ai", "Ai", 46.3, 45.9, "approximate", "Joshua 8:1-29", "After the defeat because of Achan’s sin, Israel takes Ai by ambush.", "Usually et-Tell, near Bethel", "right"),
      st("ebal", "Mount Ebal", 45.6, 35.2, "identified", "Joshua 8:30-35", "Joshua builds an altar and reads all the words of the law to the people.", "Jebel Eslamiyeh, above Nablus", "left"),
      st("gibeon", "Gibeon", 43.7, 48.1, "identified", "Joshua 10:6-14", "Israel defends Gibeon; the sun stands still over Gibeon.", "el-Jib", "left"),
      st("hazor", "Hazor", 54.7, 10.7, "identified", "Joshua 11:10-13", "The head of the northern kingdoms is taken and burned.", "Tel Hazor", "left"),
      st("shiloh", "Shiloh", 47.0, 41.5, "identified", "Joshua 18:1", "The tent of meeting is set up at Shiloh, and the land is divided.", "Khirbet Seilun", "right"),
      st("shechem", "Shechem", 46.6, 36.8, "identified", "Joshua 24:1-15", "“Choose today whom you will serve. As for me and my house, we will serve the LORD.”", "Tell Balata, near Nablus", "right"),
    ],
    sources: [
      "Stops follow the book of Joshua in the order of the text. The sites of Shittim, Gilgal and Ai are debated.",
      "Stops were placed using modern coordinates scaled from the Sea of Galilee and the north end of the Dead Sea as drawn on the illustration.",
    ],
    seas: [{ label: "Mediterranean Sea", x: 9, y: 30 }, { label: "Dead Sea", x: 54, y: 68 }, { label: "Sea of Galilee", x: 59, y: 18 }],
  },
  {
    view: { k: 2.0, x: 33, y: 55 },
    id: "samson", title: "Samson: among the Philistines", short: "Judges 13–16", person: "samson", book: "JDG",
    summary: "From Zorah in the low hills down to Timnah, Ashkelon and Gaza, up to the rock of Etam, and back to the valley of Sorek and Dagon’s house.",
    map: { src: "/art/israel-map.webp", width: 1500, height: 2000 },
    stops: [
      st("zorah", "Zorah", 36.5, 50.3, "identified", "Judges 13:2-5", "An angel tells Manoah’s wife she will bear a son who will be a Nazirite.", "Tel Tzora", "right"),
      st("timnah", "Timnah", 33.9, 50.6, "approximate", "Judges 14:1-6", "Samson wants a Philistine wife; on the way he tears apart a young lion.", "Probably Tel Batash", "left"),
      st("ashkelon", "Ashkelon", 19.8, 54.1, "identified", "Judges 14:19", "He strikes down thirty men of Ashkelon to pay his wager.", "Tel Ashkelon", "left"),
      st("etam", "Rock of Etam", 43.9, 53.1, "approximate", "Judges 15:8-13", "He lives in a cleft of the rock; the men of Judah bind him and hand him over.", "Location uncertain; perhaps near Bethlehem", "right"),
      st("lehi", "Lehi", 42.4, 54.4, "region", "Judges 15:14-19", "With a donkey’s jawbone he strikes down a thousand men, then God opens a spring.", "Location unknown", "below"),
      st("gaza", "Gaza", 17.5, 59.2, "identified", "Judges 16:1-3", "At midnight he pulls up the city gate, posts and all.", "Gaza", "below"),
      st("hebron", "Hill facing Hebron", 41.4, 58.3, "approximate", "Judges 16:3", "He carries the gate up to the top of the mountain in front of Hebron.", "Near Hebron", "below"),
      st("sorek", "Valley of Sorek", 35.0, 51.4, "region", "Judges 16:4-21", "He loves Delilah, tells her the secret of his hair, and is captured and blinded.", "Nahal Sorek", "below"),
      st("dagon", "Dagon’s house, Gaza", 18.4, 58.0, "approximate", "Judges 16:23-30", "He prays one last time and pulls down the pillars of the house.", "Gaza", "right"),
    ],
    sources: [
      "Stops follow Judges 13–16 in the order of the text. Etam and Lehi are not securely identified.",
      "Stops were placed using modern coordinates scaled from the Sea of Galilee and the north end of the Dead Sea as drawn on the illustration.",
    ],
    seas: [{ label: "Mediterranean Sea", x: 9, y: 30 }, { label: "Dead Sea", x: 54, y: 68 }, { label: "Sea of Galilee", x: 59, y: 18 }],
  },
  {
    view: { k: 1.3, x: 46, y: 44 },
    id: "elijah", title: "Elijah: drought, fire and whirlwind", short: "1 Kings 17 – 2 Kings 2", person: "elijah", book: "1KI",
    summary: "Hidden by the brook Cherith, victorious on Mount Carmel, running before Ahab to Jezreel, fleeing south to Beersheba, and taken up by the Jordan.",
    map: { src: "/art/israel-map.webp", width: 1500, height: 2000 },
    stops: [
      st("cherith", "Brook Cherith", 58.5, 40.0, "region", "1 Kings 17:2-7", "Ravens bring him bread and meat morning and evening, and he drinks from the brook.", "A wadi east of the Jordan; exact site unknown", "right"),
      st("carmel", "Mount Carmel", 38.5, 21.7, "identified", "1 Kings 18:20-39", "Fire falls on the altar: “The LORD, he is God!”", "The Carmel ridge, near Haifa", "left"),
      st("jezreel", "Jezreel", 47.2, 25.3, "identified", "1 Kings 18:44-46", "The hand of the LORD is on him and he runs ahead of Ahab’s chariot to Jezreel.", "Tel Jezreel", "right"),
      st("beersheba", "Beersheba", 32.7, 67.4, "identified", "1 Kings 19:1-8", "Fleeing Jezebel, he leaves his servant and goes a day into the wilderness; an angel feeds him.", "Tel Be’er Sheva", "right"),
      st("jericho", "Jericho", 53.1, 47.2, "identified", "2 Kings 2:4-6", "With Elisha he goes down from Bethel to Jericho.", "Tell es-Sultan", "left"),
      st("jordan", "By the Jordan", 55.6, 47.8, "region", "2 Kings 2:7-11", "He strikes the water with his mantle, they cross on dry ground, and he is taken up in a whirlwind.", "Opposite Jericho", "right"),
    ],
    sources: [
      "Stops follow 1 Kings 17 – 2 Kings 2. Zarephath (north, near Sidon) and Horeb (in Sinai) lie beyond the edges of this map and are not plotted.",
      "Stops were placed using modern coordinates scaled from the Sea of Galilee and the north end of the Dead Sea as drawn on the illustration.",
    ],
    seas: [{ label: "Mediterranean Sea", x: 9, y: 30 }, { label: "Dead Sea", x: 54, y: 68 }, { label: "Sea of Galilee", x: 59, y: 18 }],
  },
  {
    id: "jonah", title: "Jonah: the other way, then Nineveh", short: "Jonah 1–4", person: "jonah", book: "JON",
    summary: "From his home in Galilee down to Joppa and onto a ship heading away from God, into the storm and the fish — and then across the desert to Nineveh.",
    map: { src: "/art/crescent-map.webp", width: 2400, height: 1350 },
    stops: [
      st("gath-hepher", "Gath Hepher", 31.1, 45.3, "identified", "2 Kings 14:25", "Jonah son of Amittai, the prophet from Gath Hepher.", "Khirbet ez-Zurra, near Nazareth", "right"),
      st("joppa", "Joppa", 29.9, 48.9, "identified", "Jonah 1:3", "He goes down to Joppa and pays the fare on a ship going to Tarshish.", "Jaffa, Tel Aviv", "below"),
      st("storm", "The storm at sea", 19.0, 44.0, "region", "Jonah 1:4-17", "A great storm; the sailors throw him overboard and a great fish swallows him.", "The Mediterranean; Tarshish was far to the west", "left"),
      st("nineveh", "Nineveh", 56.4, 25.1, "identified", "Jonah 3:1-10", "“Forty days, and Nineveh will be overthrown!” The whole city repents.", "Opposite Mosul, Iraq", "left"),
      st("booth", "East of the city", 58.0, 26.4, "region", "Jonah 4:5-11", "He sits in a booth to see what will happen; God gives and takes away a vine.", "Outside Nineveh", "right"),
    ],
    sources: [
      "Stops follow Jonah 1–4. Where the fish put Jonah on dry land is not stated, so no stop is drawn for it.",
      "Gath Hepher comes from 2 Kings 14:25, which places Jonah in the reign of Jeroboam II.",
    ],
    seas: [{ label: "Mediterranean", x: 12, y: 33 }, { label: "Persian Gulf", x: 79, y: 78 }, { label: "Red Sea", x: 25, y: 86 }],
  },
  {
    id: "peter", title: "Peter: from Galilee to Caesarea", short: "Gospels – Acts 10", person: "peter", book: "ACT",
    summary: "A fisherman from Bethsaida, called at Capernaum, confessing Christ at Caesarea Philippi, preaching in Jerusalem, and opening the door to the Gentiles at Caesarea.",
    map: { src: "/art/israel-map.webp", width: 1500, height: 2000 },
    stops: [
      st("bethsaida", "Bethsaida", 57.2, 14.1, "approximate", "John 1:40-44", "Andrew brings his brother Simon to Jesus, who names him Cephas.", "et-Tell or el-Araj, north of the lake", "right"),
      st("capernaum", "Capernaum", 54.6, 15.3, "identified", "Mark 1:16-31", "Called from the nets; Jesus heals Simon’s mother-in-law in his house.", "Kfar Nahum", "left"),
      st("caesarea-philippi", "Caesarea Philippi", 58.7, 3.6, "identified", "Matthew 16:13-19", "“You are the Christ, the Son of the living God.”", "Banias, at the foot of Mount Hermon", "left"),
      st("jerusalem", "Jerusalem", 45.7, 50.3, "identified", "Acts 2:14-41", "At Pentecost he preaches and about three thousand are baptized.", "Jerusalem", "right"),
      st("samaria", "Samaria", 42.8, 34.4, "identified", "Acts 8:14-17", "With John he prays for the new believers to receive the Holy Spirit.", "Sebastia", "left"),
      st("lydda", "Lydda", 32.7, 44.8, "identified", "Acts 9:32-35", "Aeneas, paralysed for eight years, is healed.", "Lod", "right"),
      st("joppa", "Joppa", 24.5, 41.6, "identified", "Acts 9:36-10:16", "Tabitha is raised; on the roof he sees the vision of the sheet.", "Jaffa, Tel Aviv", "left"),
      st("caesarea", "Caesarea", 29.5, 27.2, "identified", "Acts 10:24-48", "In Cornelius’ house the Holy Spirit falls on Gentiles who hear the word.", "Caesarea Maritima", "right"),
    ],
    sources: [
      "Stops follow Peter’s story from the Gospels into Acts 10. The site of Bethsaida is debated.",
      "Stops were placed using modern coordinates scaled from the Sea of Galilee and the north end of the Dead Sea as drawn on the illustration.",
    ],
    seas: [{ label: "Mediterranean Sea", x: 9, y: 30 }, { label: "Dead Sea", x: 54, y: 68 }, { label: "Sea of Galilee", x: 59, y: 18 }],
  },
  {
    view: { k: 2.2, x: 54, y: 52 },
    id: "ruth", title: "Ruth & Naomi: from Moab to Bethlehem", short: "Ruth 1–4", person: "ruth", book: "RUT",
    summary: "A family leaves Bethlehem in a famine for the fields of Moab. Years later two widows walk back, and a Moabite gleans in the field of Boaz.",
    map: { src: "/art/israel-map.webp", width: 1500, height: 2000 },
    stops: [
      st("bethlehem", "Bethlehem", 44.6, 52.6, "identified", "Ruth 1:1-2", "A famine sends Elimelech, Naomi and their two sons out of Bethlehem Judah. Years later Naomi and Ruth return here at the start of the barley harvest (1:19-22), and at its gate Boaz redeems the land (4:1-12).", "Bethlehem", "left"),
      st("moab", "The country of Moab", 66.8, 57.6, "region", "Ruth 1:3-5", "Elimelech dies; his sons marry Orpah and Ruth; after about ten years both sons die too.", "The plateau east of the Dead Sea, in Jordan", "right"),
      st("road", "The road back to Judah", 57.0, 48.3, "region", "Ruth 1:6-18", "On the road Naomi urges her daughters-in-law to go home. Orpah kisses her; Ruth clings to her: “Where you go, I will go.”", "Probably crossing the Jordan near Jericho", "right"),
      st("field", "Boaz’s field", 47.3, 54.1, "approximate", "Ruth 2:1-23", "Ruth happens to glean in the field of Boaz, who tells her to stay close to his young women and leaves extra grain for her.", "Fields east of Bethlehem; the exact field is unknown", "right"),
      st("threshing-floor", "The threshing floor", 43.1, 50.5, "approximate", "Ruth 3:1-15", "At Naomi’s word Ruth goes down at night to the threshing floor and asks Boaz to spread his wing over her; he promises to act as redeemer.", "Near Bethlehem; the site is unknown", "left"),
    ],
    sources: ["Stops follow Ruth 1–4. The book names Bethlehem and “the country of Moab”; the route home is not described and is shown here only as likely.", ISRAEL_NOTE],
    seas: [{ label: "Mediterranean Sea", x: 9, y: 30 }, { label: "Dead Sea", x: 54, y: 68 }, { label: "Sea of Galilee", x: 59, y: 18 }],
  },
  {
    view: { k: 1.6, x: 48, y: 36 },
    id: "elisha", title: "Elisha: the prophet with the mantle", short: "1 Kings 19 – 2 Kings 6", person: "elisha", book: "2KI",
    summary: "Called from the plough, Elisha receives Elijah’s mantle at the Jordan, then travels the land: Jericho, Bethel, Carmel, Shunem, Samaria and Dothan.",
    map: { src: "/art/israel-map.webp", width: 1500, height: 2000 },
    stops: [
      st("abel-meholah", "Abel Meholah", 55.7, 32.0, "region", "1 Kings 19:19-21", "Elijah throws his mantle over Elisha as he ploughs with twelve yoke of oxen; Elisha leaves everything to follow him.", "In the Jordan valley; exact site uncertain", "right"),
      st("jordan", "The Jordan", 56.4, 48.6, "region", "2 Kings 2:9-14", "Elijah is taken up; Elisha takes the mantle, strikes the water and crosses back on dry ground.", "Opposite Jericho", "right"),
      st("jericho", "Jericho", 53.1, 47.2, "identified", "2 Kings 2:19-22", "He throws salt into the bad spring and the water is healed.", "Tell es-Sultan", "left"),
      st("bethel", "Bethel", 44.8, 45.4, "approximate", "2 Kings 2:23-25", "On the road up to Bethel youths jeer at him: “Go up, you baldy!”", "Near Beitin", "left"),
      st("carmel", "Mount Carmel", 38.5, 21.7, "identified", "2 Kings 4:25-27", "The Shunammite woman rides to find him here after her son dies.", "The Carmel ridge, near Haifa", "right"),
      st("shunem", "Shunem", 47.1, 23.7, "identified", "2 Kings 4:8-37", "A woman builds him a room on her roof; he promises her a son and later raises the boy to life.", "Sulam, near Afula", "right"),
      st("samaria", "Samaria", 42.8, 34.4, "identified", "2 Kings 5:1-14", "Naaman comes to Elisha’s door and is told to wash seven times in the Jordan.", "Sebastia", "left"),
      st("dothan", "Dothan", 44.3, 29.8, "identified", "2 Kings 6:13-17", "Surrounded by Aram’s army, his servant’s eyes are opened to horses and chariots of fire.", "Tel Dothan", "right"),
    ],
    sources: ["Stops follow 1 Kings 19:19 – 2 Kings 6:17 in the order of the text. Abel Meholah’s location is uncertain.", ISRAEL_NOTE],
    seas: [{ label: "Mediterranean Sea", x: 9, y: 30 }, { label: "Dead Sea", x: 54, y: 68 }, { label: "Sea of Galilee", x: 59, y: 18 }],
  },
];
const ORDER = ["abraham", "jacob", "exodus", "joshua", "samson", "ruth", "david", "elijah", "elisha", "jonah", "peter", "acts16"];
JOURNEYS.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
export const getJourney = (id: string) => JOURNEYS.find((j) => j.id === id);
