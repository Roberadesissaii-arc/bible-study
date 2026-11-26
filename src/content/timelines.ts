// Timelines in story order. Like the Hebrews 11 sequence, these follow the order of the biblical narrative;
// no dates are asserted. `people` are characters with pages, shown as portraits.
import { R } from "@/lib/refs";
import { HEB11_TIMELINE, type TimelineEntry } from "./atlas";
import { CHARACTERS } from "./characters";

export interface TLEntry extends TimelineEntry { people?: string[]; image?: string }
export interface Timeline { id: string; title: string; heading: string; blurb: string; cover: string; entries: TLEntry[] }

const e = (id: string, who: string, what: string, ref: string, people?: string[], story?: string): TLEntry => ({ id, who, what, ref: R(ref), people, story: story ? R(story) : undefined });

// Hebrews 11 keeps its own data; portraits come from each character’s `heb11` link.
const heb11People: Record<string, string[]> = { t17: ["abraham"] };
for (const c of CHARACTERS) if (c.heb11) (heb11People[c.heb11] ??= []).push(c.id);

export const TIMELINES: Timeline[] = [
  {
    id: "story", title: "The big story", heading: "The whole Bible, from creation to new creation", cover: "adam",
    blurb: "Twenty-one turning points in the order the Bible tells them.",
    entries: [
      e("s1", "Creation", "In the beginning, God created the heavens and the earth.", "Genesis 1:1-5"),
      e("s2", "The fall", "The serpent, the fruit and the hiding.", "Genesis 3:1-13", ["adam", "eve"]),
      e("s3", "The flood", "Noah, his family and the animals in the ship.", "Genesis 7:1-12", ["noah"]),
      e("s4", "Babel", "One language, a tower, and the scattering of the nations.", "Genesis 11:1-9", ["nimrod"]),
      e("s5", "Abraham called", "“Go… to the land that I will show you.”", "Genesis 12:1-4", ["abraham", "sarah"]),
      e("s6", "Jacob’s family to Egypt", "Seventy souls go down to Joseph in Egypt.", "Genesis 46:1-7", ["jacob", "joseph"]),
      e("s7", "The exodus", "Through the sea on dry ground.", "Exodus 14:21-31", ["moses", "aaron", "miriam"]),
      e("s8", "The covenant at Sinai", "“You shall be my own possession.”", "Exodus 19:3-8", ["moses"]),
      e("s9", "Into the land", "The Jordan stops and Israel crosses.", "Joshua 3:14-17", ["joshua", "rahab"]),
      e("s10", "The judges", "The LORD raises up judges, and the people turn away again.", "Judges 2:16-19", ["deborah", "gideon", "samson"]),
      e("s11", "A king after God’s heart", "The promise of a house and a throne for David’s son.", "2 Samuel 7:8-16", ["david", "samuel"]),
      e("s12", "The temple", "The glory of the LORD fills the house Solomon built.", "1 Kings 8:6-11", ["solomon"]),
      e("s13", "The kingdom divided", "Ten tribes break away from Rehoboam.", "1 Kings 12:16-20"),
      e("s14", "The prophets", "“Here I am. Send me!”", "Isaiah 6:1-8", ["isaiah", "elijah", "elisha"]),
      e("s15", "Exile", "Jerusalem burns and the people are carried to Babylon.", "2 Kings 25:8-12", ["daniel"]),
      e("s16", "Return", "Cyrus lets the exiles go home to rebuild.", "Ezra 1:1-4", ["esther"]),
      e("s17", "Jesus is born", "Laid in a feeding trough in Bethlehem.", "Luke 2:1-7", ["mary"]),
      e("s18", "The cross and the empty tomb", "“He isn’t here, but is risen.”", "Luke 24:1-7", ["mary-magdalene", "peter"]),
      e("s19", "The church is born", "The Spirit comes at Pentecost.", "Acts 2:1-4", ["peter", "john"]),
      e("s20", "To the nations", "Barnabas and Saul are sent out.", "Acts 13:1-3", ["paul"]),
      e("s21", "All things new", "A new heaven and a new earth.", "Revelation 21:1-5", ["john"]),
    ],
  },
  {
    id: "patriarchs", title: "The patriarchs", heading: "Four generations of promise, Genesis 12–50", cover: "abraham",
    blurb: "From the call of Abraham to Joseph forgiving his brothers.",
    entries: [
      e("p1", "Abram called", "He leaves Haran for a land God will show him.", "Genesis 12:1-4", ["abraham", "sarah"]),
      e("p2", "The covenant", "Count the stars: “So will your offspring be.”", "Genesis 15:1-6", ["abraham"]),
      e("p3", "Hagar and Ishmael", "The God who sees.", "Genesis 16:7-15", ["hagar", "ishmael"]),
      e("p4", "Isaac is born", "“God has made me laugh.”", "Genesis 21:1-7", ["sarah", "isaac"]),
      e("p5", "The mountain of Moriah", "“God will provide himself the lamb.”", "Genesis 22:6-14", ["abraham", "isaac"]),
      e("p6", "Rebekah", "Isaac takes Rebekah as his wife and is comforted.", "Genesis 24:62-67", ["rebekah", "isaac"]),
      e("p7", "Twins", "Esau sells his birthright for stew.", "Genesis 25:24-34", ["esau", "jacob"]),
      e("p8", "The stolen blessing", "Jacob deceives his blind father.", "Genesis 27:30-36", ["jacob", "esau", "isaac"]),
      e("p9", "Jacob’s ladder", "A stairway to heaven at Bethel.", "Genesis 28:10-17", ["jacob"]),
      e("p10", "Leah and Rachel", "Seven years, and then seven more.", "Genesis 29:16-28", ["leah", "rachel"]),
      e("p11", "Wrestling at Peniel", "Jacob is renamed Israel.", "Genesis 32:24-30", ["jacob"]),
      e("p12", "Brothers reconciled", "Esau runs to meet him.", "Genesis 33:1-4", ["esau", "jacob"]),
      e("p13", "Joseph’s coat", "The favourite son and his brothers’ hatred.", "Genesis 37:2-4", ["joseph"]),
      e("p14", "Sold into Egypt", "Twenty pieces of silver.", "Genesis 37:23-28", ["joseph", "reuben", "judah"]),
      e("p15", "Over all Egypt", "Pharaoh sets Joseph over the land.", "Genesis 41:39-44", ["joseph", "asenath"]),
      e("p16", "“I am Joseph”", "He makes himself known to his brothers.", "Genesis 45:1-8", ["joseph", "benjamin"]),
      e("p17", "You meant evil, God meant good", "Joseph forgives his brothers.", "Genesis 50:15-21", ["joseph"]),
    ],
  },
  {
    id: "kings", title: "The kings", heading: "From Samuel to the exile", cover: "david",
    blurb: "The rise and fall of the kingdom, and the prophets who spoke into it.",
    entries: [
      e("k1", "Hannah’s son", "Samuel hears the LORD call his name.", "1 Samuel 3:1-10", ["hannah", "samuel"]),
      e("k2", "Saul anointed", "Samuel pours oil on Saul’s head.", "1 Samuel 10:1", ["samuel", "saul"]),
      e("k3", "David anointed", "The youngest son, out with the sheep.", "1 Samuel 16:11-13", ["samuel", "david"]),
      e("k4", "David and Goliath", "“The battle is the LORD’s.”", "1 Samuel 17:45-50", ["david", "goliath"]),
      e("k5", "King of all Israel", "The tribes come to David at Hebron.", "2 Samuel 5:1-5", ["david"]),
      e("k6", "The ark comes to Jerusalem", "David dances before the LORD.", "2 Samuel 6:12-16", ["david", "michal"]),
      e("k7", "Bathsheba", "The king’s great sin.", "2 Samuel 11:2-5", ["david", "bathsheba"]),
      e("k8", "Absalom’s revolt", "A son proclaims himself king.", "2 Samuel 15:10-14", ["absalom", "david"]),
      e("k9", "Solomon crowned", "“Long live King Solomon!”", "1 Kings 1:38-40", ["solomon", "bathsheba"]),
      e("k10", "A wise and understanding heart", "Solomon asks for wisdom.", "1 Kings 3:5-12", ["solomon"]),
      e("k11", "The kingdom divided", "Israel in the north, Judah in the south.", "1 Kings 12:16-20"),
      e("k12", "Fire on Carmel", "“The LORD, he is God!”", "1 Kings 18:36-39", ["elijah"]),
      e("k13", "The mantle passes", "Elisha receives a double portion.", "2 Kings 2:9-14", ["elijah", "elisha"]),
      e("k14", "Jonah in Nineveh", "A whole city repents.", "Jonah 3:1-5", ["jonah"]),
      e("k15", "Isaiah’s vision", "Holy, holy, holy.", "Isaiah 6:1-8", ["isaiah"]),
      e("k16", "Jerusalem falls", "The temple is burned.", "2 Kings 25:8-12"),
      e("k17", "Daniel in Babylon", "Taken to serve in the king’s palace.", "Daniel 1:1-6", ["daniel", "nebuchadnezzar"]),
      e("k18", "For such a time", "Esther risks her life for her people.", "Esther 4:12-16", ["esther"]),
    ],
  },
  {
    id: "jesus", title: "The life of Jesus", heading: "From the angel’s announcement to the ascension", cover: "mary",
    blurb: "Seventeen scenes from the Gospels and Acts 1.",
    entries: [
      e("j1", "The announcement", "Gabriel comes to Mary in Nazareth.", "Luke 1:26-38", ["mary"]),
      e("j2", "Born in Bethlehem", "No room in the lodging.", "Luke 2:1-7", ["mary"]),
      e("j3", "Baptised", "“This is my beloved Son.”", "Matthew 3:13-17", ["john-baptist"]),
      e("j4", "Fishers of men", "Four fishermen leave their nets.", "Mark 1:16-20", ["peter", "andrew", "james", "john"]),
      e("j5", "Follow me", "Matthew leaves the tax office.", "Matthew 9:9", ["matthew"]),
      e("j6", "The Sermon on the Mount", "Blessed are the poor in spirit.", "Matthew 5:1-12"),
      e("j7", "Five thousand fed", "Five loaves and two fish.", "John 6:5-13", ["philip", "andrew"]),
      e("j8", "“You are the Christ”", "Peter’s confession.", "Matthew 16:13-17", ["peter"]),
      e("j9", "Transfigured", "On the mountain with Moses and Elijah.", "Mark 9:2-8", ["peter", "james", "john"]),
      e("j10", "Lazarus raised", "“Lazarus, come out!”", "John 11:38-44", ["lazarus", "martha"]),
      e("j11", "Into Jerusalem", "Hosanna!", "Mark 11:7-10"),
      e("j12", "The last supper", "Bread and cup: “Do this in memory of me.”", "Luke 22:14-20", ["john"]),
      e("j13", "Betrayed", "A kiss in the garden.", "Matthew 26:47-50", ["judas"]),
      e("j14", "Crucified", "“Father, into your hands I commit my spirit!”", "Luke 23:33-46"),
      e("j15", "Risen", "Mary Magdalene meets him in the garden.", "John 20:11-18", ["mary-magdalene"]),
      e("j16", "My Lord and my God", "Thomas sees the wounds.", "John 20:24-29", ["thomas"]),
      e("j17", "Taken up", "“You will be witnesses… to the uttermost parts of the earth.”", "Acts 1:6-11", ["peter"]),
    ],
  },
  {
    id: "church", title: "The early church", heading: "Acts, from Pentecost to Rome", cover: "paul",
    blurb: "How the message spread from Jerusalem to the capital of the empire.",
    entries: [
      e("c1", "Pentecost", "Tongues like fire.", "Acts 2:1-4", ["peter"]),
      e("c2", "Three thousand", "Devoted to the apostles’ teaching and to prayer.", "Acts 2:41-47"),
      e("c3", "At the Beautiful Gate", "“In the name of Jesus Christ of Nazareth, get up and walk!”", "Acts 3:1-10", ["peter", "john"]),
      e("c4", "Stephen", "The first martyr sees heaven opened.", "Acts 7:54-60"),
      e("c5", "On the Gaza road", "Philip and the Ethiopian official.", "Acts 8:26-39"),
      e("c6", "On the Damascus road", "Saul meets the risen Jesus.", "Acts 9:1-9", ["paul"]),
      e("c7", "Cornelius", "The Spirit falls on the Gentiles.", "Acts 10:34-48", ["peter"]),
      e("c8", "James killed", "Herod puts James to the sword.", "Acts 12:1-2", ["james"]),
      e("c9", "Sent out", "Barnabas and Saul set apart.", "Acts 13:1-3", ["paul"]),
      e("c10", "The council at Jerusalem", "Saved by grace, Jew and Gentile alike.", "Acts 15:6-11", ["peter"]),
      e("c11", "Philippi", "Lydia’s heart is opened.", "Acts 16:11-15", ["paul"]),
      e("c12", "Athens", "Paul at the Areopagus.", "Acts 17:22-31", ["paul"]),
      e("c13", "Ephesus", "Two years teaching, and all Asia hears.", "Acts 19:8-10", ["paul"]),
      e("c14", "Arrested", "A riot in the temple.", "Acts 21:30-33", ["paul"]),
      e("c15", "Rome", "Preaching the Kingdom, without hindrance.", "Acts 28:16-31", ["paul"]),
    ],
  },
  {
    id: "heb11", title: "Hebrews 11", heading: "Hebrews 11, in the order the chapter tells it", cover: "abel",
    blurb: "The roll call of faith, linked to each story.",
    entries: HEB11_TIMELINE.map((x) => ({ ...x, people: heb11People[x.id] })),
  },
];
// events with no person to show get a painted picture of the event (scripts/paint-missing.mjs)
const EVENT_PICTURES: Record<string, string> = {
  s1: "creation", s13: "kingdom-divided", k11: "kingdom-divided", k16: "jerusalem-falls", j6: "sermon-on-the-mount", j11: "into-jerusalem",
  j14: "crucified", c2: "three-thousand", c4: "stephen", c5: "gaza-road", t3: "creation", t5: "enoch", t13: "patriarchs", t29: "red-sea", t39: "all-of-them",
};
for (const t of TIMELINES) t.entries = t.entries.map((x) => (!x.people?.length && EVENT_PICTURES[x.id] ? { ...x, image: EVENT_PICTURES[x.id] } : x));
/** An event's picture: `/timeline/<name>.webp` (or the small one). */
export const eventPicture = (name: string, size: "thumb" | "full" = "thumb") => `/timeline/${size === "thumb" ? "thumb/" : ""}${name}.webp`;
export const getTimeline = (id: string) => TIMELINES.find((t) => t.id === id);
