// Family trees. Every link (parent → child, marriage, kinship) cites the passage that states it.
// People with a page use their character id; everyone else is a light "other" entry (id starts with "x-").
// A child link marked `gap` means "descended from, generations later" (the passage gives the line between).
import { R, type Ref } from "@/lib/refs";
import { getCharacter } from "./characters";

export interface Other { id: string; name: string; note?: string; label?: boolean }
export interface ChildLink { child: string; father?: string; mother?: string; ref: Ref; gap?: boolean }
export interface Marriage { a: string; b: string; ref: Ref; note?: string }
export interface Kin { a: string; b: string; ref: Ref; label: string }
export interface Continue { from: string; tree: string; person?: string; label: string; ref: Ref }
export interface FamilyTree { id: string; title: string; blurb: string; roots: string[] }

const o = (id: string, name: string, note?: string, label = false): Other => ({ id, name, note, label });
export const OTHERS: Other[] = [
  o("x-seth", "Seth", "Third son of Adam and Eve"),
  o("x-beeri", "Beeri", "Father of Hosea"),
  o("x-diblaim", "Diblaim", "Father of Gomer"),
  o("x-lamech", "Lamech", "Father of Noah"),
  o("x-noahs-wife", "Noah’s wife", "Not named in Scripture"),
  o("x-shem", "Shem"), o("x-ham", "Ham"), o("x-japheth", "Japheth"),
  o("x-terah", "Terah", "Father of Abraham"),
  o("x-keturah-sons", "Six sons", "Zimran, Jokshan, Medan, Midian, Ishbak and Shuah"),
  o("x-ishmael-sons", "Twelve princes", "Nebaioth, Kedar and ten more"),
  o("x-bethuel", "Bethuel", "Father of Rebekah"),
  o("x-laban", "Laban", "Father of Leah and Rachel"),
  o("x-shuas-daughter", "Shua’s daughter", "Not named; a Canaanite woman"),
  o("x-er-onan-shelah", "Er, Onan, Shelah", "Sons of Judah"),
  o("x-tamar-gen38", "Tamar", "Judah’s daughter-in-law (Genesis 38)"),
  o("x-perez", "Perez", "Ancestor of David"),
  o("x-zerah", "Zerah", "Twin of Perez"),
  o("x-amram", "Amram", "Of the tribe of Levi"),
  o("x-jochebed", "Jochebed", "Mother of Moses"),
  o("x-elisheba", "Elisheba", "Wife of Aaron"),
  o("x-aaron-sons", "Four sons", "Nadab, Abihu, Eleazar, Ithamar"),
  o("x-gershom", "Gershom", "Elder son of Moses"),
  o("x-eliezer", "Eliezer", "Younger son of Moses"),
  o("x-kish", "Kish", "A Benjamite of Gibeah"),
  o("x-ahinoam-saul", "Ahinoam", "Daughter of Ahimaaz; wife of Saul"),
  o("x-jonathan", "Jonathan", "Saul’s son; David’s friend"),
  o("x-merab", "Merab", "Saul’s elder daughter"),
  o("x-jesse", "Jesse", "Of Bethlehem; grandson of Ruth and Boaz"),
  o("x-chileab", "Chileab", "Son of David and Abigail"),
  o("x-shephatiah", "Shephatiah", "Son of David and Abital"),
  o("x-ithream", "Ithream", "Son of David and Eglah"),
  o("x-naamah", "Naamah", "An Ammonite; mother of Rehoboam"),
  o("x-rehoboam", "Rehoboam", "King after Solomon"),
  o("x-talmai", "Talmai", "King of Geshur"),
  o("x-eliam", "Eliam", "Father of Bathsheba"),
  o("x-uriah", "Uriah", "The Hittite; Bathsheba’s first husband"),
  o("x-nabal", "Nabal", "Abigail’s first husband"),
  o("x-paltiel", "Paltiel", "Michal’s second husband"),
  o("x-zechariah", "Zechariah", "A priest"),
  o("x-elizabeth", "Elizabeth", "Relative of Mary"),
  o("x-joseph-nazareth", "Joseph", "Of Nazareth; a carpenter"),
  o("x-jesus", "Jesus", "Son of Mary"),
  o("x-bethany", "At Bethany", "Parents not named", true),
  o("x-mary-bethany", "Mary of Bethany", "Sister of Martha and Lazarus"),
  o("x-john-father", "Jonah", "Also called John; a fisherman’s father"),
  o("x-zebedee", "Zebedee", "A Galilean fisherman"),
  o("x-cush", "Cush", "Son of Ham"),
  o("x-alphaeus", "Alphaeus", "Father of Levi (Matthew)"),
  o("x-job-children", "Ten children", "Seven sons and three daughters"),
  o("x-manoah", "Manoah", "Of the tribe of Dan"),
  o("x-manoahs-wife", "Manoah’s wife", "Not named in Scripture"),
  o("x-nun", "Nun", "Of the tribe of Ephraim"),
  o("x-beor", "Beor", "Father of Balaam"),
  o("x-lappidoth", "Lappidoth", "Husband of Deborah"),
  o("x-amoz", "Amoz", "Father of Isaiah"),
  o("x-amittai", "Amittai", "Father of Jonah"),
  o("x-abihail", "Abihail", "Father of Esther"),
  o("x-mordecai", "Mordecai", "Esther’s cousin, who raised her"),
  o("x-reuel", "Reuel", "Also called Jethro; priest of Midian"),
  o("x-salmon", "Salmon", "Father of Boaz"),
  o("x-obed", "Obed", "Son of Ruth and Boaz"),
  o("x-elimelech", "Elimelech", "Naomi’s husband"),
  o("x-mahlon", "Mahlon", "Naomi’s son; Ruth’s first husband"),
  o("x-chilion", "Chilion", "Naomi’s younger son"),
  o("x-elkanah", "Elkanah", "Of Ramah; husband of Hannah"),
  o("x-samuel-sons", "Joel and Abijah", "Samuel’s sons, judges at Beersheba"),
  o("x-joash", "Joash", "The Abiezrite of Ophrah"),
  o("x-shaphat", "Shaphat", "Of Abel Meholah"),
];

