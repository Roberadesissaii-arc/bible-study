// Authored book guides, glossary and topic index. Original prose; quotations come from the edition at display time.
// Each claim that is about history or attribution cites either the biblical text itself or a named ancient witness.
import { R, type Ref } from "@/lib/refs";

export interface GuideSource { label: string; ref?: Ref }
export interface Guide {
  book: string; // USFM id
  tagline: string;
  overview: string[];             // close description of what the book is and does
  authorship: { summary: string; uncertain?: string; sources: GuideSource[] };
  outline: { label: string; ref: Ref }[];
  themes: { title: string; text: string; refs: Ref[] }[];
  keyRefs: { ref: Ref; why: string }[];
  interpretive: { title: string; text: string }[];  // clearly labelled as interpretation, with differing views
  application: string[];          // clearly labelled as application, not text
  plans: string[];
}

const g = (s: string) => R(s);

export const GUIDES: Guide[] = [
  {
    book: "GEN", tagline: "Beginnings: creation, a fractured world, and a family chosen for blessing.",
    overview: [
      "Genesis opens the Bible with two connected stories. Chapters 1–11 tell of creation, the first human failure, and the spread of violence and pride. Chapters 12–50 narrow to one family: Abraham, Isaac, Jacob and Jacob’s sons, ending with Joseph in Egypt.",
      "The book is built around promises: that Abraham will have descendants, a land, and be a blessing to all nations (12:1–3). Much of the later Bible keeps returning to those promises.",
    ],
    authorship: {
      summary: "Genesis does not name its author. Jewish and Christian tradition has long associated the first five books with Moses.",
      uncertain: "Many scholars hold that Genesis reached its present form through a longer process of collecting and editing older material, and date that process variously. Christians who read the book carefully hold both views; the text itself does not settle the question.",
      sources: [{ label: "Moses is named as a writer of law in", ref: g("Exodus 24:4") }, { label: "Jesus speaks of “Moses” in connection with the writings in", ref: g("Luke 24:27") }],
    },
    outline: [
      { label: "Creation", ref: g("Genesis 1-2") }, { label: "Fall and its effects", ref: g("Genesis 3-11") },
      { label: "Abraham and Sarah", ref: g("Genesis 12-25") }, { label: "Isaac and Jacob", ref: g("Genesis 25-36") }, { label: "Joseph", ref: g("Genesis 37-50") },
    ],
    themes: [
      { title: "Blessing and promise", text: "God’s purposes move through a call and a promise rather than through human achievement.", refs: [g("Genesis 12:1-4"), g("Genesis 15:1-6")] },
      { title: "Beginnings and order", text: "The opening chapters portray a world made with intention, and human beings made for relationship and responsibility.", refs: [g("Genesis 1:26-31"), g("Genesis 2:15-25")] },
      { title: "Faithfulness through failure", text: "The patriarchs are shown with their mistakes; the narrative keeps its focus on God’s commitment.", refs: [g("Genesis 50:15-21")] },
    ],
    keyRefs: [
      { ref: g("Genesis 1:1-3"), why: "The first words of Scripture." }, { ref: g("Genesis 12:1-4"), why: "Abraham’s call." },
      { ref: g("Genesis 22:1-14"), why: "A test and a provision." }, { ref: g("Genesis 50:20"), why: "Joseph’s summary of his story." },
    ],
    interpretive: [
      { title: "How to read the creation days", text: "Christians have read Genesis 1 in several ways: as six ordinary days, as a sequence of longer periods, or as a literary framework that presents God’s ordering of creation. Each view has serious defenders; all agree that the text presents God as the maker of everything." },
    ],
    application: ["Read Abraham’s call alongside Hebrews 11:8–10, which retells it as a story of trust in a promise.", "Notice where you are tempted to secure your own future the way Abraham and Sarah did in Genesis 16."],
    plans: ["hebrews-11"],
  },
  {
    book: "PSA", tagline: "Israel’s prayer book: praise, lament, trust, and instruction.",
    overview: [
      "The Psalms are 150 poems arranged in five books. They include praise, laments, thanksgivings, royal psalms, wisdom psalms, and the songs of ascent sung on the way to Jerusalem.",
      "They are written to be prayed and sung. Many speak directly to God, and many include honest complaint as well as confidence.",
    ],
    authorship: {
      summary: "Many psalms carry titles naming authors or settings, most often David, and others name Asaph, the sons of Korah, Solomon, and Moses.",
      uncertain: "Scholars differ over whether the titles record original authorship, later attribution, or musical and liturgical notes. The titles are part of the text as transmitted, and in this edition they appear as superscriptions.",
      sources: [{ label: "Book divisions close with doxologies at", ref: g("Psalm 41:13") }, { label: "and at", ref: g("Psalm 72:18-19") }],
    },
    outline: [
      { label: "Book 1", ref: g("Psalm 1-41") }, { label: "Book 2", ref: g("Psalm 42-72") }, { label: "Book 3", ref: g("Psalm 73-89") },
      { label: "Book 4", ref: g("Psalm 90-106") }, { label: "Book 5", ref: g("Psalm 107-150") },
    ],
    themes: [
      { title: "Trust in the shepherd-king", text: "Psalms of confidence rest on God’s character, not circumstances.", refs: [g("Psalm 23"), g("Psalm 121")] },
      { title: "Honest lament", text: "Complaint is brought to God rather than hidden from him.", refs: [g("Psalm 13"), g("Psalm 22:1-5")] },
      { title: "Repentance", text: "Confession is paired with the hope of restoration.", refs: [g("Psalm 51")] },
    ],
    keyRefs: [{ ref: g("Psalm 1"), why: "The gateway: two ways." }, { ref: g("Psalm 23"), why: "The shepherd." }, { ref: g("Psalm 51"), why: "A prayer of repentance." }, { ref: g("Psalm 139"), why: "Known by God." }],
    interpretive: [
      { title: "Messianic reading", text: "The New Testament quotes the Psalms often in speaking of Jesus (for example Mark 15:34 and Psalm 22:1). Christians agree the Psalms are used this way; they differ on how many psalms are directly predictive and how many are read in light of Christ’s fulfillment of Israel’s story." },
    ],
    application: ["Pray a psalm aloud instead of only reading it.", "Use a lament psalm when you lack your own words."],
    plans: ["psalms-prayer"],
  },
  {
    book: "MRK", tagline: "A fast-moving account of Jesus’ ministry, death, and resurrection.",
    overview: [
      "Mark is the shortest of the four Gospels. It begins with Jesus’ baptism, moves quickly through his teaching and miracles in Galilee, and then slows to follow him to Jerusalem, where about a third of the book unfolds in the final week.",
      "Mark often uses the word “immediately,” and repeatedly shows the disciples misunderstanding who Jesus is.",
    ],
    authorship: {
      summary: "The book is anonymous. Early Christian tradition names John Mark, associating the Gospel with the apostle Peter’s preaching.",
      uncertain: "The ancient testimony is early but secondhand, and scholars differ on how much weight to give it, and on the date, often placed in the decades surrounding AD 70.",
      sources: [{ label: "Papias, quoted in Eusebius, Church History 3.39.15 (Mark as Peter’s interpreter)" }, { label: "Mark is mentioned in", ref: g("Acts 12:12") }],
    },
    outline: [
      { label: "Beginnings in Galilee", ref: g("Mark 1:1-3:6") }, { label: "Teaching and mighty works", ref: g("Mark 3:7-8:26") },
      { label: "On the way to the cross", ref: g("Mark 8:27-10:52") }, { label: "Jerusalem and the passion", ref: g("Mark 11-15") }, { label: "The empty tomb", ref: g("Mark 16:1-8") },
    ],
    themes: [
      { title: "Who is Jesus?", text: "The question is asked by crowds, opponents, and disciples; Peter’s answer at the midpoint turns the story toward the cross.", refs: [g("Mark 8:27-30")] },
      { title: "Discipleship as following", text: "Following Jesus means going the way he goes, including suffering and service.", refs: [g("Mark 10:42-45")] },
      { title: "The kingdom of God", text: "Jesus announces that God’s reign is near, and teaches about it in parables.", refs: [g("Mark 1:14-15"), g("Mark 4:26-32")] },
    ],
    keyRefs: [{ ref: g("Mark 1:14-15"), why: "The announcement." }, { ref: g("Mark 8:27-9:1"), why: "The turning point." }, { ref: g("Mark 10:45"), why: "Why the Son of Man came." }, { ref: g("Mark 15:33-39"), why: "The death of Jesus." }],
    interpretive: [
      { title: "The ending", text: "Many early manuscripts end at 16:8, and others add longer endings. Editions handle this differently, and Christians differ on which ending belongs to the original text. Reading to 16:8 on its own, as in the Introduction plan, is a faithful way to read what is widely agreed." },
    ],
    application: ["Read Mark in one or two sittings to feel its pace.", "Track the question “Who is this?” through the first half."],
    plans: ["mark-intro"],
  },
  {
    book: "JHN", tagline: "A Gospel organized around signs and the claim that Jesus is the Word made flesh.",
    overview: [
      "John begins with a prologue that echoes Genesis, then presents a series of signs and extended conversations. The second half focuses on the final evening, the cross, and the resurrection appearances.",
      "The author states his purpose directly: that readers may believe Jesus is the Christ, the Son of God, and have life in his name.",
    ],
    authorship: {
      summary: "The Gospel refers to “the disciple whom Jesus loved” and says that disciple bears witness to these things.",
      uncertain: "Early tradition identifies this disciple as John the son of Zebedee, associated with Ephesus. Some modern scholars suggest another figure or a community behind the book. The text itself does not use a name.",
      sources: [{ label: "The book’s statement of purpose", ref: g("John 20:30-31") }, { label: "The witness claim", ref: g("John 21:24") }, { label: "Irenaeus, Against Heresies 3.1.1" }],
    },
    outline: [
      { label: "Prologue", ref: g("John 1:1-18") }, { label: "Signs and conversations", ref: g("John 1:19-12:50") },
      { label: "The upper room", ref: g("John 13-17") }, { label: "Passion and resurrection", ref: g("John 18-21") },
    ],
    themes: [
      { title: "Life and belief", text: "The signs are given so that people will believe and receive life.", refs: [g("John 20:30-31")] },
      { title: "“I am” sayings", text: "Jesus describes himself with images such as bread, light, and shepherd.", refs: [g("John 6:35"), g("John 10:11")] },
      { title: "Love and abiding", text: "In the upper room, love and remaining in Jesus are central.", refs: [g("John 15:9-13")] },
    ],
    keyRefs: [{ ref: g("John 1:1-5"), why: "The Word at the beginning." }, { ref: g("John 3:16-17"), why: "God’s love and sending." }, { ref: g("John 10:11-15"), why: "The good shepherd." }],
    interpretive: [
      { title: "Reading John 3:16", text: "Christians agree this verse is central. They differ in how they relate it to questions about divine choice and human response, and those questions are best studied across the whole Gospel rather than in one verse." },
    ],
    application: ["Choose one “I am” saying and trace how the surrounding story illustrates it."],
    plans: [],
  },
  {
    book: "ACT", tagline: "The spread of the good news from Jerusalem toward Rome.",
    overview: [
      "Acts picks up where Luke’s Gospel ends. It follows the apostles, first in Jerusalem, then through Judea and Samaria, and then across the Mediterranean through Paul’s travels.",
      "The book contains speeches, journeys, trials, and several summary statements about the growth of the church.",
    ],
    authorship: {
      summary: "Acts is anonymous but addressed to Theophilus, the same person addressed in Luke’s Gospel, and presents itself as a second volume.",
      uncertain: "Tradition names Luke, a companion of Paul. Scholars point to the passages that move into the first person plural (“we”), such as Acts 16:10–17, as one reason for that identification, while differing on how to interpret them.",
      sources: [{ label: "Dedication", ref: g("Luke 1:1-4") }, { label: "Second volume", ref: g("Acts 1:1-2") }, { label: "First “we” passage", ref: g("Acts 16:10-17") }],
    },
    outline: [
      { label: "Witness in Jerusalem", ref: g("Acts 1-7") }, { label: "Into Judea and Samaria", ref: g("Acts 8-12") },
      { label: "Paul’s first journey", ref: g("Acts 13-14") }, { label: "Council and second journey", ref: g("Acts 15-18") }, { label: "Third journey and arrest", ref: g("Acts 19-21") }, { label: "Trials and Rome", ref: g("Acts 22-28") },
    ],
    themes: [
      { title: "Witness", text: "The pattern in 1:8 shapes the whole book.", refs: [g("Acts 1:8")] },
      { title: "Guidance", text: "In Acts 16 the missionaries are redirected more than once before arriving in Macedonia.", refs: [g("Acts 16:6-10")] },
      { title: "Boundary-crossing", text: "The message moves across cultural and ethnic lines.", refs: [g("Acts 10:34-35"), g("Acts 15:6-11")] },
    ],
    keyRefs: [{ ref: g("Acts 1:8"), why: "The outline of the book." }, { ref: g("Acts 2:1-4"), why: "Pentecost." }, { ref: g("Acts 16:9-15"), why: "Macedonia and Lydia." }],
    interpretive: [
      { title: "Description or pattern?", text: "Christians differ on how far the practices described in Acts are meant as patterns for the church today. Careful readers distinguish what Acts reports from what it commands." },
    ],
    application: ["Read Acts 16 with the map in Maps & Timelines open beside it."],
    plans: [],
  },
  {
    book: "ROM", tagline: "Paul’s most sustained argument about the gospel and its consequences.",
    overview: [
      "Romans lays out why all people need the gospel, how God makes people right with himself through faith, what life in the Spirit looks like, and how Jew and Gentile belong together in God’s purposes.",
      "The last chapters turn to practical instruction and a long list of greetings.",
    ],
    authorship: {
      summary: "Paul identifies himself as the author at the opening of the letter. It is one of the most widely accepted letters of Paul.",
      uncertain: "The date is usually placed in the mid-50s AD, with Corinth as the likely place of writing, based on the people and places named near the end. These are inferences, not statements of the letter.",
      sources: [{ label: "Author named", ref: g("Romans 1:1") }, { label: "Cenchreae near Corinth", ref: g("Romans 16:1") }, { label: "Gaius and Erastus", ref: g("Romans 16:23") }],
    },
    outline: [
      { label: "Greeting and theme", ref: g("Romans 1:1-17") }, { label: "Sin and the need for righteousness", ref: g("Romans 1:18-3:20") },
      { label: "Righteousness by faith", ref: g("Romans 3:21-5:21") }, { label: "Life in the Spirit", ref: g("Romans 6-8") },
      { label: "Israel and the promises", ref: g("Romans 9-11") }, { label: "Living out the gospel", ref: g("Romans 12-16") },
    ],
    themes: [
      { title: "Faith and righteousness", text: "Abraham is held up as the pattern of a person who trusted God’s promise.", refs: [g("Romans 4:1-5"), g("Romans 4:18-21")] },
      { title: "The Spirit", text: "Chapter 8 describes life shaped by the Spirit.", refs: [g("Romans 8:1-4")] },
      { title: "Unity", text: "Jews and Gentiles are addressed as one people in Christ.", refs: [g("Romans 15:5-7")] },
    ],
    keyRefs: [{ ref: g("Romans 1:16-17"), why: "The theme of the letter." }, { ref: g("Romans 5:8"), why: "God’s love shown." }, { ref: g("Romans 8:38-39"), why: "Nothing separates from God’s love." }],
    interpretive: [
      { title: "“Righteousness of God”", text: "Interpreters differ on whether the phrase mainly describes God’s own faithfulness, a status given to believers, or both. The passages above can be read with each view in mind." },
    ],
    application: ["Read Genesis 15:6, then Romans 4, then Hebrews 11:8–12 to see how Abraham is used in three places."],
    plans: [],
  },
  {
    book: "HEB", tagline: "A sustained sermon on the superiority of Christ and the call to endure.",
    overview: [
      "Hebrews describes itself as a “word of exhortation” (13:22). It argues that Jesus is greater than the prophets, angels, Moses, and the priesthood, and then repeatedly urges its readers to hold on and not drift away.",
      "Chapter 11 is a long list of people who lived by trusting God’s promises, and chapter 12 turns that list into an invitation to run with endurance.",
    ],
    authorship: {
      summary: "Hebrews does not name its author.",
      uncertain: "Different people have been proposed, including Paul, Barnabas, Apollos, and others. The earliest church was divided on the question; Origen, as quoted by Eusebius, is reported to have said that only God knows who wrote it. The text mentions Timothy (13:23) and greetings from “those from Italy” (13:24), but these do not identify the writer. Whatever the authorship, the book’s place among the Scriptures is a separate question from its authorship.",
      sources: [{ label: "The author calls the book a word of exhortation", ref: g("Hebrews 13:22") }, { label: "Timothy and Italy mentioned", ref: g("Hebrews 13:23-24") }, { label: "Origen, quoted in Eusebius, Church History 6.25.14" }],
    },
    outline: [
      { label: "The Son is greater than the prophets and angels", ref: g("Hebrews 1:1-2:18") }, { label: "Greater than Moses; the rest", ref: g("Hebrews 3:1-4:13") },
      { label: "A great high priest", ref: g("Hebrews 4:14-7:28") }, { label: "A new covenant and a better sacrifice", ref: g("Hebrews 8:1-10:18") },
      { label: "Endure: faith and its examples", ref: g("Hebrews 10:19-12:3") }, { label: "Final exhortations", ref: g("Hebrews 12:4-13:25") },
    ],
    themes: [
      { title: "Faith as trust in what is promised", text: "Chapter 11 describes faith through stories rather than a definition alone.", refs: [g("Hebrews 11:1-3"), g("Hebrews 11:8-10")] },
      { title: "Endurance", text: "The readers are urged to keep going in the face of pressure.", refs: [g("Hebrews 10:35-39"), g("Hebrews 12:1-2")] },
      { title: "Christ as priest", text: "Jesus is presented as the high priest who brings people to God.", refs: [g("Hebrews 4:14-16")] },
    ],
    keyRefs: [{ ref: g("Hebrews 1:1-3"), why: "The opening claim." }, { ref: g("Hebrews 11:1-3"), why: "Faith defined." }, { ref: g("Hebrews 12:1-2"), why: "The call to run." }],
    interpretive: [
      { title: "The warning passages", text: "Hebrews includes several serious warnings (for example 6:4–6 and 10:26–31). Christian traditions differ on whether they describe the possibility of losing salvation or the danger of only appearing to have received it. Both groups agree the warnings are meant to produce perseverance." },
    ],
    application: ["Read Hebrews 11 beside the Genesis stories it retells, using the Hebrews 11 study in Study Studio."],
    plans: ["hebrews-11"],
  },
];
export const getGuide = (bookId: string) => GUIDES.find((x) => x.book === bookId);

