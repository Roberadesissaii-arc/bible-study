// Authored study plans. Every session has a real passage, an objective, a prompt and an optional reflection.
import { R, type Ref } from "@/lib/refs";
import { MORE_PLANS } from "./plans-more";
import { PICTURE_PLANS, PLAN_IMAGES } from "./plans-pictures";

export interface Session { id: string; title: string; ref: Ref; objective: string; prompt: string; reflection?: string }
export interface Plan { id: string; title: string; subtitle: string; blurb: string; level: string; sessions: Session[]; guide?: string; category?: string; image?: string; people?: string[] }

const s = (id: string, title: string, ref: string, objective: string, prompt: string, reflection?: string): Session => ({ id, title, ref: R(ref), objective, prompt, reflection });

const CORE_PLANS: Plan[] = [
  {
    id: "mark-intro", title: "Introduction to Mark", subtitle: "7 sessions · the Gospel at a steady pace",
    blurb: "Walk through the shortest Gospel in seven readings. Each session reads one scene or section closely and asks what Mark chooses to show.",
    level: "Beginner", guide: "MRK",
    sessions: [
      s("m1", "The beginning", "Mark 1:1-20", "See how Mark opens: a title, a prophetic announcement, a baptism, a testing, and the first calls.", "Read slowly twice. Which people speak, and which people simply act? Note how fast the scenes move.", "What is one thing about how Jesus begins his work that you did not expect?"),
      s("m2", "Authority and conflict", "Mark 2:1-3:6", "Follow five controversy stories and notice what each one asks about Jesus’ authority.", "List the five conflicts in order. What question lies underneath each one?", "Which objection do you recognize in your own thinking?"),
      s("m3", "Parables of the kingdom", "Mark 4:1-34", "Understand why Mark gathers these parables together and what they say about hearing.", "Find every use of the words “hear” or “listen.” How does the sower story set up the rest?", "What kind of soil describes this season of your life?"),
      s("m4", "Compassion and provision", "Mark 6:30-56", "Observe how Jesus responds to crowds and to his tired disciples.", "Trace the movement of the boat. Where do the disciples expect rest, and what do they find instead?"),
      s("m5", "Who do you say I am?", "Mark 8:27-9:1", "Read the turning point at Caesarea Philippi and the first announcement of the cross.", "Compare what others say about Jesus with Peter’s answer and with Jesus’ reply. What changes after verse 31?", "Put Jesus’ question to yourself in your own words."),
      s("m6", "The way of the servant", "Mark 10:32-52", "See how Jesus defines greatness on the road to Jerusalem.", "Compare the request of James and John with the request of Bartimaeus. What is each person asking for?"),
      s("m7", "Cross and empty tomb", "Mark 15:33-16:8", "Read the end of the Gospel in the form this edition preserves it and notice how it ends.", "Who is present at the death, and who is present at the tomb? What do the women do and not do?", "What does it mean to you that the account ends with fear and amazement?"),
    ],
  },
  {
    id: "hebrews-11", title: "Hebrews 11: By Faith", subtitle: "3 sessions · a chapter in three movements",
    blurb: "Read the great chapter on faith in three sittings: what faith is, how the patriarchs lived it, and what it cost those who came after.",
    level: "Beginner", guide: "HEB",
    sessions: [
      s("h1", "What faith is", "Hebrews 11:1-7", "Read the working description of faith and the first three examples.", "Write the description in verse 1 in your own words. What do Abel, Enoch, and Noah each trust God about?", "Which example feels closest to your situation?"),
      s("h2", "Pilgrims and promises", "Hebrews 11:8-22", "Follow Abraham and his family as people who lived by a promise they did not yet hold.", "Mark every place the writer says they did not receive the promise. How does he explain their steadiness?", "Where do you feel like a visitor rather than at home?"),
      s("h3", "Courage and the better thing", "Hebrews 11:23-40", "See the range of outcomes in the second half of the chapter, from deliverance to suffering.", "Sort the examples into those who were rescued and those who were not. What does the writer say about both groups?", "What would it look like to hold both truths together?"),
    ],
  },
  {
    id: "psalms-prayer", title: "Psalms and Prayer", subtitle: "5 sessions · learn to pray what is written",
    blurb: "Five psalms that teach different kinds of prayer: delight, trust, repentance, dependence, and honest self-examination.",
    level: "All levels", guide: "PSA",
    sessions: [
      s("p1", "Two ways", "Psalm 1", "Read the gateway to the Psalter and see its contrast between two paths.", "List the images used for each person. Which verbs describe the one who delights in the LORD’s law?", "What do you actually meditate on in a day?"),
      s("p2", "The shepherd", "Psalm 23", "Notice how the psalm shifts from speaking about the LORD to speaking to him.", "Find the verse where the pronoun changes. What changes in the situation at the same time?", "Which line is hardest to pray right now?"),
      s("p3", "Repentance", "Psalm 51", "Learn how the psalm asks for forgiveness and for a new heart.", "Mark what the psalmist asks God to do, and what he promises to do afterward.", "What do you need to bring honestly to God this week?"),
      s("p4", "Help from the LORD", "Psalm 121", "Read a short song of ascent about protection on a journey.", "Count how many times the word “keep” (or “keeper”) appears. What does it protect?"),
      s("p5", "Searched and known", "Psalm 139", "Read a prayer about being known by God, and how it ends.", "Divide the psalm into movements. How does the last two verses answer the first?", "What changes if you believe you are fully known and still held?"),
    ],
  },
  {
    id: "sermon-mount", title: "The Sermon on the Mount", subtitle: "4 sessions · Jesus’ longest teaching",
    blurb: "Read Matthew 5–7 in four sittings: the Beatitudes, the law fulfilled, hidden devotion, and the two foundations.",
    level: "Beginner", guide: "MAT",
    sessions: [
      s("sm1", "Blessed are…", "Matthew 5:1-16", "Read the Beatitudes and the sayings about salt and light.", "Who does Jesus call blessed? Which description surprises you most, and why?", "Which beatitude describes where you are right now?"),
      s("sm2", "The law fulfilled", "Matthew 5:17-48", "See how Jesus takes familiar commands to the heart.", "Find each “You have heard… but I tell you.” What changes in each pair?"),
      s("sm3", "In secret", "Matthew 6:1-34", "Read about giving, prayer, fasting, treasure and worry.", "What do the three practices in verses 1–18 have in common? How does verse 33 hold the chapter together?", "Pray the Lord’s Prayer slowly, one line at a time."),
      s("sm4", "Two foundations", "Matthew 7:1-29", "Finish with judging, asking, the narrow gate and the two builders.", "List the contrasts in this chapter. What does each say about hearing and doing?"),
    ],
  },
  {
    id: "abraham", title: "Abraham: A Life of Trust", subtitle: "5 sessions · the father of faith",
    blurb: "Follow Abraham from his call to the mountain in Moriah, the story Hebrews 11 and Romans 4 both return to.",
    level: "Beginner", guide: "GEN",
    sessions: [
      s("ab1", "The call", "Genesis 12:1-9", "Read the promise and Abram’s first steps of obedience.", "What exactly does God promise in verses 2–3? What does Abram do in response?", "What would leaving “your father’s house” look like today?"),
      s("ab2", "Counted as righteous", "Genesis 15:1-21", "See the covenant made under the stars.", "What does Abram ask, and how does God answer? Why do you think verse 6 is quoted so often in the New Testament?"),
      s("ab3", "A new name", "Genesis 17:1-22", "Read the covenant sign and the renaming of Abram and Sarai.", "What do the new names say about God’s promise?"),
      s("ab4", "Is anything too hard?", "Genesis 18:1-15", "Watch the visitors at Mamre and Sarah’s laughter.", "How does the question in verse 14 speak into the scene?", "Where do you laugh at a promise you can’t yet see?"),
      s("ab5", "The LORD will provide", "Genesis 22:1-19", "Read the testing of Abraham on the mountain.", "Trace what Abraham says and does. Compare Hebrews 11:17–19 after reading."),
    ],
  },
  {
    id: "acts-begins", title: "Acts: The Church Begins", subtitle: "5 sessions · from Jerusalem to Philippi",
    blurb: "Five key scenes from Acts: the ascension, Pentecost, the first community, Saul’s turning, and the road to Macedonia.",
    level: "All levels", guide: "ACT",
    sessions: [
      s("ac1", "Wait for the promise", "Acts 1:1-14", "Read the last words of Jesus and the disciples waiting in prayer.", "What does verse 8 say will happen, and in what order?"),
      s("ac2", "Pentecost", "Acts 2:1-41", "See the coming of the Spirit and Peter’s first sermon.", "Which Scriptures does Peter quote, and what is his main point?"),
      s("ac3", "Life together", "Acts 2:42-47", "Read a short portrait of the first believers.", "List what they devoted themselves to. Which of these is hardest for you?", "What would one of these practices look like in your week?"),
      s("ac4", "Saul turned around", "Acts 9:1-22", "Follow Saul from persecutor to preacher.", "What role does Ananias play? What does that suggest about ordinary obedience?"),
      s("ac5", "Come over and help us", "Acts 16:6-40", "Read the redirected journey and the events at Philippi.", "Track every closed and open door. Open the Acts 16 map beside it."),
    ],
  },
  {
    id: "john-signs", title: "John: Signs of Life", subtitle: "7 sessions · seven scenes from the Fourth Gospel",
    blurb: "Seven readings from John that show who Jesus is, from the prologue to the empty tomb.",
    level: "Beginner", guide: "JHN",
    sessions: [
      s("jn1", "The Word", "John 1:1-18", "Read the prologue and its claims about the Word.", "List everything this passage says the Word is or does."),
      s("jn2", "Water into wine", "John 2:1-11", "See the first sign at Cana.", "What does verse 11 say the sign revealed, and to whom?"),
      s("jn3", "Born from above", "John 3:1-21", "Listen in on Nicodemus at night.", "Why does Nicodemus misunderstand? What is Jesus inviting him into?", "Put verses 16–17 in your own words."),
      s("jn4", "Living water", "John 4:1-42", "Read the conversation at the well and what follows in the town.", "How does the woman’s understanding of Jesus grow through the chapter?"),
      s("jn5", "Bread of life", "John 6:1-35", "Follow the feeding of the crowd to the first “I am” saying.", "What were the crowds looking for, and what does Jesus offer instead?"),
      s("jn6", "Lazarus", "John 11:1-44", "Read the raising of Lazarus.", "Compare Martha’s and Mary’s words to Jesus. How does he answer each?", "Where do you need to hear verse 25 today?"),
      s("jn7", "The empty tomb", "John 20:1-31", "Finish with the resurrection appearances and the book’s purpose.", "Trace the movement from seeing to believing in this chapter."),
    ],
  },
];