const kid = (child: string, father: string | undefined, mother: string | undefined, ref: string, gap = false): ChildLink => ({ child, father, mother, ref: R(ref), gap });
export const CHILDREN: ChildLink[] = [
  kid("cain", "adam", "eve", "Genesis 4:1"),
  kid("abel", "adam", "eve", "Genesis 4:2"),
  kid("x-seth", "adam", "eve", "Genesis 4:25"),
  kid("x-lamech", "x-seth", undefined, "Genesis 5:6-28", true),
  kid("noah", "x-lamech", undefined, "Genesis 5:28-29"),
  kid("x-shem", "noah", "x-noahs-wife", "Genesis 5:32"),
  kid("x-ham", "noah", "x-noahs-wife", "Genesis 5:32"),
  kid("x-japheth", "noah", "x-noahs-wife", "Genesis 5:32"),
  kid("abraham", "x-terah", undefined, "Genesis 11:26-27"),
  kid("isaac", "abraham", "sarah", "Genesis 21:1-3"),
  kid("ishmael", "abraham", "hagar", "Genesis 16:15"),
  kid("x-keturah-sons", "abraham", "keturah", "Genesis 25:1-2"),
  kid("x-ishmael-sons", "ishmael", undefined, "Genesis 25:13-16"),
  kid("rebekah", "x-bethuel", undefined, "Genesis 24:15"),
  kid("esau", "isaac", "rebekah", "Genesis 25:24-26"),
  kid("jacob", "isaac", "rebekah", "Genesis 25:24-26"),
  kid("leah", "x-laban", undefined, "Genesis 29:16"),
  kid("rachel", "x-laban", undefined, "Genesis 29:16"),
  kid("reuben", "jacob", "leah", "Genesis 29:32"),
  kid("simeon", "jacob", "leah", "Genesis 29:33"),
  kid("levi", "jacob", "leah", "Genesis 29:34"),
  kid("judah", "jacob", "leah", "Genesis 29:35"),
  kid("issachar", "jacob", "leah", "Genesis 30:17-18"),
  kid("zebulun", "jacob", "leah", "Genesis 30:19-20"),
  kid("dinah", "jacob", "leah", "Genesis 30:21"),
  kid("gad", "jacob", "zilpah", "Genesis 30:10-11"),
  kid("asher", "jacob", "zilpah", "Genesis 30:12-13"),
  kid("dan", "jacob", "bilhah", "Genesis 30:5-6"),
  kid("naphtali", "jacob", "bilhah", "Genesis 30:7-8"),
  kid("joseph", "jacob", "rachel", "Genesis 30:22-24"),
  kid("benjamin", "jacob", "rachel", "Genesis 35:16-18"),
  kid("x-er-onan-shelah", "judah", "x-shuas-daughter", "Genesis 38:2-5"),
  kid("x-perez", "judah", "x-tamar-gen38", "Genesis 38:27-30"),
  kid("x-zerah", "judah", "x-tamar-gen38", "Genesis 38:27-30"),
  kid("manasseh", "joseph", "asenath", "Genesis 41:50-51"),
  kid("ephraim", "joseph", "asenath", "Genesis 41:52"),
  kid("aaron", "x-amram", "x-jochebed", "Exodus 6:20"),
  kid("miriam", "x-amram", "x-jochebed", "Numbers 26:59"),
  kid("moses", "x-amram", "x-jochebed", "Exodus 6:20"),
  kid("x-aaron-sons", "aaron", "x-elisheba", "Exodus 6:23"),
  kid("x-gershom", "moses", "zipporah", "Exodus 2:22"),
  kid("x-eliezer", "moses", "zipporah", "Exodus 18:3-4"),
  kid("saul", "x-kish", undefined, "1 Samuel 9:1-2"),
  kid("x-jonathan", "saul", "x-ahinoam-saul", "1 Samuel 14:49-50"),
  kid("x-merab", "saul", "x-ahinoam-saul", "1 Samuel 14:49-50"),
  kid("michal", "saul", "x-ahinoam-saul", "1 Samuel 14:49-50"),
  kid("boaz", "x-salmon", "rahab", "Matthew 1:5"),
  kid("x-obed", "boaz", "ruth", "Ruth 4:13-17"),
  kid("x-jesse", "x-obed", undefined, "Ruth 4:17"),
  kid("david", "x-jesse", undefined, "1 Samuel 16:10-13"),
  kid("x-mahlon", "x-elimelech", "naomi", "Ruth 1:2"),
  kid("x-chilion", "x-elimelech", "naomi", "Ruth 1:2"),
  kid("samuel", "x-elkanah", "hannah", "1 Samuel 1:19-20"),
  kid("x-samuel-sons", "samuel", undefined, "1 Samuel 8:1-2"),
  kid("gideon", "x-joash", undefined, "Judges 6:11"),
  kid("elisha", "x-shaphat", undefined, "1 Kings 19:19"),
  // Hosea’s family: Hosea 1:3 says Gomer "bore him a son"; for the next two, 1:6 and 1:8 only say "she bore", but Hosea
  // names them at the LORD’s word and they belong to his household, so (as in most family trees) both are drawn as his
  kid("hosea", "x-beeri", undefined, "Hosea 1:1"),
  kid("gomer", "x-diblaim", undefined, "Hosea 1:3"),
  kid("jezreel", "hosea", "gomer", "Hosea 1:3-4"),
  kid("lo-ruhamah", "hosea", "gomer", "Hosea 1:6"),
  kid("lo-ammi", "hosea", "gomer", "Hosea 1:8-9"),
  kid("zipporah", "x-reuel", undefined, "Exodus 2:16-21"),
  kid("amnon", "david", "ahinoam", "2 Samuel 3:2"),
  kid("x-chileab", "david", "abigail", "2 Samuel 3:3"),
  kid("absalom", "david", "maacah", "2 Samuel 3:3"),
  kid("tamar", "david", "maacah", "2 Samuel 13:1"),
  kid("adonijah", "david", "haggith", "2 Samuel 3:4"),
  kid("x-shephatiah", "david", "abital", "2 Samuel 3:4"),
  kid("x-ithream", "david", "eglah", "2 Samuel 3:5"),
  kid("solomon", "david", "bathsheba", "2 Samuel 12:24"),
  kid("x-rehoboam", "solomon", "x-naamah", "1 Kings 14:21"),
  kid("maacah", "x-talmai", undefined, "2 Samuel 3:3"),
  kid("bathsheba", "x-eliam", undefined, "2 Samuel 11:3"),
  kid("john-baptist", "x-zechariah", "x-elizabeth", "Luke 1:57-63"),
  kid("x-jesus", "x-joseph-nazareth", "mary", "Luke 2:4-7"),
  kid("martha", "x-bethany", undefined, "John 11:1-5"),
  kid("x-mary-bethany", "x-bethany", undefined, "John 11:1-5"),
  kid("lazarus", "x-bethany", undefined, "John 11:1-5"),
  kid("peter", "x-john-father", undefined, "John 1:40-42"),
  kid("andrew", "x-john-father", undefined, "John 1:40-42"),
  kid("matthew", "x-alphaeus", undefined, "Mark 2:14"),
  kid("james", "x-zebedee", undefined, "Matthew 4:21"),
  kid("john", "x-zebedee", undefined, "Matthew 4:21"),
  kid("x-cush", "x-ham", undefined, "Genesis 10:6"),
  kid("nimrod", "x-cush", undefined, "Genesis 10:8"),
  kid("x-job-children", "job", "jobs-wife", "Job 1:2"),
  kid("samson", "x-manoah", "x-manoahs-wife", "Judges 13:2-24"),
  kid("joshua", "x-nun", undefined, "Joshua 1:1"),
  kid("balaam", "x-beor", undefined, "Numbers 22:5"),
  kid("isaiah", "x-amoz", undefined, "Isaiah 1:1"),
  kid("jonah", "x-amittai", undefined, "Jonah 1:1"),
  kid("esther", "x-abihail", undefined, "Esther 2:15"),
];

