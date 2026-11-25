// Who wrote each book. `how` says what kind of claim it is:
//   named     – the book itself names its writer (the cited verse)
//   tradition – the book is anonymous; the name is the traditional Jewish/Christian attribution
//   unknown   – no agreed attribution
// Study aid, not Scripture. Dates are approximate and many are debated.
import { R, type Ref } from "@/lib/refs";

export type AuthorHow = "named" | "tradition" | "unknown";
export interface Authorship { by: string; how: AuthorHow; note: string; ref?: Ref; person?: string; when?: string; to?: string }

const a = (by: string, how: AuthorHow, note: string, extra: { ref?: string; person?: string; when?: string; to?: string } = {}): Authorship =>
  ({ by, how, note, ref: extra.ref ? R(extra.ref) : undefined, person: extra.person, when: extra.when, to: extra.to });

const LAW = (ref?: string) => a("Moses", "tradition", "Jewish and Christian tradition credits the five books of the Law to Moses. The text says Moses wrote down laws and events; many scholars think the books reached their final form later.", { ref, person: "moses", to: "Israel" });
const PAUL = (to: string, ref: string, when: string, extra = "") => a("Paul", "named", `The letter opens with Paul’s name.${extra}`, { ref, person: "paul", when, to });

export const AUTHORS: Record<string, Authorship> = {
  GEN: LAW(), EXO: LAW("Exodus 24:4"), LEV: LAW(), NUM: LAW("Numbers 33:2"), DEU: LAW("Deuteronomy 31:9"),
  JOS: a("Unknown", "tradition", "Anonymous. Tradition credits Joshua; the book says Joshua wrote words “in the book of the law of God”.", { ref: "Joshua 24:26", person: "joshua" }),
  JDG: a("Unknown", "tradition", "Anonymous. Jewish tradition (the Talmud) credits Samuel.", { person: "samuel" }),
  RUT: a("Unknown", "tradition", "Anonymous. Jewish tradition credits Samuel. It ends with David’s ancestry, so it was written in or after David’s time.", { ref: "Ruth 4:17-22", person: "samuel" }),
  "1SA": a("Unknown", "tradition", "Anonymous. Tradition links it to the records of Samuel, Nathan and Gad.", { ref: "1 Chronicles 29:29", person: "samuel" }),
  "2SA": a("Unknown", "tradition", "Anonymous, continuing 1 Samuel. Tradition links it to the records of Nathan and Gad.", { ref: "1 Chronicles 29:29" }),
  "1KI": a("Unknown", "tradition", "Anonymous. It draws on royal annals it names; Jewish tradition credits Jeremiah.", { ref: "1 Kings 11:41" }),
  "2KI": a("Unknown", "tradition", "Anonymous, continuing 1 Kings. The last event is about 561 BC, during the exile.", { ref: "2 Kings 25:27-30" }),
  "1CH": a("The Chronicler", "tradition", "Anonymous. Jewish tradition credits Ezra; it was written after the return from exile.", { ref: "1 Chronicles 9:1-2" }),
  "2CH": a("The Chronicler", "tradition", "Anonymous, continuing 1 Chronicles; it ends with Cyrus’ decree.", { ref: "2 Chronicles 36:22-23" }),
  EZR: a("Ezra", "tradition", "Parts are written in the first person by Ezra, a priest and scribe; tradition credits him with the book.", { ref: "Ezra 7:27-28", when: "About 450 BC", to: "The returned exiles" }),
  NEH: a("Nehemiah", "named", "“The words of Nehemiah” — largely his first-person memoir.", { ref: "Nehemiah 1:1", when: "About 430 BC", to: "The returned exiles" }),
  EST: a("Unknown", "unknown", "Anonymous; written by someone who knew the Persian court well.", { ref: "Esther 10:2" }),
  JOB: a("Unknown", "unknown", "Anonymous, and its date is uncertain.", { ref: "Job 1:1" }),
  PSA: a("David and others", "named", "A collection. Superscriptions name David for about 73 psalms, and also Asaph, the sons of Korah, Solomon, Moses and others.", { ref: "Psalm 72:20", person: "david", when: "From Moses to after the exile" }),
  PRO: a("Solomon and others", "named", "Mainly Solomon, with sayings of the wise, Agur and King Lemuel.", { ref: "Proverbs 1:1", person: "solomon", when: "From the 10th century BC" }),
  ECC: a("“The Preacher”", "tradition", "“The Preacher, the son of David, king in Jerusalem” — traditionally Solomon; many scholars date it later.", { ref: "Ecclesiastes 1:1", person: "solomon" }),
  SNG: a("Solomon", "named", "The title links the song to Solomon; it may mean written by him or about him.", { ref: "Song of Solomon 1:1", person: "solomon" }),
  ISA: a("Isaiah", "named", "“The vision of Isaiah the son of Amoz.” Many scholars think chapters 40–66 come from his later followers.", { ref: "Isaiah 1:1", person: "isaiah", when: "From about 740 BC", to: "Judah and Jerusalem" }),
  JER: a("Jeremiah", "named", "Jeremiah’s words, written down by his scribe Baruch.", { ref: "Jeremiah 36:4", when: "About 627–580 BC", to: "Judah and the exiles" }),
  LAM: a("Unknown", "tradition", "Anonymous poems over fallen Jerusalem; tradition credits Jeremiah.", { ref: "2 Chronicles 35:25", when: "Soon after 586 BC" }),
  EZK: a("Ezekiel", "named", "A priest among the exiles by the river Chebar.", { ref: "Ezekiel 1:3", when: "About 593–571 BC", to: "The exiles in Babylon" }),
  DAN: a("Daniel", "named", "Daniel “wrote the dream”; the visions are in the first person. Its date is debated.", { ref: "Daniel 7:1", person: "daniel", when: "Set in the 6th century BC" }),
  HOS: a("Hosea", "named", "“The word of the LORD that came to Hosea.”", { ref: "Hosea 1:1", when: "8th century BC", to: "The northern kingdom" }),
  JOL: a("Joel", "named", "“The word of the LORD that came to Joel.” Its date is uncertain.", { ref: "Joel 1:1", to: "Judah" }),
  AMO: a("Amos", "named", "A shepherd of Tekoa.", { ref: "Amos 1:1", when: "About 760 BC", to: "The northern kingdom" }),
  OBA: a("Obadiah", "named", "“The vision of Obadiah.”", { ref: "Obadiah 1:1", to: "Edom" }),
  JON: a("Unknown", "tradition", "A story about Jonah told in the third person; tradition credits Jonah.", { ref: "Jonah 1:1", person: "jonah" }),
  MIC: a("Micah", "named", "Micah of Moresheth.", { ref: "Micah 1:1", when: "8th century BC", to: "Samaria and Jerusalem" }),
  NAM: a("Nahum", "named", "Nahum the Elkoshite.", { ref: "Nahum 1:1", when: "7th century BC", to: "Nineveh" }),
  HAB: a("Habakkuk", "named", "“The burden which Habakkuk the prophet saw.”", { ref: "Habakkuk 1:1", when: "Late 7th century BC" }),
  ZEP: a("Zephaniah", "named", "Written in the days of Josiah.", { ref: "Zephaniah 1:1", when: "7th century BC", to: "Judah" }),
  HAG: a("Haggai", "named", "Dated to the second year of Darius.", { ref: "Haggai 1:1", when: "520 BC", to: "The returned exiles" }),
  ZEC: a("Zechariah", "named", "Zechariah son of Berechiah.", { ref: "Zechariah 1:1", when: "From 520 BC", to: "The returned exiles" }),
  MAL: a("Malachi", "named", "The name means “my messenger.”", { ref: "Malachi 1:1", when: "5th century BC", to: "Israel" }),
  MAT: a("Matthew", "tradition", "The Gospel is anonymous; from the 2nd century it has been credited to Matthew the tax collector.", { ref: "Matthew 9:9", person: "matthew", when: "About AD 70–90" }),
  MRK: a("Mark", "tradition", "Anonymous; early tradition credits John Mark, writing down Peter’s preaching.", { ref: "Acts 12:12", person: "peter", when: "About AD 65–70" }),
  LUK: a("Luke", "tradition", "Anonymous; written to Theophilus after careful research. Tradition credits Luke the physician, Paul’s companion.", { ref: "Luke 1:1-4", when: "About AD 80", to: "Theophilus" }),
  JHN: a("John", "tradition", "The Gospel is credited to “the disciple whom Jesus loved,” traditionally John son of Zebedee.", { ref: "John 21:20-24", when: "About AD 90" }),
  ACT: a("Luke", "tradition", "The same author as Luke’s Gospel, writing again to Theophilus; the “we” passages suggest he travelled with Paul.", { ref: "Acts 1:1", when: "About AD 80", to: "Theophilus" }),
  ROM: PAUL("The church in Rome", "Romans 1:1-7", "About AD 57", " Tertius wrote it down (Romans 16:22)."),
  "1CO": PAUL("The church in Corinth", "1 Corinthians 1:1-2", "About AD 54"),
  "2CO": PAUL("The church in Corinth", "2 Corinthians 1:1", "About AD 55"),
  GAL: PAUL("The churches of Galatia", "Galatians 1:1-2", "About AD 48–55"),
  EPH: PAUL("The saints in Ephesus", "Ephesians 1:1", "About AD 60", " Written from prison."),
  PHP: PAUL("The church in Philippi", "Philippians 1:1", "About AD 61", " Written from prison."),
  COL: PAUL("The church in Colossae", "Colossians 1:1-2", "About AD 60"),
  "1TH": PAUL("The church in Thessalonica", "1 Thessalonians 1:1", "About AD 50", " With Silvanus and Timothy."),
  "2TH": PAUL("The church in Thessalonica", "2 Thessalonians 1:1", "About AD 51", " With Silvanus and Timothy; he signs it himself (3:17)."),
  "1TI": PAUL("Timothy", "1 Timothy 1:1-2", "About AD 62–64"),
  "2TI": PAUL("Timothy", "2 Timothy 1:1-2", "About AD 64–67", " Probably his last letter."),
  TIT: PAUL("Titus", "Titus 1:1-4", "About AD 62–64"),
  PHM: PAUL("Philemon", "Philemon 1:1-2", "About AD 60"),
  HEB: a("Unknown", "unknown", "Anonymous. Paul, Barnabas, Apollos and others have been suggested; Origen said only God knows.", { ref: "Hebrews 13:22-24", when: "Before AD 70?", to: "Jewish Christians" }),
  JAS: a("James", "named", "Traditionally James the brother of Jesus, leader of the Jerusalem church.", { ref: "James 1:1", when: "About AD 45–62", to: "“The twelve tribes in the Dispersion”" }),
  "1PE": a("Peter", "named", "Written with the help of Silvanus.", { ref: "1 Peter 1:1", person: "peter", when: "About AD 62–64", to: "Christians in Asia Minor" }),
  "2PE": a("Peter", "named", "Opens with “Simon Peter”; its authorship has long been debated.", { ref: "2 Peter 1:1", person: "peter", when: "About AD 65" }),
  "1JN": a("John", "tradition", "Anonymous; its style matches John’s Gospel and tradition credits John.", { ref: "1 John 1:1-4", when: "About AD 90" }),
  "2JN": a("“The elder”", "tradition", "Signed “the elder”; traditionally John.", { ref: "2 John 1:1", to: "“The chosen lady and her children”" }),
  "3JN": a("“The elder”", "tradition", "Signed “the elder”; traditionally John.", { ref: "3 John 1:1", to: "Gaius" }),
  JUD: a("Jude", "named", "“Jude, a servant of Jesus Christ, and brother of James.”", { ref: "Jude 1:1" }),
  REV: a("John", "named", "John, exiled on the island of Patmos.", { ref: "Revelation 1:9", when: "About AD 95", to: "Seven churches in Asia" }),
};
export const authorOf = (book: string) => AUTHORS[book];
