// The traditional sections of the 66 books, used by the Library and the reading planner.
import { BOOKS, getBook } from "@/lib/refs";

export interface Section { name: string; from: string; to: string; blurb: string }
export const SECTIONS: Section[] = [
  { name: "Law", from: "GEN", to: "DEU", blurb: "Beginnings, the exodus and the covenant at Sinai" },
  { name: "History", from: "JOS", to: "EST", blurb: "Israel in the land, the kingdoms, exile and return" },
  { name: "Poetry & Wisdom", from: "JOB", to: "SNG", blurb: "Prayer, song and reflection on life" },
  { name: "Major Prophets", from: "ISA", to: "DAN", blurb: "The longer prophetic books" },
  { name: "Minor Prophets", from: "HOS", to: "MAL", blurb: "Twelve shorter prophetic books" },
  { name: "Gospels", from: "MAT", to: "JHN", blurb: "Four accounts of Jesus’ life, death and resurrection" },
  { name: "Acts", from: "ACT", to: "ACT", blurb: "The early church, from Jerusalem toward Rome" },
  { name: "Paul’s Letters", from: "ROM", to: "PHM", blurb: "Letters to churches and to individuals" },
  { name: "General Letters", from: "HEB", to: "JUD", blurb: "Letters to the wider church" },
  { name: "Revelation", from: "REV", to: "REV", blurb: "Prophecy and vision" },
];
export const sectionBooks = (s: { from: string; to: string }) => BOOKS.slice(getBook(s.from)!.order - 1, getBook(s.to)!.order);