const wed = (a: string, b: string, ref: string, note?: string): Marriage => ({ a, b, ref: R(ref), note });
/** Marriages, in the order each person’s unions are drawn. */
export const MARRIAGES: Marriage[] = [
  wed("adam", "eve", "Genesis 2:22-24"),
  wed("noah", "x-noahs-wife", "Genesis 7:7"),
  wed("abraham", "sarah", "Genesis 11:29"),
  wed("abraham", "hagar", "Genesis 16:3"),
  wed("abraham", "keturah", "Genesis 25:1"),
  wed("isaac", "rebekah", "Genesis 24:67"),
  wed("jacob", "leah", "Genesis 29:23-25"),
  wed("jacob", "zilpah", "Genesis 30:9"),
  wed("jacob", "bilhah", "Genesis 30:4"),
  wed("jacob", "rachel", "Genesis 29:28"),
  wed("judah", "x-shuas-daughter", "Genesis 38:2"),
  wed("judah", "x-tamar-gen38", "Genesis 38:18", "Not a marriage; Genesis 38 tells how the twins were born"),
  wed("joseph", "asenath", "Genesis 41:45"),
  wed("x-amram", "x-jochebed", "Exodus 6:20"),
  wed("aaron", "x-elisheba", "Exodus 6:23"),
  wed("moses", "zipporah", "Exodus 2:21"),
  wed("saul", "x-ahinoam-saul", "1 Samuel 14:50"),
  wed("david", "michal", "1 Samuel 18:27", "She had no child (2 Samuel 6:23)"),
  wed("david", "ahinoam", "1 Samuel 25:43"),
  wed("david", "abigail", "1 Samuel 25:42"),
  wed("david", "maacah", "2 Samuel 3:3"),
  wed("david", "haggith", "2 Samuel 3:4"),
  wed("david", "abital", "2 Samuel 3:4"),
  wed("david", "eglah", "2 Samuel 3:5"),
  wed("david", "bathsheba", "2 Samuel 11:27"),
  wed("solomon", "x-naamah", "1 Kings 14:21"),
  wed("x-salmon", "rahab", "Matthew 1:5"),
  wed("boaz", "ruth", "Ruth 4:13"),
  wed("hosea", "gomer", "Hosea 1:3"),
  wed("x-elimelech", "naomi", "Ruth 1:2"),
  wed("x-mahlon", "ruth", "Ruth 4:10"),
  wed("x-elkanah", "hannah", "1 Samuel 1:1-2"),
  wed("x-nabal", "abigail", "1 Samuel 25:3"),
  wed("x-uriah", "bathsheba", "2 Samuel 11:3"),
  wed("x-paltiel", "michal", "1 Samuel 25:44"),
  wed("x-zechariah", "x-elizabeth", "Luke 1:5"),
  wed("x-joseph-nazareth", "mary", "Matthew 1:24-25"),
  wed("job", "jobs-wife", "Job 2:9"),
  wed("x-manoah", "x-manoahs-wife", "Judges 13:2"),
  wed("x-lappidoth", "deborah", "Judges 4:4"),
];