export const GLOSSARY: { term: string; def: string; refs?: Ref[] }[] = [
  { term: "Apostle", def: "A person sent with a commission. In the New Testament it most often names the Twelve and Paul.", refs: [g("Mark 3:13-19")] },
  { term: "Atonement", def: "The way broken relationship with God is repaired. Christians describe it in several images, including sacrifice, ransom, and reconciliation.", refs: [g("Romans 5:8-11")] },
  { term: "Canon", def: "The list of books accepted as Scripture. This edition contains the 66 books of the Protestant canon." },
  { term: "Covenant", def: "A binding relationship established by promise, with obligations on both sides. The Bible speaks of covenants with Noah, Abraham, Israel, and the new covenant.", refs: [g("Genesis 15:18"), g("Hebrews 8:6-13")] },
  { term: "Epistle", def: "A letter. Much of the New Testament consists of letters written to churches or individuals." },
  { term: "Exile", def: "The forced removal of Israel and Judah from the land, and a theme of loss and return in the Old Testament.", refs: [g("Psalm 137")] },
  { term: "Faith", def: "Trust in God and his promises; in Scripture it often includes faithful action as well as belief.", refs: [g("Hebrews 11:1-3")] },
  { term: "Gospel", def: "“Good news.” The term names the announcement about Jesus and also the four accounts of his life.", refs: [g("Mark 1:14-15")] },
  { term: "Grace", def: "Undeserved favor; in the New Testament, God’s generous gift of salvation.", refs: [g("Ephesians 2:8-9")] },
  { term: "Justification", def: "Being declared right with God. Christians differ in how they describe its relation to faith and works, but agree it begins with God’s initiative.", refs: [g("Romans 3:21-26")] },
  { term: "Messiah / Christ", def: "“Anointed one” (Hebrew and Greek). In the New Testament, it is the title applied to Jesus.", refs: [g("Mark 8:29")] },
  { term: "Parable", def: "A short story used to teach, often with an unexpected turn.", refs: [g("Mark 4:1-9")] },
  { term: "Passover", def: "The feast remembering Israel’s release from Egypt, when the angel passed over homes marked with blood.", refs: [g("Exodus 12:21-28")] },
  { term: "Selah", def: "A word that appears in many psalms. Its exact meaning is uncertain; it is often understood as a pause or musical marker.", refs: [g("Psalm 46:1-3")] },
  { term: "Superscription", def: "The title or heading above many psalms, such as “A Psalm by David.” In this edition it is shown as a distinct line above the verses.", refs: [g("Psalm 23")] },
  { term: "Tabernacle", def: "The portable sanctuary used by Israel in the wilderness.", refs: [g("Exodus 25:8-9")] },
  { term: "Amen", def: "“So be it” or “truly.” Said to agree with a prayer, a blessing or a promise.", refs: [g("Psalm 41:13")] },
  { term: "Ark of the Covenant", def: "The gold-covered chest that held the tablets of the covenant. It was kept in the innermost room of the tabernacle and later the temple.", refs: [g("Exodus 25:10-22")] },
  { term: "Baptism", def: "A washing with water that marks turning to God and new life with Christ. Churches differ on who is baptized and how.", refs: [g("Romans 6:3-4")] },
  { term: "Disciple", def: "A follower who learns from a teacher. In the Gospels it names those who followed Jesus, not only the Twelve.", refs: [g("Mark 1:16-20")] },
  { term: "Gentile", def: "Anyone who is not Jewish. Acts tells how the good news about Jesus was opened to Gentiles.", refs: [g("Acts 10:44-48")] },
  { term: "Hallelujah", def: "Hebrew for “Praise the LORD!” (Yah is a short form of God’s name). It opens and closes many psalms.", refs: [g("Psalm 150")] },
  { term: "Holy", def: "Set apart for God and sharing his purity. Things, places and people can be called holy.", refs: [g("Leviticus 19:2")] },
  { term: "Holy Spirit", def: "The Spirit of God, promised by Jesus to be with his followers and poured out at Pentecost.", refs: [g("John 14:16-17")] },
  { term: "Kingdom of God", def: "God’s rule. Jesus announced it as near; Christians see it as present now and still to come in full.", refs: [g("Mark 1:14-15")] },
  { term: "Law (Torah)", def: "“Instruction.” The commands God gave Israel at Sinai, and also a name for the first five books of the Bible.", refs: [g("Exodus 20:1-17")] },
  { term: "Pentecost", def: "A harvest feast fifty days after Passover. On that day the Holy Spirit came on the disciples in Jerusalem.", refs: [g("Acts 2:1-4")] },
  { term: "Pharisee", def: "A member of a Jewish group known for careful keeping of the Law and its traditions. Jesus often debated them.", refs: [g("Mark 7:1-8")] },
  { term: "Prophet", def: "Someone who speaks for God: calling people back to him and announcing what he will do.", refs: [g("Jeremiah 1:4-10")] },
  { term: "Redemption", def: "Being bought back or set free at a cost. It describes Israel’s release from Egypt and what Christ does for his people.", refs: [g("Exodus 6:6"), g("Ephesians 1:7")] },
  { term: "Repentance", def: "Turning around: a change of mind and of life that comes back to God.", refs: [g("Acts 3:19")] },
  { term: "Resurrection", def: "Being raised from death to new life. Jesus’ resurrection is at the heart of the gospel.", refs: [g("1 Corinthians 15:3-8")] },
  { term: "Sabbath", def: "The seventh day, set apart for rest and remembering God.", refs: [g("Exodus 20:8-11")] },
  { term: "Sacrifice", def: "An offering given to God, often an animal. Hebrews presents Jesus’ death as the one final sacrifice.", refs: [g("Leviticus 1:1-9"), g("Hebrews 10:11-14")] },
  { term: "Sadducee", def: "A member of a Jewish group linked with the priests and the temple, who did not believe in the resurrection.", refs: [g("Acts 23:8")] },
  { term: "Scribe", def: "A trained writer and teacher of the Law.", refs: [g("Ezra 7:6")] },
  { term: "Son of Man", def: "The title Jesus used most often for himself. It echoes Daniel’s vision of one given an everlasting kingdom.", refs: [g("Daniel 7:13-14"), g("Mark 10:45")] },
  { term: "Synagogue", def: "A Jewish meeting place for prayer and reading Scripture, found in towns across the land and beyond.", refs: [g("Luke 4:16-21")] },
  { term: "Temple", def: "The house of God in Jerusalem, first built by Solomon, where sacrifices were offered.", refs: [g("1 Kings 8:10-11")] },
  { term: "Testament", def: "Another word for covenant. The Old and New Testaments are the two parts of the Bible." },
  { term: "Tithe", def: "A tenth of a harvest or income, given to God.", refs: [g("Malachi 3:10")] },
  { term: "Transfiguration", def: "The moment on a mountain when Jesus’ appearance shone and a voice from the cloud called him “my beloved Son.”", refs: [g("Mark 9:2-8")] },
].sort((a, b) => a.term.localeCompare(b.term));

