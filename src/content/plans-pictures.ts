// Plans built around the app’s portraits and scenes. Same rules as plans.ts: every session has a real passage,
// an objective, a question and an optional reflection. `image` is the cover (a portrait or a scene).
import { R } from "@/lib/refs";
import type { Plan, Session } from "./plans";

const s = (id: string, title: string, ref: string, objective: string, prompt: string, reflection?: string): Session => ({ id, title, ref: R(ref), objective, prompt, reflection });
const person = (id: string) => `/people/${id}.webp`;
const scene = (id: string) => `/scenes/${id}.webp`;

export const PICTURE_PLANS: Plan[] = [
  {
    id: "plagues", title: "Signs in Egypt", subtitle: "6 sessions · the plagues and the sea", category: "Old Testament", level: "Beginner", image: scene("red-sea"), people: ["moses", "aaron", "miriam"],
    blurb: "Follow the contest between the LORD and Pharaoh, from the Nile turned to blood to the walk through the sea, and notice what each sign reveals.",
    sessions: [
      s("pl1", "The river turns to blood", "Exodus 7:14-24", "See the first sign and how Pharaoh responds.", "What does the LORD say the plagues will show (verse 17)? How do the magicians affect Pharaoh’s reaction?"),
      s("pl2", "Frogs and lice", "Exodus 8:1-19", "Watch the pattern of request, relief and refusal.", "Pharaoh asks Moses to pray. What does he promise, and what does he do when relief comes?", "Where do you ask God for relief but not for change?"),
      s("pl3", "A line between Egypt and Goshen", "Exodus 8:20-32", "Notice the distinction God makes between his people and Egypt.", "Find the words about a “distinction.” Why does it matter that the flies stop at Goshen?"),
      s("pl4", "Livestock and boils", "Exodus 9:1-12", "Follow the plagues as they reach animals and then bodies.", "Who can no longer stand before Moses in verse 11? What has changed since chapter 7?"),
      s("pl5", "The Passover", "Exodus 12:21-32", "Read the night of the Passover and the release.", "What are the people told to do, and what are they told to tell their children?", "What story of rescue would you want to pass on?"),
      s("pl6", "Through the sea", "Exodus 14:15-31", "See the last act of the rescue and its result.", "List what Moses does and what the LORD does. How does verse 31 sum it up?", "Where do you need to “stand still and see” (14:13)?"),
    ],
  },
  {
    id: "hannah-samuel", title: "Hannah and Samuel", subtitle: "5 sessions · asking and listening", category: "Old Testament", level: "Beginner", image: person("hannah"), people: ["hannah", "samuel", "saul", "david"],
    blurb: "A mother who poured out her soul and a son who learned to say “Speak.” Five readings on prayer, gift and listening to God.",
    sessions: [
      s("hs1", "Hannah’s prayer", "1 Samuel 1:9-20", "Watch how Hannah brings her grief to God.", "How does Eli misread Hannah? How does she describe what she was doing?", "What would it look like to pour out your soul before God this week?"),
      s("hs2", "Given back", "1 Samuel 1:21-28", "See Hannah keep her vow.", "What does Hannah say in verses 27–28? What does “lent to the LORD” suggest?"),
      s("hs3", "Hannah’s song", "1 Samuel 2:1-10", "Read a song about God reversing fortunes.", "List the reversals in the song. Who is lifted up and who is brought low?"),
      s("hs4", "The call in the night", "1 Samuel 3:1-21", "Follow the boy Samuel learning to hear God.", "Why doesn’t Samuel recognize the voice at first? What does Eli teach him to say?", "What helps you listen for God rather than only speak?"),
      s("hs5", "Ebenezer", "1 Samuel 7:3-13", "See Samuel lead Israel back to the LORD.", "What does Samuel ask the people to do, and what does “Ebenezer” mean (verse 12)?"),
    ],
  },
  {
    id: "gideon", title: "Gideon: Strength in Weakness", subtitle: "5 sessions · Judges 6–8", category: "Old Testament", level: "Beginner", image: person("gideon"), people: ["gideon"],
    blurb: "The least man of the poorest family, hiding in a winepress, called a mighty man of valour. Watch God shrink an army to show whose victory it is.",
    sessions: [
      s("gd1", "The call in the winepress", "Judges 6:11-24", "See how the angel addresses Gideon and how he answers.", "Compare what the angel calls Gideon with what Gideon says about himself.", "Where do you feel like “the least” right now?"),
      s("gd2", "Pulling down the altar", "Judges 6:25-32", "Read Gideon’s first act of obedience.", "Why does Gideon act at night? How does his father answer the town?"),
      s("gd3", "The fleece", "Judges 6:36-40", "Notice how God bears with Gideon’s fear.", "What does the fleece test ask for each time? How does God respond?"),
      s("gd4", "Three hundred", "Judges 7:1-8", "See why God makes the army smaller.", "What reason does God give in verse 2? How are the three hundred chosen?"),
      s("gd5", "Torches and jars", "Judges 7:15-22", "Read the night attack.", "What do the three hundred actually carry? Who wins the battle?", "What would it mean to trust God more than your resources?"),
    ],
  },
  {
    id: "elijah-elisha", title: "Elijah and Elisha", subtitle: "6 sessions · the prophets of the north", category: "Old Testament", level: "Intermediate", image: person("elisha"), people: ["elijah", "elisha"],
    blurb: "Fire on Carmel, a quiet voice at Horeb, a mantle passed on, a general healed in the Jordan. Two prophets in a time of compromise.",
    sessions: [
      s("ee1", "Bread in the drought", "1 Kings 17:1-16", "See God provide for Elijah and a widow.", "Who feeds Elijah, and how? What does the widow risk?"),
      s("ee2", "Fire on Carmel", "1 Kings 18:30-39", "Read the contest with the prophets of Baal.", "Why does Elijah soak the altar? What do the people say at the end?"),
      s("ee3", "A gentle whisper", "1 Kings 19:9-18", "Meet God with a discouraged prophet.", "What was the LORD not in, and what was he in? What does God tell Elijah to do next?", "Where are you discouraged, and what is the next small step?"),
      s("ee4", "The mantle passes", "2 Kings 2:1-14", "Follow Elisha’s refusal to leave Elijah.", "How many times does Elisha refuse to stay behind? What does he ask for?"),
      s("ee5", "Naaman in the Jordan", "2 Kings 5:1-14", "See pride and healing.", "What did Naaman expect, and why was he angry? Who persuades him?"),
      s("ee6", "Chariots of fire", "2 Kings 6:8-17", "Read about unseen help.", "What did the servant see first, and what did he see after Elisha prayed?", "What would change if you believed “those who are with us are more”?"),
    ],
  },
  {
    id: "jacob-esau", title: "Jacob and Esau", subtitle: "5 sessions · rivalry and grace", category: "Old Testament", level: "Beginner", image: person("esau"), people: ["jacob", "esau", "rebekah", "isaac"],
    blurb: "Twins who struggled before they were born: a stolen birthright, a stolen blessing, a night of wrestling and a reunion no one expected.",
    sessions: [
      s("je1", "Twins and a stew", "Genesis 25:19-34", "See the rivalry begin.", "What does the LORD tell Rebekah? What does verse 34 say Esau did with his birthright?"),
      s("je2", "The stolen blessing", "Genesis 27:30-41", "Feel the cost of deception.", "How does Isaac react? How does Esau respond?", "Where has deception cost you or someone close to you?"),
      s("je3", "The deceiver deceived", "Genesis 29:15-30", "Watch Jacob receive what he gave.", "How is Laban’s trick like Jacob’s? What does Jacob say in verse 25?"),
      s("je4", "Wrestling at Peniel", "Genesis 32:22-32", "Read the night Jacob is renamed.", "What does Jacob ask for, and what is he given? Why the new name?"),
      s("je5", "Esau runs to meet him", "Genesis 33:1-11", "See an unexpected reunion.", "Compare Jacob’s fear with Esau’s welcome. What does Jacob say he sees in Esau’s face?", "Is there someone you need to meet again?"),
    ],
  },
  {
    id: "women-faith", title: "Women of Faith", subtitle: "7 sessions · voices across Scripture", category: "Topics", level: "All levels", image: person("esther"), people: ["hagar", "miriam", "deborah", "hannah", "abigail", "esther", "mary"],
    blurb: "Seven women whose words are recorded: a servant who named God, a prophet who sang, a judge, a mother, a peacemaker, a queen and the mother of Jesus.",
    sessions: [
      s("wf1", "Hagar: the God who sees", "Genesis 16:7-14", "Hear an overlooked servant name God.", "What name does Hagar give the LORD, and why?"),
      s("wf2", "Miriam’s song", "Exodus 15:19-21", "Read Israel’s first song of rescue.", "What does Miriam sing, and who joins her?"),
      s("wf3", "Deborah the judge", "Judges 4:4-10", "See a woman lead Israel.", "Why does Barak want Deborah to come? What does she say about the honour?"),
      s("wf4", "Hannah’s prayer", "1 Samuel 2:1-10", "Read a mother’s song of praise.", "What does Hannah say about the LORD’s power?"),
      s("wf5", "Abigail the peacemaker", "1 Samuel 25:23-35", "Watch wisdom prevent bloodshed.", "How does Abigail persuade David? What does David thank God for?", "Where could you be a peacemaker this week?"),
      s("wf6", "Esther: for such a time", "Esther 4:12-17", "Hear Esther decide to risk her life.", "What does Mordecai argue? What does Esther ask the people to do?"),
      s("wf7", "Mary’s song", "Luke 1:46-55", "Read Mary’s praise.", "Compare Mary’s song with Hannah’s. What themes are shared?", "Which of these women’s words do you most need to make your own?"),
    ],
  },
  {
    id: "the-twelve", title: "The Twelve", subtitle: "6 sessions · called to follow", category: "Gospels & Acts", level: "Beginner", image: person("andrew"), people: ["peter", "andrew", "james", "john", "philip", "nathanael", "thomas", "matthew"],
    blurb: "Fishermen, a tax collector, a Zealot, a doubter: how Jesus called, trained and sent the Twelve, and who they became.",
    sessions: [
      s("tw1", "Leave the nets", "Mark 1:16-20", "See the first four called.", "What do Simon, Andrew, James and John leave behind?"),
      s("tw2", "Come and see", "John 1:35-51", "Watch people bring people.", "Trace who brings whom to Jesus. What does Nathanael confess?", "Who could you invite to “come and see”?"),
      s("tw3", "Twelve chosen", "Luke 6:12-16", "Read how the Twelve were named.", "What did Jesus do before choosing? Read the names slowly: what mix of people do you notice?"),
      s("tw4", "Sent out", "Mark 6:7-13", "See the Twelve sent in pairs.", "What do they take, what do they leave, and what do they do?"),
      s("tw5", "My Lord and my God", "John 20:24-29", "Meet Thomas’ doubt and confession.", "What does Thomas ask for? What blessing does Jesus give in verse 29?"),
      s("tw6", "Waiting together", "Acts 1:12-14", "See the eleven after the ascension.", "Who is in the upper room, and what are they doing?", "What are you waiting for God to do?"),
    ],
  },
  {
    id: "prophets-visions", title: "Visions of the Prophets", subtitle: "5 sessions · seeing what God shows", category: "Old Testament", level: "Intermediate", image: scene("ezekiel-wheels"), people: ["isaiah", "daniel"],
    blurb: "A throne in the temple, wheels full of eyes, a valley of bones, beasts from the sea and a lampstand: five visions and what they meant for their first hearers.",
    sessions: [
      s("pv1", "Holy, holy, holy", "Isaiah 6:1-8", "See Isaiah’s vision of the LORD.", "How does Isaiah respond to what he sees? What happens with the coal?", "Where do you hear “Whom shall I send?”"),
      s("pv2", "Wheels full of eyes", "Ezekiel 1:4-28", "Read Ezekiel’s vision by the river.", "List the images. Why might the throne have wheels for exiles far from Jerusalem?"),
      s("pv3", "Dry bones", "Ezekiel 37:1-14", "See life given to the hopeless.", "What do the bones represent (verse 11)? What brings them to life?"),
      s("pv4", "The four beasts", "Daniel 7:1-14", "Read Daniel’s night vision.", "Who receives the kingdom at the end? How long does it last?"),
      s("pv5", "Not by might", "Zechariah 4:1-14", "See the lampstand and olive trees.", "What does verse 6 say? Why would that encourage people rebuilding the temple?"),
    ],
  },
  {
    id: "lost-found", title: "Lost and Found", subtitle: "4 sessions · Luke 15", category: "Gospels & Acts", level: "Beginner", image: scene("prodigal-son"),
    blurb: "A sheep, a coin and two sons: the three parables Jesus told to people grumbling that he ate with sinners.",
    sessions: [
      s("lf1", "Who is listening", "Luke 15:1-7", "See why Jesus told these stories, and read the lost sheep.", "Who is complaining in verses 1–2? What does the shepherd do when he finds the sheep?"),
      s("lf2", "The lost coin", "Luke 15:8-10", "Read the second story.", "How hard does the woman search? Who rejoices?"),
      s("lf3", "The younger son", "Luke 15:11-24", "Follow the son who left.", "What does the father do while the son is “still far off”?", "What would it mean to come home?"),
      s("lf4", "The older son", "Luke 15:25-32", "Read the ending Jesus leaves open.", "Why is the older son angry? Does he go in? Who in verse 2 is he like?"),
    ],
  },
  {
    id: "davids-house", title: "David’s Household", subtitle: "6 sessions · choices and consequences", category: "Old Testament", level: "Intermediate", image: person("bathsheba"), people: ["david", "bathsheba", "absalom", "tamar", "solomon"],
    blurb: "After the victories, the hardest chapters: Bathsheba and Uriah, Nathan’s parable, Tamar, Absalom’s revolt and the crowning of Solomon.",
    sessions: [
      s("dh1", "The roof", "2 Samuel 11:1-17", "See how one sin leads to another.", "List David’s choices in order. Where could he have stopped?"),
      s("dh2", "You are the man", "2 Samuel 12:1-14", "Hear Nathan’s parable and David’s confession.", "Why does Nathan tell a story first? What does David say?", "Is there something you need to confess plainly?"),
      s("dh3", "Tamar", "2 Samuel 13:1-22", "Read a story Scripture does not soften.", "What does Tamar say to Amnon? What does David do, and not do, in verse 21?"),
      s("dh4", "Absalom steals hearts", "2 Samuel 15:1-12", "Watch a revolt grow.", "How does Absalom win people over?"),
      s("dh5", "O my son", "2 Samuel 18:24-33", "Hear a father’s grief.", "What does David ask first when the runners come? What does he cry?"),
      s("dh6", "Solomon crowned", "1 Kings 1:28-40", "See the promise kept.", "Who acts to make Solomon king? How do the people respond?"),
    ],
  },
  {
    id: "job-whirlwind", title: "Job: Faith in the Whirlwind", subtitle: "5 sessions · suffering and God", category: "Old Testament", level: "Intermediate", image: person("job"), people: ["job", "jobs-wife"],
    blurb: "A blameless man loses everything, argues honestly with God and hears him speak from the storm. Five readings for hard seasons.",
    sessions: [
      s("jw1", "Everything taken", "Job 1:1-22", "Read the first losses and Job’s response.", "What does Job do and say in verses 20–22?"),
      s("jw2", "Friends who sat", "Job 2:1-13", "See the second test and the friends’ arrival.", "What do the friends do well in verse 13?", "Who has sat with you in silence?"),
      s("jw3", "My Redeemer lives", "Job 19:23-27", "Hear Job’s hope in the middle of his complaint.", "What does Job want written down? What is he sure of?"),
      s("jw4", "Out of the whirlwind", "Job 38:1-18", "Hear the LORD answer.", "What kinds of questions does God ask? Does he explain Job’s suffering?"),
      s("jw5", "Now my eye sees you", "Job 42:1-17", "Read the ending.", "What has changed for Job (verse 5)? What does God say about the friends?", "What do you most want to say to God about suffering?"),
    ],
  },
];

/** Picture covers for existing plans. */
export const PLAN_IMAGES: Record<string, { image: string; people?: string[] }> = {
  abraham: { image: person("abraham"), people: ["abraham", "sarah", "isaac"] },
  joseph: { image: person("joseph"), people: ["joseph", "jacob", "benjamin"] },
  david: { image: person("david"), people: ["david", "saul", "goliath"] },
  ruth: { image: person("ruth"), people: ["ruth", "naomi", "boaz"] },
  jonah: { image: person("jonah"), people: ["jonah"] },
  exodus: { image: person("moses"), people: ["moses", "aaron", "miriam"] },
  "creation-fall": { image: person("adam"), people: ["adam", "eve", "cain", "abel", "noah"] },
  parables: { image: scene("good-samaritan") },
  "revelation-hope": { image: scene("throne-room") },
  "servant-songs": { image: person("isaiah"), people: ["isaiah"] },
  "acts-begins": { image: person("paul"), people: ["peter", "paul"] },
};