export const KIN: Kin[] = [
  { a: "x-elizabeth", b: "mary", ref: R("Luke 1:36"), label: "relative" },
  { a: "x-mordecai", b: "esther", ref: R("Esther 2:7"), label: "cousin" },
  { a: "naomi", b: "ruth", ref: R("Ruth 1:22"), label: "mother-in-law" },
  { a: "boaz", b: "naomi", ref: R("Ruth 2:1"), label: "relative of her husband" },
  { a: "esau", b: "jacob", ref: R("Genesis 25:24-26"), label: "twin" },
];

/** Links from a person in one tree to where their line goes on in another. */
export const CONTINUES: Continue[] = [
  { from: "x-shem", tree: "abraham", person: "abraham", label: "Line of Shem → Abraham", ref: R("Genesis 11:10-26") },
  { from: "jacob", tree: "jacob", person: "jacob", label: "Jacob’s twelve sons", ref: R("Genesis 35:22-26") },
  { from: "levi", tree: "moses", person: "moses", label: "Levi → Moses, Aaron, Miriam", ref: R("Exodus 6:16-20") },
  { from: "x-perez", tree: "david", person: "david", label: "Perez → David", ref: R("Ruth 4:18-22") },
  { from: "benjamin", tree: "saul", person: "saul", label: "Benjamin → Saul", ref: R("1 Samuel 9:1-2") },
  { from: "ephraim", tree: "others", person: "joshua", label: "Ephraim → Joshua", ref: R("1 Chronicles 7:20-27") },
  { from: "dan", tree: "others", person: "samson", label: "Dan → Samson", ref: R("Judges 13:2") },
  { from: "michal", tree: "david", person: "michal", label: "Wife of David", ref: R("1 Samuel 18:27") },
  { from: "x-salmon", tree: "jacob", person: "judah", label: "Of the tribe of Judah", ref: R("Ruth 4:18-21") },
  { from: "x-mahlon", tree: "david", person: "ruth", label: "Ruth remarries → Boaz", ref: R("Ruth 4:10-13") },
];

