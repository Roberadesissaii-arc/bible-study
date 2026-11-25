# Book cover artwork — regeneration brief

The app now draws every book title itself, at the **top-left** of each cover, in the same type and position. Several current images also have a title painted into the artwork, which then shows twice. Re-generate the artwork **without any text** using the template below, save each file to `assets/bible-covers/<Book_Name>.jpg` (same names as now), and run:

```powershell
node scripts/covers.mjs
```

## Problems found in the current set (`assets/bible-covers/`)

| File | Issue |
| --- | --- |
| Hebrews.jpg | Title painted in and misspelled "HERBEWS" |
| Joshua.jpg | Painted title misspelled "JOSHUO" |
| Judges.jpg | Painted title says "GIDEON", not Judges |
| Luke.jpg | Painted title "Parable of Protithal Luke" (garbled) |
| Acts.jpg | Painted subtitle "Hoiy Spirost" (garbled) |
| Ruth.jpg | Painted "Ruth of Booz" |
| Ephesians.jpg | Painted word "FAITH" instead of the book name |
| Romans.jpg | Painted extra word "LAW" |
| 1_2_&_3_John.jpg | No illustration (light burst only); one image is shared by 1, 2 and 3 John |
| Ecclesiastes.jpg | Faint garbled text in the sky |
| Most others | Title painted in different places, sizes and fonts (top, bottom, left, right) |

## Style template (use for every book)

> Hand-drawn graphic-novel illustration with clean ink outlines and painterly colour, cinematic wide composition, 16:9 (2816×1536), dramatic but reverent light. **Absolutely no text, letters, numbers, captions, signatures or watermarks anywhere in the image.** Keep the **top-left third calm and fairly dark** (sky, shadow or wall) so a white title can sit there; put the main subject centre or right. Respectful depiction; no gore. Scene: {SCENE}

## Scenes

| Book | {SCENE} |
| --- | --- |
| Genesis | A single great tree in a green valley under a swirling galaxy, a winding path leading to it |
| Exodus | The sea parted into two towering walls of water, a long line of people crossing on dry ground |
| Leviticus | The golden ark of the covenant glowing softly inside a dim tent sanctuary |
| Numbers | A vast desert camp of tents at dawn, a pillar of fire on the horizon |
| Deuteronomy | An old Moses on a mountain ridge looking out over a promised land valley |
| Joshua | Priests blowing ram's horns before the walls of Jericho as dust rises |
| Judges | Gideon's small band holding torches and broken jars on a hill above a sleeping camp at night |
| Ruth | Ruth gleaning barley in golden fields at sunset, Boaz watching kindly from the edge |
| 1 Samuel | The boy Samuel kneeling by a lamp in the dark temple, listening |
| 2 Samuel | King David on a palace balcony above Jerusalem, crowned and pensive |
| 1 Kings | Solomon's white temple with crowds gathered in the courtyard, bright sky |
| 2 Kings | A chariot of fire and horses rising into a stormy sky, a cloak falling to a man below |
| 1 Chronicles | A great ancient tree whose branches hold glowing lamps, like a family tree |
| 2 Chronicles | A ruined temple at dusk, a grieving man among fallen stones |
| Ezra | A scribe reading from a scroll to a large crowd before the rebuilt temple |
| Nehemiah | Workers rebuilding a stone city wall with scaffolding, some holding tools and swords |
| Esther | Queen Esther approaching a king on his throne in a richly coloured palace hall |
| Job | A weathered man sitting alone under a vast storm sky, light breaking through |
| Psalms | David playing a harp in a sunlit field, birds lifting from the grass |
| Proverbs | A balanced scale holding a golden apple beside an ornate key on a dark table |
| Ecclesiastes | A hand reaching toward a sun setting over the sea, wind and mist drifting |
| Song of Solomon | Two young lovers holding hands in a flowering garden |
| Isaiah | Seraphim with six wings around a throne of light, a prophet bowing before it |
| Jeremiah | A potter shaping clay at a wheel while a weeping prophet watches |
| Lamentations | An overturned golden cup on wet stone in a dark ruined street |
| Ezekiel | A vast valley of dry bones beneath dramatic clouds, wind sweeping through |
| Daniel | Three young men standing unharmed in a blazing furnace with a fourth figure of light |
| Hosea | A man tenderly embracing a weeping woman in a simple home |
| Joel | Swarms of locusts darkening the sky over withered fields, a man looking up |
| Amos | A plumb line hanging against an old stone wall in morning light |
| Obadiah | A rocky mountain fortress city carved in red stone under circling birds |
| Jonah | A great fish rising from a stormy sea near a ship and a coastal city |
| Micah | A shepherd's lamp glowing on a dark road toward a small town on a hill |
| Nahum | Walls of a great city crumbling under lightning and rising floodwaters |
| Habakkuk | A watchman standing on a tower at night, looking over a sleeping city |
| Haggai | Builders laying foundation stones of a temple with scaffolding and timber |
| Zechariah | Two olive trees beside a golden lampstand on a white plain |
| Malachi | A refiner's fire glowing in a dark forge with silver melting in a crucible |
| Matthew | Jesus teaching from a hillside to a great crowd under a wide sky |
| Mark | Jesus standing in a boat calming waves while disciples hold on |
| Luke | A father running to embrace a returning son on a dusty road |
| John | Jesus with arms open in a beam of light in darkness, "light shining in the dark" |
| Acts | Disciples in an upper room with small flames above their heads |
| Romans | A cross standing beside an old balance scale and unrolled scrolls |
| 1 Corinthians | A human figure made of many different puzzle pieces, glowing joints |
| 2 Corinthians | A plain clay jar cracked open with golden light pouring out |
| Galatians | Two hands breaking free of heavy chains, links scattering |
| Ephesians | A soldier in full armour with a shield and sword, calm and ready |
| Philippians | A man writing a letter by candlelight in a prison cell, a small window above |
| Colossians | A figure of light at the centre of swirling stars and planets |
| 1 Thessalonians | An angel with a trumpet bursting through bright clouds |
| 2 Thessalonians | A blacksmith forging a sword at an anvil, sparks flying |
| 1 Timothy | An older mentor handing a scroll to a younger man in lamplight |
| 2 Timothy | An old man by a window passing on a lit lamp to a young man |
| Titus | A man pointing a younger leader toward a harbour town on a rocky island |
| Philemon | A hand passing a sealed letter across a table beside broken shackles |
| Hebrews | A temple curtain torn from top to bottom, light pouring through, a robed priest-like figure |
| James | A man working with his hands in a field, a mirror propped nearby catching light |
| 1 Peter | An anchor and cross resting on the floor of a calm sea |
| 2 Peter | A lone traveller with a lantern walking toward dawn breaking over the sea |
| 1 John | A beam of light breaking into darkness |
| 2 John | A lamp-lit doorway welcoming a traveller |
| 3 John | Two friends greeting at a house door with warm light inside |
| Jude | A guard standing firm on a city wall at dusk, a shield raised |
| Revelation | A radiant city descending from bright clouds over a glassy sea |