export const TOPICS: { topic: string; refs: { ref: Ref; note: string }[] }[] = [
  { topic: "Faith", refs: [{ ref: g("Hebrews 11:1-3"), note: "A description of faith" }, { ref: g("Genesis 15:6"), note: "Abraham trusts God" }, { ref: g("Romans 4:18-21"), note: "Fully convinced" }] },
  { topic: "Prayer", refs: [{ ref: g("Psalm 51"), note: "Prayer of repentance" }, { ref: g("Psalm 121"), note: "Prayer of trust" }, { ref: g("Mark 11:22-25"), note: "Jesus on prayer" }] },
  { topic: "Creation", refs: [{ ref: g("Genesis 1:1-5"), note: "In the beginning" }, { ref: g("Psalm 19:1-4"), note: "The heavens declare" }, { ref: g("John 1:1-5"), note: "The Word and creation" }] },
  { topic: "Shepherd", refs: [{ ref: g("Psalm 23"), note: "The LORD my shepherd" }, { ref: g("John 10:11-15"), note: "The good shepherd" }, { ref: g("Ezekiel 34:11-16"), note: "God seeks his sheep" }] },
  { topic: "Promise", refs: [{ ref: g("Genesis 12:1-4"), note: "Abraham’s call" }, { ref: g("Hebrews 11:39-40"), note: "Promise not yet received" }] },
  { topic: "Kingdom of God", refs: [{ ref: g("Mark 1:14-15"), note: "Announced" }, { ref: g("Mark 4:26-32"), note: "Parables of growth" }] },
  { topic: "Love", refs: [{ ref: g("John 3:16-17"), note: "God’s love" }, { ref: g("Mark 12:28-31"), note: "The great commandments" }, { ref: g("Romans 8:38-39"), note: "Inseparable" }] },
];
