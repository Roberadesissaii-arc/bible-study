// More authored plans. Same rules as plans.ts: real passages, an objective, a question, optional reflection.
import { R } from "@/lib/refs";
import type { Plan, Session } from "./plans";

const s = (id: string, title: string, ref: string, objective: string, prompt: string, reflection?: string): Session => ({ id, title, ref: R(ref), objective, prompt, reflection });

export const MORE_PLANS: Plan[] = [
  {
    id: "creation-fall", title: "Creation and the Fall", subtitle: "5 sessions · Genesis 1–11", category: "Old Testament", guide: "GEN", level: "Beginner",
    blurb: "The opening chapters of the Bible: a good creation, a broken trust, a flood and a scattered people.",
    sessions: [
      s("cf1", "In the beginning", "Genesis 1:1-2:3", "Read the seven days of creation and notice the repeated words.", "Which phrases repeat through the chapter? What do they say about God and about the world?", "Where do you most see creation’s goodness this week?"),
      s("cf2", "The garden", "Genesis 2:4-25", "See the second account, centred on the man, the woman and the garden.", "What does the man receive in this chapter, and what is he asked to do?"),
      s("cf3", "The fall", "Genesis 3:1-24", "Follow the conversation with the serpent and its consequences.", "Trace how the serpent changes God’s words. Where do you see grace even in judgment?", "Which question in this chapter is God still asking you?"),
      s("cf4", "The flood and the rainbow", "Genesis 6:5-9:17", "Read the flood narrative and the covenant that follows.", "What does God promise in 9:8–17, and to whom?"),
      s("cf5", "Babel", "Genesis 11:1-9", "See humanity trying to make a name for itself.", "Compare the goal in verse 4 with the promise to Abram in 12:2."),
    ],
  },
  {
    id: "joseph", title: "Joseph: From Pit to Palace", subtitle: "5 sessions · Genesis 37–50", category: "Old Testament", guide: "GEN", level: "Beginner",
    blurb: "A family story of favouritism, betrayal, faithfulness in hard places and reconciliation.",
    sessions: [
      s("jo1", "The coat and the pit", "Genesis 37:1-36", "Read how Joseph’s brothers turn against him.", "List every reason the brothers give for their anger. Who is responsible for what happens?"),
      s("jo2", "Faithful in Egypt", "Genesis 39:1-23", "Follow Joseph in Potiphar’s house and in prison.", "How often does the chapter say “the LORD was with Joseph”? What does that look like in each place?", "Where do you need to be faithful when no one notices?"),
      s("jo3", "Pharaoh’s dreams", "Genesis 41:1-57", "See Joseph raised to power.", "What does Joseph say about where interpretations come from?"),
      s("jo4", "I am Joseph", "Genesis 45:1-15", "Read the moment Joseph reveals himself.", "How does Joseph explain his own story to his brothers in verses 5–8?"),
      s("jo5", "You meant it for evil", "Genesis 50:15-26", "Finish with forgiveness and Joseph’s last words.", "Put verse 20 in your own words.", "Is there a story in your life you are still waiting to see from this angle?"),
    ],
  },
  {
    id: "exodus", title: "Exodus: Out of Egypt", subtitle: "5 sessions · rescue and covenant", category: "Old Testament", guide: "EXO", level: "Beginner",
    blurb: "From the burning bush to Mount Sinai: God hears, rescues, provides and gives his law.",
    sessions: [
      s("ex1", "The burning bush", "Exodus 3:1-15", "Read Moses’ call and the revealing of God’s name.", "What does God say he has seen, heard and known (verses 7–9)?"),
      s("ex2", "The Passover", "Exodus 12:1-28", "See the instructions for the first Passover.", "Why are future generations told to keep this night (verses 24–27)?"),
      s("ex3", "Through the sea", "Exodus 14:10-31", "Follow Israel from panic to praise.", "Compare the people’s words in verses 11–12 with verse 31."),
      s("ex4", "Bread from heaven", "Exodus 16:1-21", "Read about manna in the wilderness.", "What does the daily gathering teach about trust?", "What is your “daily bread” this week?"),
      s("ex5", "The ten words", "Exodus 20:1-21", "Read the Ten Commandments and their setting.", "How does verse 2 frame everything that follows?"),
    ],
  },
  {
    id: "david", title: "David: Shepherd and King", subtitle: "5 sessions · 1 and 2 Samuel", category: "Old Testament", guide: "1SA", level: "Beginner",
    blurb: "The shepherd boy chosen, the giant faced, the promise of a house, the fall and the confession.",
    sessions: [
      s("dv1", "The heart, not the height", "1 Samuel 16:1-13", "Read how David is chosen.", "What does verse 7 say about how God sees?"),
      s("dv2", "David and Goliath", "1 Samuel 17:32-50", "Follow David to the battle line.", "What reasons does David give for his confidence?"),
      s("dv3", "A house forever", "2 Samuel 7:1-17", "Read God’s covenant promise to David.", "David wants to build God a house. What does God promise to build instead?"),
      s("dv4", "David’s great sin", "2 Samuel 11:1-27", "Read the account of David and Bathsheba honestly.", "Trace each decision David makes. Where could he have stopped?"),
      s("dv5", "You are the man", "2 Samuel 12:1-14", "See Nathan’s parable and David’s response.", "How does the parable help David see himself?", "Read Psalm 51 afterward and pray it."),
    ],
  },
  {
    id: "ruth", title: "Ruth: Loyal Love", subtitle: "4 sessions · one chapter at a time", category: "Old Testament", guide: "RUT", level: "Beginner",
    blurb: "A short story of grief, loyalty, kindness and redemption that ends in the family line of David.",
    sessions: [
      s("ru1", "Where you go", "Ruth 1", "Read Naomi’s loss and Ruth’s choice.", "Compare what Orpah and Ruth each decide. What does Ruth’s promise in verses 16–17 include?"),
      s("ru2", "Under his wings", "Ruth 2", "See Ruth gleaning in Boaz’s field.", "How does Boaz go beyond what the law requires?"),
      s("ru3", "At the threshing floor", "Ruth 3", "Read Naomi’s plan and Boaz’s answer.", "What does Boaz admire about Ruth?"),
      s("ru4", "Redeemed", "Ruth 4", "Finish with the redemption and the genealogy.", "Why does the book end with a family line? Who appears at the very end?", "Where have you received kindness you could not repay?"),
    ],
  },
  {
    id: "jonah", title: "Jonah: The Reluctant Prophet", subtitle: "4 sessions · a story with an open ending", category: "Old Testament", guide: "JON", level: "Beginner",
    blurb: "A prophet who runs, a storm, a fish, a city that repents and a question left unanswered.",
    sessions: [
      s("jn-1", "Running away", "Jonah 1", "Read Jonah’s flight and the storm.", "Compare how the sailors and Jonah respond to God."),
      s("jn-2", "From the belly of the fish", "Jonah 2", "Read Jonah’s prayer.", "What does Jonah remember about God in his distress?"),
      s("jn-3", "A city turns", "Jonah 3", "See Nineveh respond to the message.", "What does the king of Nineveh hope for in verse 9?"),
      s("jn-4", "Should I not care?", "Jonah 4", "Read Jonah’s anger and God’s question.", "The book ends with a question. How would you answer it?", "Who is your Nineveh?"),
    ],
  },
  {
    id: "daniel-babylon", title: "Daniel: Faithful in Babylon", subtitle: "7 sessions · faith under a foreign king", category: "Old Testament", guide: "DAN", level: "Beginner", people: ["daniel", "nebuchadnezzar"],
    blurb: "Four young exiles in the world’s greatest city: a quiet refusal, a dream no one else could tell, a furnace, a hand on the wall, a den of lions and a vision of a kingdom that will never end.",
    sessions: [
      s("dn1", "A quiet refusal", "Daniel 1:1-21", "See how Daniel and his friends stay faithful inside the king’s own palace.", "What does Babylon give them (new names, new learning, the king’s food)? What does Daniel refuse, and how does he ask (verses 8–13)?", "Where are you asked to blend in, and where is the line for you?"),
      s("dn2", "A God in heaven who reveals secrets", "Daniel 2:24-49", "Read Daniel tell the king his dream and its meaning.", "Who does Daniel give the credit to in verses 27–30? What kingdom outlasts all the others in verse 44?"),
      s("dn3", "But if not", "Daniel 3:13-30", "Watch three friends face the furnace.", "Read verses 17–18 slowly. What are they sure of, and what are they not sure of? What does the king see in the fire (verse 25)?", "Is your trust in God tied to how things turn out?"),
      s("dn4", "A king brought low", "Daniel 4:28-37", "See Nebuchadnezzar’s pride and his restoration.", "What does the king say just before his fall (verse 30), and what does he say when his understanding returns (verses 34–37)?"),
      s("dn5", "Weighed in the balances", "Daniel 5:13-31", "Read the writing on the wall at Belshazzar’s feast.", "What did Belshazzar know and still ignore (verses 22–23)? What does TEKEL mean (verse 27)?", "What would it mean to be weighed by God today?"),
      s("dn6", "Windows open toward Jerusalem", "Daniel 6:10-28", "Follow Daniel from his prayer to the lions’ den.", "What does Daniel do when he hears of the decree (verse 10), and what had he always done? What does Darius write afterwards?", "What daily habit keeps you steady when the pressure comes?"),
      s("dn7", "One like a son of man", "Daniel 7:9-14", "Read the vision of the Ancient of Days and the everlasting kingdom.", "Who is given dominion in verses 13–14, and how long does it last? Compare Mark 14:61–62 after reading.", "How does this vision change the way you see the powers of your own day?"),
    ],
  },
  {
    id: "proverbs", title: "Proverbs: Everyday Wisdom", subtitle: "5 sessions · wisdom for ordinary life", category: "Old Testament", guide: "PRO", level: "All levels",
    blurb: "Short readings on the fear of the LORD, trust, guarding your heart, plans and a life of strength and dignity.",
    sessions: [
      s("pr1", "The beginning of wisdom", "Proverbs 1:1-7", "Read the book’s purpose statement.", "List the purposes in verses 2–6. What is wisdom’s starting point in verse 7?"),
      s("pr2", "Trust with all your heart", "Proverbs 3:1-12", "Read a father’s instruction about trust and honour.", "What does it look like to acknowledge the LORD “in all your ways”?", "Which part of your life are you trying to straighten out on your own?"),
      s("pr3", "Guard your heart", "Proverbs 4:20-27", "See a short passage about attention and direction.", "Count the body parts mentioned. What does each one guard against?"),
      s("pr4", "Plans and purposes", "Proverbs 16:1-9", "Read about human plans and God’s direction.", "How do verses 1, 3 and 9 fit together?"),
      s("pr5", "A woman of strength", "Proverbs 31:10-31", "Read the closing poem of the book.", "What qualities are praised here? How does verse 30 tie back to 1:7?"),
    ],
  },
  {
    id: "servant-songs", title: "Isaiah’s Servant Songs", subtitle: "4 sessions · the servant of the LORD", category: "Old Testament", guide: "ISA", level: "Intermediate",
    blurb: "Four poems in Isaiah about the servant who brings justice, light to the nations, and healing through suffering.",
    sessions: [
      s("ss1", "My chosen one", "Isaiah 42:1-9", "Read the first servant song.", "How does the servant bring justice (verses 2–4)? What is surprising about his manner?"),
      s("ss2", "A light to the nations", "Isaiah 49:1-7", "Read the second song.", "What is the servant’s mission in verse 6?"),
      s("ss3", "The instructed tongue", "Isaiah 50:4-9", "Read the third song.", "What does the servant receive each morning, and what does he face?"),
      s("ss4", "He was pierced", "Isaiah 52:13-53:12", "Read the fourth and longest song slowly.", "List what the servant suffers and why. Christians read this passage in light of Jesus’ death; note where the New Testament quotes it (for example Acts 8:32–35).", "Pray through verses 4–6."),
    ],
  },
  {
    id: "parables", title: "Parables of Jesus", subtitle: "6 sessions · stories with a turn", category: "Gospels & Acts", guide: "LUK", level: "Beginner",
    blurb: "Six well-known parables: the neighbour, the lost, the soils, the talents, two men praying, and the unforgiving servant.",
    sessions: [
      s("pa1", "Who is my neighbour?", "Luke 10:25-37", "Read the parable of the Samaritan.", "What question is Jesus asked, and what question does he ask back in verse 36?"),
      s("pa2", "Lost and found", "Luke 15:1-32", "Read the three “lost” parables together.", "Who is listening (verses 1–2)? Which character in the third story matches them?", "Which son do you resemble today?"),
      s("pa3", "The soils", "Matthew 13:1-23", "Read the sower and its explanation.", "Describe the four soils in your own words."),
      s("pa4", "The talents", "Matthew 25:14-30", "Read the parable of the entrusted money.", "Why does the third servant bury his talent? What does his view of the master reveal?"),
      s("pa5", "Two men praying", "Luke 18:9-14", "Read the Pharisee and the tax collector.", "Who is the parable told to (verse 9)? Compare the two prayers word for word."),
      s("pa6", "Seventy times seven", "Matthew 18:21-35", "Read the parable of the unforgiving servant.", "Compare the two debts. What is the point of the difference?", "Who do you need to forgive?"),
    ],
  },
  {
    id: "passion-week", title: "The Passion Week", subtitle: "7 sessions · from Palm Sunday to Easter", category: "Gospels & Acts", guide: "MRK", level: "All levels",
    blurb: "Follow Jesus’ last week through Mark, ending with the resurrection in Luke.",
    sessions: [
      s("pw1", "The king arrives", "Mark 11:1-11", "Read the entry into Jerusalem.", "What kind of king rides a colt? What do the crowds shout?"),
      s("pw2", "The temple", "Mark 11:15-19", "See Jesus clear the temple courts.", "Which Scriptures does Jesus quote in verse 17?"),
      s("pw3", "The last supper", "Mark 14:12-26", "Read the Passover meal Jesus shares with his disciples.", "What does Jesus say about the bread and the cup?"),
      s("pw4", "Gethsemane", "Mark 14:32-42", "Watch and pray with Jesus.", "What does Jesus ask the Father, and what does he finally choose?", "Pray verse 36 honestly."),
      s("pw5", "On trial", "Mark 14:53-65", "Read the hearing before the high priest.", "What finally leads to the verdict?"),
      s("pw6", "Before Pilate", "Mark 15:1-20", "Read the trial before Pilate and the mockery.", "Compare Barabbas and Jesus. What is ironic about the soldiers’ words?"),
      s("pw7", "He is risen", "Luke 24:1-12", "Read the women at the tomb.", "What do the angels ask the women to remember?"),
    ],
  },
  {
    id: "romans-road", title: "Romans: The Gospel Explained", subtitle: "6 sessions · the heart of Romans", category: "Letters", guide: "ROM", level: "Intermediate",
    blurb: "Six key passages that trace Paul’s argument from the gospel’s power to a transformed life.",
    sessions: [
      s("rr1", "Not ashamed", "Romans 1:16-32", "Read Paul’s theme and his diagnosis of humanity.", "What does Paul say the gospel is in verse 16? What happens when people exchange the truth?"),
      s("rr2", "But now", "Romans 3:21-31", "Read the turning point of the argument.", "List every word connected to “righteousness” in this passage."),
      s("rr3", "Peace with God", "Romans 5:1-11", "Read the results of being justified.", "What does verse 8 say about when God showed his love?"),
      s("rr4", "Dead to sin", "Romans 6:1-14", "Read about baptism and new life.", "What does Paul tell believers to “consider” and “present”?"),
      s("rr5", "No condemnation", "Romans 8:1-17", "Read about life in the Spirit.", "What does the Spirit do in verses 14–16?", "Which line of this chapter do you most need to believe?"),
      s("rr6", "A living sacrifice", "Romans 12:1-21", "See how the gospel shapes ordinary life.", "List the practical commands in verses 9–21. Choose one to practise this week."),
    ],
  },
  {
    id: "philippians", title: "Philippians: Joy in Every Circumstance", subtitle: "4 sessions · one chapter at a time", category: "Letters", guide: "PHP", level: "Beginner",
    blurb: "A warm letter written from prison, full of joy, humility and contentment.",
    sessions: [
      s("ph1", "To live is Christ", "Philippians 1", "Read Paul’s greeting and his outlook in chains.", "How has Paul’s imprisonment advanced the gospel?"),
      s("ph2", "The mind of Christ", "Philippians 2", "Read the hymn of Christ’s humility.", "Trace the downward and upward movement in verses 6–11.", "Where can you put others first this week?"),
      s("ph3", "Pressing on", "Philippians 3", "Read Paul’s list of losses and gains.", "What did Paul once count as gain? What does he count it now?"),
      s("ph4", "Rejoice always", "Philippians 4", "Read about peace, contentment and generosity.", "What secret has Paul learned (verses 11–13)?"),
    ],
  },
  {
    id: "james", title: "James: Faith That Works", subtitle: "5 sessions · one chapter at a time", category: "Letters", guide: "JAS", level: "Beginner",
    blurb: "Practical wisdom on trials, listening, favouritism, the tongue, humility and patience.",
    sessions: [
      s("ja1", "Trials and the word", "James 1", "Read about trials, wisdom and doing the word.", "What does James say trials produce? What does true religion look like (verse 27)?"),
      s("ja2", "Faith and works", "James 2", "Read about favouritism and living faith.", "How does James use Abraham and Rahab as examples?"),
      s("ja3", "The tongue", "James 3", "Read about words and wisdom.", "List the images James uses for the tongue.", "What word do you need to take back or say this week?"),
      s("ja4", "Draw near", "James 4", "Read about conflict, humility and planning.", "What does James invite readers to do in verses 7–10?"),
      s("ja5", "Patience and prayer", "James 5", "Read about wealth, patience and prayer.", "What does James say about prayer in verses 13–18?"),
    ],
  },
  {
    id: "first-john", title: "1 John: Walking in the Light", subtitle: "5 sessions · love and assurance", category: "Letters", guide: "1JN", level: "Beginner",
    blurb: "A letter about light, love, truth and the assurance of eternal life.",
    sessions: [
      s("1j1", "God is light", "1 John 1:1-2:6", "Read about fellowship, confession and obedience.", "What does verse 1:9 promise? How does 2:6 describe the Christian life?"),
      s("1j2", "Children, fathers, young men", "1 John 2:7-29", "Read about the new commandment and the world.", "What does John warn against loving, and why?"),
      s("1j3", "Children of God", "1 John 3:1-24", "Read about God’s love and love in action.", "How does verse 18 define love?", "Who can you love “in deed and truth” this week?"),
      s("1j4", "God is love", "1 John 4:1-21", "Read the great chapter on love.", "Where does our love come from, according to verse 19?"),
      s("1j5", "That you may know", "1 John 5:1-21", "Read about faith, testimony and assurance.", "What does John want his readers to know (verse 13)?"),
    ],
  },
  {
    id: "prayers", title: "Prayers of the Bible", subtitle: "5 sessions · learn to pray from Scripture", category: "Topics", guide: "NEH", level: "All levels",
    blurb: "Five prayers from Solomon, Nehemiah, Daniel and Jesus that show different ways to bring things to God.",
    sessions: [
      s("py1", "Solomon at the temple", "1 Kings 8:22-30", "Read Solomon’s dedication prayer.", "What does Solomon say even the heavens cannot contain? What does he ask for?"),
      s("py2", "Nehemiah’s burden", "Nehemiah 1:4-11", "Read a prayer of confession and request.", "Divide the prayer into praise, confession, remembering and asking."),
      s("py3", "Daniel’s confession", "Daniel 9:3-19", "Read Daniel’s prayer for his people.", "On what does Daniel base his request (verse 18)?", "Pray for your community in the same way."),
      s("py4", "Teach us to pray", "Matthew 6:5-15", "Read Jesus’ teaching on prayer.", "What does Jesus warn against, and what does he give instead?"),
      s("py5", "Jesus prays for us", "John 17:1-26", "Read the prayer of Jesus before his arrest.", "Who does Jesus pray for in verses 20–23, and what does he ask?"),
    ],
  },
  {
    id: "revelation-hope", title: "Revelation: Hope Restored", subtitle: "4 sessions · visions of the end", category: "Letters", guide: "REV", level: "Intermediate",
    blurb: "Four visions from Revelation: the risen Christ, the throne room, the Lamb, and the new creation.",
    sessions: [
      s("rv1", "The risen Christ", "Revelation 1:9-20", "Read John’s first vision.", "List the details of the vision. What does Jesus say about himself in verses 17–18?"),
      s("rv2", "The throne room", "Revelation 4:1-11", "See heaven’s worship.", "Why is God worthy, according to verse 11?"),
      s("rv3", "The Lamb who was slain", "Revelation 5:1-14", "Read about the scroll and the Lamb.", "John expects a lion and sees a lamb. Why is the Lamb worthy (verse 9)?"),
      s("rv4", "All things new", "Revelation 21:1-22:5", "Read the vision of the new heaven and new earth.", "What is no longer present in the new creation? What is at its centre?", "What does this hope change about today?"),
    ],
  },
];
