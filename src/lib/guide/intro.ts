// What the Study Guide says when it opens on each page, and what it offers to do there: [prompt, what it does].
// Like LIMN's PAGE_INTRO. The first three starters are also the fallback "Suggested next" chips.
export interface Intro { title: string; about: string; starters: [string, string][]; placeholder: string }

const I = (title: string, about: string, starters: [string, string][], placeholder = `Ask about ${title.toLowerCase()}…`): Intro => ({ title, about, starters, placeholder });

export function introFor(path: string): Intro {
  if (path.startsWith("/read")) return I("Bible Reader", "The chapter you are reading, verse by verse.", [
    ["Explain this chapter", "Marks the key verses on the page"], ["Who is speaking here?", "Points at the people in this chapter"],
    ["Underline the main promise", "Pencil marks on the verse"], ["Put these verses in my study", "Adds them to Study Studio"]], "Ask about this chapter…");
  if (path.startsWith("/library/people/")) return I("This person", "Their story, their words, their family and their life at a glance.", [
    ["Draw this person’s family", "A family tree, one by one"], ["What can I learn from them?", "Lessons with the verses"],
    ["Where do they speak?", "Points at their words on the page"], ["How are they related to David?", "Traces the family line"]], "Ask about this person…");
  if (path.startsWith("/library/family")) return I("Family trees", "Eight families drawn from the text, each link with its verse.", [
    ["How are Ruth and David related?", "Draws the chain step by step"], ["Draw Jacob’s family", "Wives, sons and grandsons"],
    ["Who was Abraham’s second wife?", "Points at her on the tree"], ["Explain the house of David", "The wives and sons, briefly"]], "Ask about a family…");
  if (path.startsWith("/library/scenes")) return I("Scenes", "Illustrations of parables, prophets’ visions and Revelation.", [
    ["Explain this scene", "The passage and what it means"], ["Read the passage behind it", "Opens it in the Reader"],
    ["What do the symbols mean?", "A short guide to the images"], ["Show me another scene", "Opens one from the same group"]]);
  if (path.startsWith("/library")) return I("Bible Library", "Books, people, scenes, families, names and a glossary.", [
    ["Draw Abraham’s family", "A family tree, one by one"], ["Who was Deborah?", "Her profile and her story"],
    ["What does “Samuel” mean?", "Points at it in Names"], ["Which books are the Gospels?", "Circles them on the shelf"]], "Ask about books, people or families…");
  if (path.startsWith("/atlas")) return I("Maps & Timelines", "Journeys on illustrated maps and timelines in story order.", [
    ["Play this journey and explain it", "Presses play and marks each stop"], ["Where did the sea crossing happen?", "Circles it on the map"],
    ["Show me Paul’s journey", "Opens the map"], ["Show the life of Jesus timeline", "Opens the timeline"]], "Ask about a journey or a timeline…");
  if (path.startsWith("/plans")) return I("Study Plans", "Guided plans with a passage, a question and a reflection each session.", [
    ["Which plan should I start with?", "A suggestion for you"], ["Explain this session’s passage", "Reads it and marks it"],
    ["Make me a 5-session plan on prayer", "Writes it, with a painted cover"], ["Open the plan about Ruth", "Takes you there"]]);
  if (path.startsWith("/studio")) return I("Study Studio", "Your canvas of passages, people, notes and connections.", [
    ["Put Ruth, Naomi and Boaz in my study and connect them", "Adds the cards and links"], ["Add John 1:1-5 and Peter", "Two new cards"],
    ["Add a reflection prompt", "A prompt card on the canvas"], ["Explain how these cards connect", "Reads the canvas"]], "Ask about your study…");
  if (path.startsWith("/notes")) return I("Notes & Saves", "Your notes, highlights and bookmarks, saved on this device.", [
    ["Write a note on Psalm 23", "Saved to your notes"], ["Explain Romans 8:28", "Opens it and marks it"],
    ["What should I read next?", "A suggestion"], ["Draw Abraham’s family", "A family tree"]], "Ask or write a note…");
  if (path.startsWith("/practice")) return I("Practice & Review", "Questions and memory work on what you have read.", [
    ["Make a Huddle quiz on Ruth", "A live quiz for your group"], ["Make a Huddle quiz on the parables", "10 questions, each from a passage"],
    ["Explain this question", "With the verses behind it"], ["Give me a hint", "A small nudge"]]);
  return I("Overview", "Your reading, your path, the verse for today and the books of the Bible.", [
    ["Draw Abraham’s family", "Opens a family tree, one by one"], ["How are Ruth and David related?", "Draws the chain with verses"],
    ["Explain John 3:16 to me", "Opens it and marks the words"], ["Where should I start reading?", "A path through the Bible"]], "Ask anything about the Bible…");
}