export const FAMILY_TREES: FamilyTree[] = [
  { id: "adam", title: "Adam to Noah", blurb: "The first family, and the line of Seth down to Noah and his three sons.", roots: ["adam"] },
  { id: "abraham", title: "Abraham’s family", blurb: "Three wives, the son of promise, and Isaac’s twin sons.", roots: ["abraham"] },
  { id: "jacob", title: "Jacob and the twelve tribes", blurb: "Four mothers, twelve sons, a daughter, and Joseph’s two sons.", roots: ["jacob"] },
  { id: "moses", title: "Moses, Aaron and Miriam", blurb: "A family of Levi that led Israel out of Egypt.", roots: ["x-amram"] },
  { id: "saul", title: "The house of Saul", blurb: "Israel’s first king and his children.", roots: ["x-kish"] },
  { id: "hosea", title: "Hosea’s family", blurb: "The prophet, his wife Gomer and the three children whose names were God’s message to Israel.", roots: ["x-beeri"] },
  { id: "david", title: "The house of David", blurb: "From Rahab, Ruth and Boaz to David’s wives and children, and the son who built the temple.", roots: ["x-salmon"] },
  { id: "gospels", title: "Families in the Gospels", blurb: "Jesus’ family, John the Baptist’s parents, the household at Bethany, and two pairs of fishermen brothers.", roots: ["x-zechariah", "x-joseph-nazareth", "x-bethany", "x-john-father", "x-zebedee", "x-alphaeus"] },
  { id: "others", title: "More families", blurb: "Naomi’s household, Hannah and Samuel, the judges, the prophets and Job.", roots: ["job", "x-elimelech", "x-elkanah", "x-joash", "x-manoah", "x-nun", "x-lappidoth", "x-beor", "x-shaphat", "x-amoz", "x-amittai", "x-abihail"] },
];

