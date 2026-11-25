import { R, type Ref } from "@/lib/refs";
// Authored list of references only; the text always comes from the installed edition.
export const DAILY: Ref[] = [
  "Psalm 23", "Hebrews 11:1-3", "John 3:16-17", "Genesis 1:1-5", "Psalm 121", "Mark 1:14-15", "Micah 6:8", "Psalm 46:1-3",
  "Proverbs 3:5-6", "Isaiah 40:28-31", "Romans 8:38-39", "Philippians 4:6-7", "Psalm 19:1-4", "Matthew 5:3-10", "Lamentations 3:22-23",
  "John 1:1-5", "Ecclesiastes 3:1-8", "Psalm 139:1-6", "James 1:2-5", "Colossians 3:12-14",
].map((s) => R(s));
export function passageOfTheDay(d = new Date()): Ref {
  const day = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 86400000);
  return DAILY[day % DAILY.length];
}
