// Eras used to group the people of the Bible (by each character’s `order`).
import type { Character } from "./characters";

export interface Era { id: string; title: string; blurb: string; from: number; to: number }
export const ERAS: Era[] = [
  { id: "beginning", title: "The beginning", blurb: "Creation, the first family and the flood", from: 0, to: 6 },
  { id: "patriarchs", title: "Abraham & Isaac", blurb: "The promise and the first generations", from: 6, to: 7 },
  { id: "tribes", title: "Jacob’s family", blurb: "Four mothers, twelve sons, twelve tribes", from: 7, to: 9 },
  { id: "exodus", title: "Exodus & wilderness", blurb: "Out of Egypt and through the desert", from: 9, to: 10 },
  { id: "judges", title: "Conquest & judges", blurb: "Into the land, and the judges who led it", from: 10, to: 10.6 },
  { id: "kings", title: "The kingdom", blurb: "Saul, David’s household and Solomon", from: 10.6, to: 12 },
  { id: "prophets", title: "Prophets & exile", blurb: "Voices to kings, captives and nations", from: 12, to: 16 },
  { id: "gospels", title: "The Gospels", blurb: "The people around Jesus", from: 16, to: 20 },
  { id: "church", title: "The early church", blurb: "The apostles carry the message out", from: 20, to: 1e9 },
];
export const eraOf = (c: Pick<Character, "order">) => ERAS.find((e) => c.order >= e.from && c.order < e.to)!;