// ---------- lookups ----------
const othersById = new Map(OTHERS.map((x) => [x.id, x]));
export const getOther = (id: string) => othersById.get(id);
export const isPerson = (id: string) => !!getCharacter(id);
/** Family members without a page who have a painted portrait (scripts/paint-missing.mjs), in the same style. */
export const PAINTED = new Set<string>(["x-seth", "x-lamech", "x-shem", "x-noahs-wife", "x-ham", "x-japheth", "x-terah", "x-keturah-sons", "x-ishmael-sons", "x-bethuel", "x-laban", "x-er-onan-shelah", "x-shuas-daughter", "x-perez", "x-tamar-gen38", "x-zerah", "x-amram", "x-jochebed", "x-aaron-sons", "x-elisheba", "x-gershom", "x-eliezer", "x-kish", "x-jonathan", "x-ahinoam-saul", "x-merab", "x-salmon", "x-obed", "x-jesse", "x-mahlon", "x-elimelech", "x-chilion", "x-elkanah", "x-samuel-sons", "x-joash", "x-shaphat", "x-reuel", "x-chileab", "x-shephatiah", "x-ithream", "x-rehoboam", "x-naamah", "x-talmai", "x-eliam", "x-zechariah", "x-elizabeth", "x-jesus", "x-joseph-nazareth", "x-bethany", "x-mary-bethany", "x-john-father", "x-alphaeus", "x-zebedee", "x-cush", "x-job-children", "x-manoah", "x-manoahs-wife", "x-nun", "x-beor", "x-amoz", "x-amittai", "x-abihail", "x-nabal", "x-uriah", "x-paltiel", "x-lappidoth", "x-mordecai"]);
/** A family member's picture: their page portrait, or their painted portrait, or null (initials are shown). */
export const pictureOf = (id: string, size: "thumb" | "full" = "thumb") => (isPerson(id) || PAINTED.has(id) ? (size === "thumb" ? `/people/thumb/${id}.webp` : `/people/${id}.webp`) : null);
export function familyName(id: string): string { return getCharacter(id)?.name ?? othersById.get(id)?.name ?? id; }
export function familyNote(id: string): string | undefined { return getCharacter(id)?.title ?? othersById.get(id)?.note; }
export const getTree = (id: string) => FAMILY_TREES.find((t) => t.id === id);

export const spousesOf = (id: string) => MARRIAGES.filter((m) => m.a === id || m.b === id).map((m) => ({ id: m.a === id ? m.b : m.a, ref: m.ref, note: m.note }));
export const childrenOf = (id: string) => CHILDREN.filter((c) => c.father === id || c.mother === id);
export const parentsOf = (id: string) => CHILDREN.filter((c) => c.child === id);

