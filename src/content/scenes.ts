// Illustrated Bible scenes: parables, the prophets’ visions and the visions of Revelation.
// Images: public/scenes/<id>.webp (+ thumb/), built from assets/scenes by scripts/scenes.mjs.
// Extra views of the same scene are <id>-2, <id>-3 … Every illustration is an artist’s impression of the
// passage, not a literal depiction; symbolic visions are drawn as the text describes them.
import { R, overlaps, type Ref } from "@/lib/refs";

export type SceneGroup = "exodus" | "parables" | "prophets" | "revelation";
export interface Scene { id: string; title: string; group: SceneGroup; ref: Ref; caption: string; views: number; viewCaptions?: string[]; people?: string[] }

export const SCENE_GROUPS: { id: SceneGroup; title: string; blurb: string }[] = [
  { id: "exodus", title: "The exodus", blurb: "The plagues on Egypt and the way through the sea." },
  { id: "parables", title: "Parables of Jesus", blurb: "Stories Jesus told about the kingdom, the lost and the ready." },
  { id: "prophets", title: "Visions of the prophets", blurb: "What Isaiah, Ezekiel, Daniel and Zechariah saw." },
  { id: "revelation", title: "Revelation", blurb: "John’s visions, in the order of the book — from the lampstands to the new Jerusalem." },
];

const s = (id: string, group: SceneGroup, title: string, ref: string, caption: string, views = 1, people?: string[]): Scene => ({ id, group, title, ref: R(ref), caption, views, people });

