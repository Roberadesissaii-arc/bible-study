// Curated cross-references. Only the references and the short reasons are authored here (original prose);
// any quoted words are always read from the installed edition at display time.
import { R, type Ref } from "@/lib/refs";

export type Relation = "promise" | "fulfillment" | "quotation" | "echo" | "background" | "contrast" | "parallel" | "context";
export interface XRef { id: string; a: Ref; b: Ref; relation: Relation; reason: string }

const x = (id: string, a: string, b: string, relation: Relation, reason: string): XRef => ({ id, a: R(a), b: R(b), relation, reason });

export const RELATIONS: Relation[] = ["promise", "fulfillment", "quotation", "echo", "background", "contrast", "parallel", "context"];

export const XREFS: XRef[] = [
  // Hebrews 11 and the stories it retells
  x("x-heb11-1-ctx", "Hebrews 11:1", "Hebrews 10:37-39", "context", "The chapter opens by expanding the call to endure by faith that ends chapter 10."),
  x("x-heb11-1-rom8", "Hebrews 11:1", "Romans 8:24-25", "parallel", "Both tie hope to what cannot yet be seen."),
  x("x-heb11-1-2cor", "Hebrews 11:1", "2 Corinthians 5:7", "parallel", "A compact statement of living by trust rather than by sight."),
  x("x-heb11-3-gen1", "Hebrews 11:3", "Genesis 1:1-3", "background", "The claim that the universe was framed by God’s word rests on the creation account, where God speaks and things come to be."),
  x("x-heb11-3-ps33", "Hebrews 11:3", "Psalm 33:6-9", "echo", "The psalm also connects the making of the heavens with the spoken word of the LORD."),
  x("x-heb11-4-gen4", "Hebrews 11:4", "Genesis 4:3-10", "background", "The story of Abel and Cain behind the writer’s one-sentence summary."),
  x("x-heb11-5-gen5", "Hebrews 11:5", "Genesis 5:21-24", "background", "Genesis records that Enoch walked with God and was no more; Hebrews names this as faith that pleased God."),
  x("x-heb11-7-gen6", "Hebrews 11:7", "Genesis 6:13-22", "background", "God’s warning about the flood and Noah’s obedient building of the ark."),
  x("x-heb11-8-gen12", "Hebrews 11:8-10", "Genesis 12:1-4", "promise", "The call that Abraham obeyed: leave home for a land not yet shown, carrying a promise of blessing."),
  x("x-heb11-9-gen23", "Hebrews 11:8-10", "Genesis 23:4", "echo", "Abraham describes himself as a stranger and foreigner in the land, the same posture Hebrews calls living as an alien."),
  x("x-heb11-11-gen21", "Hebrews 11:11-12", "Genesis 21:1-7", "fulfillment", "Sarah’s son arrives as promised, long after hope seemed past."),
  x("x-heb11-13-gen23", "Hebrews 11:13-16", "Genesis 23:4", "echo", "Pilgrims and strangers: the patriarchs’ own words about their status in the land."),
  x("x-heb11-17-gen22", "Hebrews 11:17-19", "Genesis 22:1-14", "background", "The offering of Isaac, retold in Hebrews as a test of confidence that God keeps his promises."),
  x("x-heb11-17-jas", "Hebrews 11:17-19", "James 2:21-23", "parallel", "James reads the same event as faith completed by action."),
  x("x-heb11-22-gen50", "Hebrews 11:20-22", "Genesis 50:24-25", "background", "Joseph’s final instructions about his bones look ahead to the exodus."),
  x("x-heb11-23-exo2", "Hebrews 11:23-28", "Exodus 2:1-10", "background", "The hidden infant Moses, protected by his parents."),
  x("x-heb11-28-exo12", "Hebrews 11:23-28", "Exodus 12:21-28", "background", "The Passover and the sprinkling of blood that Hebrews mentions."),
  x("x-heb11-29-exo14", "Hebrews 11:29-31", "Exodus 14:21-31", "background", "Israel crossing the Red Sea on dry ground."),
  x("x-heb11-30-jos6", "Hebrews 11:29-31", "Joshua 6:20-25", "background", "The fall of Jericho and the sparing of Rahab."),
  x("x-heb11-33-dan6", "Hebrews 11:32-38", "Daniel 6:16-23", "background", "One of the deliverances alluded to when the writer speaks of shutting the mouths of lions."),
  x("x-heb11-34-dan3", "Hebrews 11:32-38", "Daniel 3:19-27", "background", "Another, where fire has no power over those who trust God."),
  x("x-heb11-39-heb12", "Hebrews 11:39-40", "Hebrews 12:1-2", "context", "The roll call turns into an exhortation: run with endurance, looking to Jesus."),
  // Genesis & the Abraham story
  x("x-gen1-john1", "Genesis 1:1-5", "John 1:1-5", "echo", "John begins in the same words as Genesis and presents the Word as present at creation."),
  x("x-gen1-col1", "Genesis 1:1-5", "Colossians 1:15-17", "echo", "Paul says all things were created in and through the Son."),
  x("x-gen12-gal3", "Genesis 12:1-4", "Galatians 3:6-9", "quotation", "Paul cites the promise that all nations will be blessed as the gospel announced beforehand."),
  x("x-gen12-acts7", "Genesis 12:1-4", "Acts 7:2-4", "background", "Stephen retells Abraham’s call in his speech."),
  x("x-gen15-rom4", "Genesis 15:6", "Romans 4:1-5", "quotation", "Paul quotes this verse to show that Abraham was counted righteous through trust."),
  x("x-gen15-gal3", "Genesis 15:6", "Galatians 3:6", "quotation", "The same verse is quoted in Paul’s argument about the people of faith."),
  x("x-rom4-heb11", "Romans 4:18-21", "Hebrews 11:11-12", "parallel", "Both emphasize confidence in God’s ability to do what he promised."),
  // Gospels
  x("x-john3-num21", "John 3:14-15", "Numbers 21:4-9", "background", "Jesus compares being lifted up to the bronze serpent raised in the wilderness."),
  x("x-john3-rom5", "John 3:16", "Romans 5:8", "parallel", "Both place God’s love at the beginning of salvation."),
  x("x-john3-1jn4", "John 3:16", "1 John 4:9-10", "parallel", "Love displayed in the sending of the Son."),
  x("x-ps23-john10", "Psalm 23", "John 10:11-15", "echo", "Jesus takes up the shepherd image for himself."),
  x("x-ps23-ezek34", "Psalm 23", "Ezekiel 34:11-16", "echo", "God promises to shepherd his scattered people himself."),
  x("x-ps23-isa40", "Psalm 23", "Isaiah 40:11", "echo", "A short picture of God gathering and carrying his flock."),
  x("x-mark1-isa40", "Mark 1:1-3", "Isaiah 40:3", "quotation", "Mark opens by quoting the voice in the wilderness."),
  x("x-mark1-mal3", "Mark 1:1-3", "Malachi 3:1", "quotation", "The messenger sent before the Lord, quoted alongside Isaiah."),
  x("x-mark12-deut6", "Mark 12:28-31", "Deuteronomy 6:4-5", "quotation", "The first commandment Jesus names is the Shema."),
  x("x-mark12-lev19", "Mark 12:28-31", "Leviticus 19:18", "quotation", "The second is drawn from the holiness code."),
  x("x-mark15-ps22", "Mark 15:34", "Psalm 22:1", "quotation", "Jesus’ cry from the cross quotes the opening of this psalm."),
  x("x-heb1-john1", "Hebrews 1:1-3", "John 1:1-3", "parallel", "Both open by speaking of God’s Son or Word as the one through whom all things were made."),
  x("x-rom1-hab2", "Romans 1:16-17", "Habakkuk 2:4", "quotation", "Paul quotes the prophet’s line about the righteous living by faith."),
  x("x-heb10-hab2", "Hebrews 10:37-39", "Habakkuk 2:3-4", "quotation", "The writer draws on Habakkuk just before the roll call of faith."),
  // Psalms and prayer
  x("x-ps1-jer17", "Psalm 1", "Jeremiah 17:7-8", "echo", "Both picture the trusting person as a tree planted by water."),
  x("x-ps51-2sam12", "Psalm 51", "2 Samuel 12:1-13", "background", "The superscription links this prayer to David’s confrontation by Nathan."),
  x("x-ps139-jer1", "Psalm 139:13-16", "Jeremiah 1:4-5", "echo", "God’s knowledge of a person before birth."),
  x("x-ps121-ps125", "Psalm 121", "Psalm 125:1-2", "parallel", "Songs of ascent that speak of the LORD’s protection around his people."),
  x("x-acts16-acts2", "Acts 16:9-10", "Acts 16:6-8", "context", "Guidance arrives after two closed doors."),
];
