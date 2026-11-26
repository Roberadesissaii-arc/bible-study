// Narrated chapters: one narrator reads the chapter word for word (World English Bible), performing it like a
// master storyteller — when someone speaks, the narrator gives the line its character (a king's fury, a herald's
// proclamation, quiet courage) in the same voice. No sound effects; a short opening sound marks the entrance.
// Made by scripts/drama-make.ts, saved to Supabase Storage (drama/<id>.mp3 + .json), played in the Bible Reader.
// Each verse's text, with the [performance directions] removed, must be the WEB text exactly (tests/dramas.test.ts).
// Keep directions SHORT (a few words, like [whispers] or [slowly]): a long, sentence-like direction can be read aloud.
// No imports: the page, the server and the maker script all read this file.

export interface Drama {
  id: string; book: string; ch: number; title: string; blurb: string;
  narrator: { name: string; voice: string; stability: number };
  /** a short sound at the very start; the narrator enters at `enterAt` seconds, while it is still ringing */
  intro: { prompt: string; seconds: number; enterAt: number; volume: number };
  /** chapter sections, for the scene chips (first verse of each) */
  scenes: { id: string; title: string; from: number; to: number }[];
  /** verse number → the verse as performed: WEB words with [directions] */
  verses: [number, string][];
}

export const DRAMAS: Drama[] = [
  {
    id: "DAN-3", book: "DAN", ch: 3, title: "The fiery furnace",
    blurb: "Daniel 3 read aloud, every word, by one narrator — the king’s fury, the herald’s command and the three young men’s courage in a single voice.",
    narrator: { name: "George", voice: "JBFqnCBsd6RMkjVDRZzb", stability: 0.3 },
    intro: { prompt: "A warm cinematic opening: one soft low drum hit and a gentle string chord that swells for two seconds, then holds and slowly fades away over the last four seconds with a long natural reverb tail, ancient and reverent, no melody", seconds: 7, enterAt: 1.8, volume: 0.42 },
    scenes: [
      { id: "image", title: "The golden image", from: 1, to: 7 },
      { id: "accused", title: "The accusation", from: 8, to: 12 },
      { id: "answer", title: "But if not", from: 13, to: 18 },
      { id: "furnace", title: "Into the furnace", from: 19, to: 23 },
      { id: "fourth", title: "The fourth man", from: 24, to: 27 },
      { id: "praise", title: "No other god", from: 28, to: 30 },
    ],
    verses: [
      [1, "[warm, low, drawing the listener in] Nebuchadnezzar the king made an image of gold… whose height was sixty cubits, and its width six cubits. [a beat] He set it up in the plain of Dura, in the province of Babylon."],
      [2, "[building, the scale growing] Then Nebuchadnezzar the king sent to gather together the local governors, the deputies, and the governors, the judges, the treasurers, the counselors, the sheriffs, and all the rulers of the provinces, to come to the dedication of the image which Nebuchadnezzar the king had set up."],
      [3, "Then the local governors, the deputies, and the governors, the judges, the treasurers, the counselors, the sheriffs, and all the rulers of the provinces were gathered together to the dedication of the image that Nebuchadnezzar the king had set up; [quieter, a hush falling] and they stood… before the image that Nebuchadnezzar had set up."],
      [4, "Then the herald cried aloud, [proclaiming, loud and ceremonial] “To you it is commanded, peoples, nations, and languages,"],
      [5, "that whenever you hear the sound of the horn, flute, zither, lyre, harp, pipe, and all kinds of music, you fall down and worship the golden image that Nebuchadnezzar the king has set up."],
      [6, "[slower, menacing] Whoever doesn’t fall down and worship… shall be cast into the middle of a burning fiery furnace — the same hour.”"],
      [7, "[narrating, awed] Therefore at that time, when all the peoples heard the sound of the horn, flute, zither, lyre, harp, pipe, and all kinds of music, all the peoples, the nations, and the languages fell down… and worshiped the golden image that Nebuchadnezzar the king had set up."],
      [8, "[tension rising] Therefore at that time… certain Chaldeans came near, and brought accusation against the Jews."],
      [9, "They answered Nebuchadnezzar the king, [smooth, flattering] “O king, live for ever!"],
      [10, "You, O king, have made a decree that every man who hears the sound of the horn, flute, zither, lyre, harp, pipe, and all kinds of music shall fall down and worship the golden image;"],
      [11, "[pointed] and whoever doesn’t fall down and worship shall be cast into the middle of a burning fiery furnace."],
      [12, "[low, accusing] There are certain Jews whom you have appointed over the affairs of the province of Babylon: Shadrach, Meshach, and Abednego. These men, O king, have not respected you. They don’t serve your gods, and don’t worship the golden image which you have set up.”"],
      [13, "[low, grave, tension building] Then Nebuchadnezzar… in rage and fury… commanded that Shadrach, Meshach, and Abednego be brought. [a beat, quieter] Then these men were brought before the king."],
      [14, "Nebuchadnezzar answered them, [cold, slow, dangerously calm] “Is it true… Shadrach, Meshach, and Abednego… that you don’t serve my gods — and you don’t worship the golden image which I have set up?"],
      [15, "[leaning in, almost reasonable] Now if you are ready whenever you hear the sound of the horn, flute, zither, lyre, harp, pipe, and all kinds of music to fall down and worship the image which I have made — good; [rising, the threat sharpening] but if you don’t worship, you shall be cast the same hour into the middle of a burning fiery furnace. [a breath, then mocking, almost shouting] Who is that god who will deliver you out of my hands?”"],
      [16, "[long pause] [very quietly] Shadrach, Meshach, and Abednego answered the king, [calm, unafraid] “Nebuchadnezzar… we have no need to answer you in this matter."],
      [17, "[steady, gathering strength with every phrase] If it happens, our God whom we serve is able to deliver us from the burning fiery furnace; [firm, certain] and he will deliver us out of your hand, O king."],
      [18, "[slowly… every word weighed] But if not… [a breath] let it be known to you, O king… that we will not serve your gods — or worship the golden image which you have set up.”"],
      [19, "[urgent, darker] Then Nebuchadnezzar was full of fury, and the form of his appearance was changed against Shadrach, Meshach, and Abednego. He spoke, and commanded that they should heat the furnace seven times more than it was usually heated."],
      [20, "[fast, urgent] He commanded certain mighty men who were in his army to bind Shadrach, Meshach, and Abednego, and to cast them into the burning fiery furnace."],
      [21, "Then these men were bound… in their pants, their tunics, and their mantles, and their other clothes, and were cast into the middle of the burning fiery furnace."],
      [22, "[intense] Therefore because the king’s commandment was urgent, and the furnace exceedingly hot… the flame of the fire killed those men who took up Shadrach, Meshach, and Abednego."],
      [23, "[slow, grave] These three men… Shadrach, Meshach, and Abednego… fell down bound into the middle of the burning fiery furnace."],
      [24, "[long pause] [astonished] Then Nebuchadnezzar the king was astonished, and rose up in haste. He spoke and said to his counselors, [stunned] “Didn’t we cast three men bound into the middle of the fire?” [narrating] They answered the king, [nervous] “True, O king.”"],
      [25, "He answered, [in awe, almost whispering] “Look… I see four men loose, walking in the middle of the fire, and they are unharmed. [trembling] The appearance of the fourth… is like a son of the gods.”"],
      [26, "Then Nebuchadnezzar came near to the mouth of the burning fiery furnace. He spoke and said, [calling out, humbled] “Shadrach, Meshach, and Abednego, you servants of the Most High God, come out, and come here!” [a beat, wonder] Then Shadrach, Meshach, and Abednego came out of the middle of the fire."],
      [27, "[amazed] The local governors, the deputies, and the governors, and the king’s counselors, being gathered together, saw these men, that the fire had no power on their bodies. The hair of their head wasn’t singed. Their pants weren’t changed. [softly] The smell of fire… wasn’t even on them."],
      [28, "Nebuchadnezzar spoke and said, [overwhelmed, proclaiming] “Blessed be the God of Shadrach, Meshach, and Abednego, who has sent his angel and delivered his servants who trusted in him, and have changed the king’s word, and have yielded their bodies, that they might not serve nor worship any god except their own God."],
      [29, "[commanding] Therefore I make a decree that every people, nation, and language which speak anything evil against the God of Shadrach, Meshach, and Abednego shall be cut in pieces, and their houses shall be made a dunghill, [quieter, with conviction] because there is no other god… who is able to deliver like this.”"],
      [30, "[warm, concluding] Then the king promoted Shadrach, Meshach, and Abednego in the province of Babylon."],
    ],
  },
];

export const dramaFor = (book: string, ch: number) => DRAMAS.find((d) => d.book === book && d.ch === ch);
/** what is spoken, without the [directions] */
export const spokenText = (s: string) => s.replace(/\[[^\]]*\]/g, " ").replace(/\s+/g, " ").trim();
/** what the player reads from storage alongside the audio: when each scene and verse starts */
export interface DramaTrack { id: string; duration: number; scenes: { id: string; title: string; verses: string; t: number }[]; verses: { v: number; t: number }[]; peaks?: number[] }
