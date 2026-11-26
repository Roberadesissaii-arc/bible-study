// Bible Cinema — Daniel 9, "Daniel’s Prayer". Script v1 (27 Nov 2026). A prayer chapter: the prayer is performed in
// Scripture’s words (shortened), then Gabriel’s answer — no invented events.
import type { Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";

export const DAN_9: Episode = {
  id: "DAN-9", version: 1, title: "Daniel’s Prayer", translation: "WEB", refs: ["DAN 9:1-27"], genre: "prophecy", status: "published",
  synopsis: "Reading Jeremiah’s seventy years, the old prophet turns to God in sackcloth and confession: “Lord, hear. Lord, forgive.” While he is still praying, Gabriel comes with the vision of seventy weeks.",
  setting: "Babylon, in the first year of Darius the Mede; Daniel’s room at the time of the evening offering.",
  disclaimer: "Daniel’s Prayer is a dramatized adaptation inspired by Daniel chapter 9. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:george", daniel: "daniel@old", gabriel: "support:heavenly" },
  sounds: DANIEL_SOUNDS,
  mix: { duckMusic: 9, duckEnvironment: 6, musicGain: 9, environmentGain: 5 },
  scenes: [
    {
      id: "s1", title: "Seventy years", ref: "DAN 9:1-19", purpose: "Scripture read, and a prayer of confession.", preset: "small-house",
      beds: [
        { id: "b1-room", layer: "environment", sound: "loc-dan-room", gain: -26, lead: 1.5, fadeIn: 1.5, fadeOut: 2, loop: true },
        { id: "b1-faith", layer: "music", sound: "mus-dan-faith", gain: -18, from: "1.3", fadeIn: 4, fadeOut: 3, duck: true },
      ],
      beats: [
        { id: "1.0", kind: "narration", who: "narrator", text: "[quietly] Daniel’s Prayer. A dramatized adaptation, inspired by Daniel chapter nine.", cls: "dramatized", why: "Required disclaimer.", gap: 1.5 },
        { id: "1.1", kind: "sfx", sound: "dan-scroll", cls: "action-interpreted", why: "He understood by the books (9:2); the scroll is staging.", distance: "close" },
        { id: "1.2", kind: "line", who: "daniel", text: "[old, reading slowly] I, Daniel, understood by the books the number of the years about which the LORD’s word came to Jeremiah the prophet for the accomplishing of the desolations of Jerusalem, even seventy years.", cls: "scripture-exact", ref: "DAN 9:2", distance: "close" },
        { id: "1.3", kind: "line", who: "daniel", text: "[praying, humbled] Oh, Lord, the great and dreadful God, who keeps covenant and loving kindness with those who love him and keep his commandments, we have sinned, and have dealt perversely, and have done wickedly, and have rebelled.", cls: "scripture-exact", ref: "DAN 9:4-5", distance: "intimate" },
        { id: "1.4", kind: "line", who: "daniel", text: "To the Lord our God belong mercies and forgiveness, for we have rebelled against him.", cls: "scripture-exact", ref: "DAN 9:9", distance: "intimate", gap: 1.0 },
        { id: "1.5", kind: "line", who: "daniel", text: "[pleading] We do not present our petitions before you for our righteousness, but for your great mercies’ sake.", cls: "scripture-exact", ref: "DAN 9:18", distance: "intimate", gap: 0.8 },
        { id: "1.6", kind: "line", who: "daniel", text: "[urgent, breaking] Lord, hear. Lord, forgive. Lord, listen and do. Don’t defer, for your own sake, my God, because your city and your people are called by your name.", cls: "scripture-exact", ref: "DAN 9:19", distance: "intimate", gap: 2.0 },
      ],
    },
    {
      id: "s2", title: "Seventy weeks", ref: "DAN 9:20-27", purpose: "Gabriel’s answer: greatly beloved.", preset: "small-house",
      beds: [
        { id: "b2-room", layer: "environment", sound: "loc-dan-room", gain: -28, fadeIn: 1, fadeOut: 3, loop: true },
        { id: "b2-wonder", layer: "music", sound: "mus-dan-wonder", gain: -15, fadeIn: 3, fadeOut: 4, tail: 3, duck: true },
      ],
      beats: [
        { id: "2.1", kind: "narration", who: "narrator", text: "[hushed] While I was speaking in prayer, the man Gabriel, whom I had seen in the vision at the beginning, being caused to fly swiftly, touched me about the time of the evening offering.", cls: "scripture-paraphrase", ref: "DAN 9:21", why: "9:21, lightly shortened; kept in Daniel’s first person as in Scripture.", gap: 0.8 },
        { id: "2.2", kind: "line", who: "gabriel", text: "[calm, warm] Daniel, I have now come to give you wisdom and understanding. At the beginning of your petitions the commandment went out, and I have come to tell you, for you are greatly beloved.", cls: "scripture-exact", ref: "DAN 9:22-23", distance: "near" },
        { id: "2.3", kind: "line", who: "gabriel", text: "[grave] Seventy weeks are decreed on your people and on your holy city, to finish disobedience, to make an end of sins, to make reconciliation for iniquity, to bring in everlasting righteousness, to seal up vision and prophecy, and to anoint the most holy.", cls: "scripture-exact", ref: "DAN 9:24", distance: "near" },
        { id: "2.4", kind: "line", who: "gabriel", text: "Know therefore and discern that from the going out of the commandment to restore and build Jerusalem to the Anointed One, the prince, will be seven weeks and sixty-two weeks.", cls: "scripture-exact", ref: "DAN 9:25", distance: "near" },
        { id: "2.5", kind: "line", who: "gabriel", text: "After the sixty-two weeks the Anointed One will be cut off, and will have nothing.", cls: "scripture-exact", ref: "DAN 9:26", distance: "near", gap: 3.0 },
      ],
    },
  ],
};