const CATEGORY: Record<string, string> = { "mark-intro": "Gospels & Acts", "hebrews-11": "Letters", "psalms-prayer": "Topics", "sermon-mount": "Gospels & Acts", abraham: "Old Testament", "acts-begins": "Gospels & Acts", "john-signs": "Gospels & Acts" };
export const PLANS: Plan[] = [...CORE_PLANS.map((p) => ({ ...p, category: p.category ?? CATEGORY[p.id] ?? "Topics" })), ...MORE_PLANS, ...PICTURE_PLANS].map((p) => ({ ...p, ...PLAN_IMAGES[p.id] }));
export const PLAN_CATEGORIES = ["Old Testament", "Gospels & Acts", "Letters", "Topics"];
export const getPlan = (id: string) => PLANS.find((p) => p.id === id);
export const sessionIndex = (p: Plan, sid: string) => p.sessions.findIndex((x) => x.id === sid);

/** Shared introduction for a plan's cover player and its daily card. */
export function planIntroScript(plan: Plan, st: ReturnType<typeof planStats> & { started?: boolean }) {
  const titles = plan.sessions.map((s, i) => `${i + 1}, ${s.title}`).join(". ");
  const where = st.complete ? "You have finished every session. You can come back to any of them." : st.started && st.next ? `You are on session ${plan.sessions.indexOf(st.next) + 1}, ${st.next.title}.` : `When you are ready, press Start plan and begin with session one, ${plan.sessions[0].title}.`;
  return `Welcome to ${plan.title}. ${plan.blurb} This plan has ${plan.sessions.length} sessions. ${titles}. Each one gives you a passage to read slowly, an objective, a question, and a moment to reflect. ${where}`;
}

/** Derived progress: counts and percentages come only from definitions + completion state. */
export function planStats(p: Plan, completed: Record<string, number> | undefined) {
  const done = p.sessions.filter((x) => completed?.[x.id]).length;
  const total = p.sessions.length;
  const next = p.sessions.find((x) => !completed?.[x.id]) ?? null;
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0, next, complete: done === total };
}