export interface Relatives { parents: { id: string; ref: Ref; gap?: boolean }[]; spouses: { id: string; ref: Ref; note?: string }[]; children: { id: string; ref: Ref; gap?: boolean }[]; siblings: { id: string; ref: Ref }[]; kin: { id: string; ref: Ref; label: string }[] }
/** Everyone directly related to a person, with the passage for each link. Label nodes (e.g. “At Bethany”) are left out as parents. */
export function relativesOf(id: string): Relatives {
  const ups = parentsOf(id);
  const parents = ups.flatMap((c) => [c.father, c.mother].filter((p): p is string => !!p && !getOther(p)?.label).map((p) => ({ id: p, ref: c.ref, gap: c.gap })));
  const sib = new Map<string, Ref>();
  for (const c of ups) for (const s of CHILDREN) if (s.child !== id && !s.gap && !c.gap && ((c.father && s.father === c.father) || (c.mother && s.mother === c.mother))) sib.set(s.child, s.ref);
  return {
    parents,
    spouses: spousesOf(id),
    children: childrenOf(id).map((c) => ({ id: c.child, ref: c.ref, gap: c.gap })),
    siblings: [...sib].map(([sid, ref]) => ({ id: sid, ref })),
    kin: KIN.filter((k) => k.a === id || k.b === id).map((k) => ({ id: k.a === id ? k.b : k.a, ref: k.ref, label: k.label })),
  };
}
export const hasFamily = (id: string) => { const r = relativesOf(id); return r.parents.length + r.spouses.length + r.children.length + r.siblings.length + r.kin.length > 0; };

// ---------- tree structure ----------
export interface Union { spouse?: string; ref?: Ref; note?: string; children: TNode[] }
export interface TNode { id: string; gap?: boolean; ref?: Ref; unions: Union[] }

/**
 * Builds the drawn tree under a root: each person, their marriages in order, and each marriage’s children.
 * A person whose line goes on in another tree is not expanded here (a link chip points there instead).
 */
export function buildTree(root: string, tree?: string, seen = new Set<string>(), link?: ChildLink, isRoot = true): TNode {
  seen.add(root);
  const stop = !isRoot && CONTINUES.some((c) => c.from === root && c.tree !== tree);
  const kids = stop ? [] : childrenOf(root).filter((c) => !seen.has(c.child));
  const unions: Union[] = [];
  for (const s of stop ? [] : spousesOf(root)) {
    const ch = kids.filter((c) => c.father === s.id || c.mother === s.id);
    // an earlier or later husband (listed first in the marriage) is only drawn under this person if they had children together
    if (ch.length === 0 && MARRIAGES.find((m) => m.a === s.id && m.b === root)) continue;
    seen.add(s.id);
    unions.push({ spouse: s.id, ref: s.ref, note: s.note, children: ch.map((c) => buildTree(c.child, tree, seen, c, false)) });
  }
  const rest = kids.filter((c) => !unions.some((u) => u.spouse === c.father || u.spouse === c.mother) && !seen.has(c.child));
  if (rest.length) unions.push({ children: rest.map((c) => buildTree(c.child, tree, seen, c, false)) });
  return { id: root, gap: link?.gap, ref: link?.ref, unions };
}
export const buildForest = (t: FamilyTree): TNode[] => { const seen = new Set<string>(); return t.roots.map((r) => buildTree(r, t.id, seen)); };

const walk = (n: TNode, f: (id: string, n?: TNode) => void) => { f(n.id, n); for (const u of n.unions) { if (u.spouse) f(u.spouse); u.children.forEach((c) => walk(c, f)); } };
/** Every person (and other entry) drawn in a tree. */
export function treeMembers(t: FamilyTree): string[] { const out: string[] = []; buildForest(t).forEach((n) => walk(n, (id) => out.push(id))); return out; }
/** The best tree for a person: one where their own children are drawn, else the first that shows them. */
export function treeOf(id: string): FamilyTree | undefined {
  let first: FamilyTree | undefined;
  for (const t of FAMILY_TREES) {
    let found = false, parent = false;
    buildForest(t).forEach((n) => walk(n, (x, node) => { if (x === id) { found = true; if (node?.unions.some((u) => u.children.length)) parent = true; } }));
    if (parent) return t;
    if (found && !first) first = t;
  }
  return first;
}
export const continuesFrom = (id: string, tree?: string) => CONTINUES.filter((c) => c.from === id && c.tree !== tree);