export const SCENES: Scene[] = [
  // the exodus
  s("plague-blood", "exodus", "Water turned to blood", "Exodus 7:14-24", "Moses lifts the rod over the Nile, and the river turns to blood before Pharaoh.", 1, ["moses", "aaron"]),
  s("plague-frogs", "exodus", "Frogs", "Exodus 8:1-15", "Frogs come up from the river into the palace, the bedrooms and the ovens.", 1, ["moses", "aaron"]),
  s("plague-gnats", "exodus", "Lice", "Exodus 8:16-19", "The dust becomes lice; the magicians say, “This is God’s finger.”", 1, ["moses", "aaron"]),
  s("plague-flies", "exodus", "Swarms of flies", "Exodus 8:20-32", "Swarms fill the houses of Egypt, but not the land of Goshen.", 1, ["moses"]),
  s("plague-livestock", "exodus", "The livestock die", "Exodus 9:1-7", "The livestock of Egypt die, but not one of Israel’s.", 1, ["moses"]),
  s("plague-boils", "exodus", "Boils", "Exodus 9:8-12", "Ashes from the furnace become boils on people and animals; the magicians cannot stand before Moses.", 1, ["moses", "aaron"]),
  s("red-sea", "exodus", "Through the sea", "Exodus 14:15-31", "Moses stretches out his hand; the waters divide and Israel walks through on dry ground, with the pillar of fire behind.", 5, ["moses", "aaron", "miriam"]),

  // parables (Gospel order of telling is not fixed; grouped by theme)
  s("sower", "parables", "The sower", "Matthew 13:3-9", "Seed falls on the path, on rocky ground, among thorns and on good soil."),
  s("mustard-seed", "parables", "The mustard seed", "Matthew 13:31-32", "The smallest of seeds grows into a tree where the birds come and lodge."),
  s("two-builders", "parables", "The wise and foolish builders", "Matthew 7:24-27", "The house on the rock stands; the house on the sand falls when the floods come."),
  s("good-samaritan", "parables", "The good Samaritan", "Luke 10:30-37", "A Samaritan stops for the wounded man the priest and the Levite passed by."),
  s("lost-sheep", "parables", "The lost sheep", "Luke 15:3-7", "The shepherd leaves the ninety-nine and carries the lost one home on his shoulders."),
  s("lost-coin", "parables", "The lost coin", "Luke 15:8-10", "A woman lights a lamp and sweeps the house until she finds her coin."),
  s("prodigal-son", "parables", "The prodigal son", "Luke 15:11-32", "While he is still far off, his father sees him, runs, and embraces him."),
  { ...s("rich-man-lazarus", "parables", "The rich man and Lazarus", "Luke 16:19-31", "A beggar named Lazarus lies at the gate of a rich man who feasts every day.", 3),
    viewCaptions: ["Angels carry Lazarus to Abraham’s side (Luke 16:22).", "In Hades, the rich man calls to Abraham across a great gulf (Luke 16:23–26)."] },
  s("pharisee-tax-collector", "parables", "The Pharisee and the tax collector", "Luke 18:9-14", "One prays about himself; the other will not even lift his eyes: “God, be merciful to me, a sinner!”"),
  s("talents", "parables", "The talents", "Matthew 25:14-30", "A master entrusts his property to his servants before a long journey."),
  s("ten-virgins", "parables", "The ten virgins", "Matthew 25:1-13", "Five take oil with their lamps and five do not; at midnight the bridegroom comes and the door is shut.", 3),

  // prophets
  s("isaiah-seraphim", "prophets", "Isaiah’s vision of the seraphim", "Isaiah 6:1-8", "A seraph touches Isaiah’s lips with a live coal: “Your iniquity is taken away.”", 2, ["isaiah"]),
  s("peaceable-kingdom", "prophets", "The wolf and the lamb", "Isaiah 11:6-9", "The wolf lives with the lamb, the leopard lies down with the young goat, and a little child leads them.", 1, ["isaiah"]),
  s("ezekiel-wheels", "prophets", "Ezekiel’s living creatures and wheels", "Ezekiel 1:4-28", "Four living creatures with four faces, and wheels full of eyes, beneath the likeness of the glory of the LORD."),
  s("dry-bones", "prophets", "The valley of dry bones", "Ezekiel 37:1-14", "Ezekiel prophesies, the bones come together, and breath enters them.", 2),
  s("great-statue", "prophets", "Nebuchadnezzar’s statue", "Daniel 2:31-45", "A stone cut without hands strikes the statue on its feet of iron and clay.", 2, ["daniel", "nebuchadnezzar"]),
  s("great-tree", "prophets", "The great tree", "Daniel 4:10-17", "A tree reaching to the sky, seen to the ends of the earth, is cut down at a watcher’s word; only its stump remains, bound with iron and bronze.", 1, ["daniel", "nebuchadnezzar"]),
  s("four-beasts", "prophets", "Daniel’s four beasts", "Daniel 7:1-8", "A lion with eagle’s wings, a bear, a four-headed leopard and a terrible beast rise from the sea.", 3, ["daniel"]),
  s("ancient-of-days", "prophets", "The Ancient of Days", "Daniel 7:9-14", "Thrones are set and the Ancient of Days takes his seat; a stream of fire flows before him, and one like a son of man comes with the clouds of the sky.", 1, ["daniel"]),
  s("ram-and-goat", "prophets", "The ram and the goat", "Daniel 8:1-8", "A goat with one great horn charges the two-horned ram and throws it down.", 2, ["daniel"]),
  s("awake-and-shine", "prophets", "Those who are wise shall shine", "Daniel 12:1-3", "Michael the great prince stands up; many who sleep in the dust awake, and those who are wise shine like the stars for ever.", 1, ["daniel"]),
  s("lampstand-olive-trees", "prophets", "The lampstand and two olive trees", "Zechariah 4:1-14", "“Not by might, nor by power, but by my Spirit,” says the LORD of Armies."),
  s("prophets-fulfilled", "prophets", "Moses and all the prophets", "Luke 24:25-27", "Beginning from Moses and all the prophets, Jesus explains the things concerning himself in all the Scriptures."),

  // Revelation, in the order of the book
  s("seven-lampstands", "revelation", "One like a son of man among the lampstands", "Revelation 1:12-18", "John turns to see the voice and sees seven golden lampstands and one like a son of man among them."),
  s("throne-room", "revelation", "The throne in heaven", "Revelation 4:1-11", "A throne set in heaven, a rainbow around it, twenty-four elders and four living creatures crying “Holy, holy, holy.”", 3),
  s("lamb-and-scroll", "revelation", "The Lamb takes the scroll", "Revelation 5:1-7", "Only the Lamb, standing as though slain, is worthy to open the scroll with seven seals.", 4),
  s("worship-of-the-lamb", "revelation", "Worthy is the Lamb", "Revelation 5:8-14", "Thousands of thousands of angels sing, “Worthy is the Lamb who has been killed.”", 2),
  s("four-horsemen", "revelation", "The four horsemen", "Revelation 6:1-8", "White, red, black and pale horses ride out as the first four seals are opened."),
  s("souls-under-altar", "revelation", "Souls under the altar", "Revelation 6:9-10", "At the fifth seal John sees the souls of those killed for the word of God crying out, “How long?”", 3),
  s("white-robes", "revelation", "Given white robes", "Revelation 6:11", "A long white robe is given to each of them, and they are told to rest a little longer."),
  s("sixth-seal", "revelation", "The sixth seal", "Revelation 6:12-17", "A great earthquake; the sun becomes black, the moon like blood, and the stars fall.", 3),
  s("sealing", "revelation", "The servants of God sealed", "Revelation 7:1-8", "An angel with the seal of the living God marks God’s servants on their foreheads."),
  s("great-multitude", "revelation", "A great multitude", "Revelation 7:9-17", "A crowd no one could count, from every nation, in white robes with palm branches.", 3),
  s("seven-angels", "revelation", "Seven angels with seven trumpets", "Revelation 8:1-2", "Silence in heaven for half an hour; seven trumpets are given to the seven angels.", 2),
  s("golden-censer", "revelation", "The golden censer", "Revelation 8:3-5", "The smoke of the incense rises with the prayers of the saints; the censer is thrown to the earth.", 3),
  s("trumpets", "revelation", "The first trumpets", "Revelation 8:6-13", "Hail and fire, a burning mountain, a falling star, and a third of the sun darkened.", 3),
  s("locusts", "revelation", "The bottomless pit", "Revelation 9:1-11", "A star is given the key to the pit, and locusts come out of the smoke."),
  s("mighty-angel", "revelation", "The mighty angel", "Revelation 10:1-7", "An angel clothed with a cloud, a rainbow on his head, one foot on the sea and one on the land."),
  s("little-scroll", "revelation", "Eating the little scroll", "Revelation 10:8-11", "Sweet as honey in the mouth, bitter in the stomach: “You must prophesy again.”"),
  s("two-witnesses", "revelation", "The two witnesses", "Revelation 11:3-12", "Two witnesses prophesy in sackcloth; after three and a half days the breath of life enters them."),
  s("seventh-trumpet", "revelation", "The seventh trumpet", "Revelation 11:15-19", "“The kingdom of the world has become the Kingdom of our Lord.” The temple opens and the ark is seen."),
  s("woman-and-dragon", "revelation", "The woman and the dragon", "Revelation 12:1-6", "A woman clothed with the sun, and a great red dragon waiting to devour her child."),
  s("beast-from-earth", "revelation", "The beast from the earth", "Revelation 13:11-15", "It makes fire come down from the sky and deceives those who dwell on the earth."),
  s("lamb-on-zion", "revelation", "The Lamb on Mount Zion", "Revelation 14:1-5", "The Lamb stands on Mount Zion with the 144,000, who sing a new song."),
  s("three-angels", "revelation", "Three angels", "Revelation 14:6-11", "An angel flies in mid heaven with an eternal gospel for every nation; two more follow.", 3),
  s("harvest", "revelation", "The harvest of the earth", "Revelation 14:14-20", "A sharp sickle, the harvest of the earth, and the vine of the earth gathered."),
  s("seven-bowls", "revelation", "Seven angels with seven bowls", "Revelation 15:5-8", "The temple fills with smoke from the glory of God; seven golden bowls are given to the angels."),
  s("bowls-poured", "revelation", "The bowls poured out", "Revelation 16:1-11", "The bowls are poured on the earth, the sea, the rivers and the sun."),
  s("kings-from-the-east", "revelation", "The river dried up", "Revelation 16:12-16", "The Euphrates dries up to prepare the way for the kings from the east; they gather at Armageddon.", 2),
  s("babylon-the-great", "revelation", "Babylon the great", "Revelation 17:1-6", "A woman on a scarlet beast, holding a golden cup."),
  s("fall-of-babylon", "revelation", "Babylon has fallen", "Revelation 18:1-19", "Kings and merchants weep as they see the smoke of her burning."),
  s("wedding-supper", "revelation", "The marriage supper of the Lamb", "Revelation 19:6-9", "“Blessed are those who are invited to the wedding supper of the Lamb.”"),
  s("rider-on-white-horse", "revelation", "The rider on the white horse", "Revelation 19:11-16", "Faithful and True, called the Word of God; on his robe: King of kings and Lord of lords."),
  s("beast-defeated", "revelation", "The beast defeated", "Revelation 19:19-21", "The beast and the false prophet are captured; their armies are overthrown."),
  s("great-white-throne", "revelation", "The great white throne", "Revelation 20:11-15", "The dead, great and small, stand before the throne, and the books are opened."),
  s("new-jerusalem", "revelation", "The new Jerusalem", "Revelation 21:1-22:5", "A new heaven and a new earth; the river of the water of life and the tree of life."),
];

export const getScene = (id: string) => SCENES.find((x) => x.id === id);
/** Image path for a scene; k = 1 is the main view, 2… are extra views. */
export const sceneImg = (id: string, size: "thumb" | "full" = "full", k = 1) => `/scenes/${size === "thumb" ? "thumb/" : ""}${id}${k > 1 ? `-${k}` : ""}.webp`;
export const scenesFor = (ref: Ref) => SCENES.filter((x) => overlaps(x.ref, ref));
export const scenesOfPerson = (id: string) => SCENES.filter((x) => x.people?.includes(id));
