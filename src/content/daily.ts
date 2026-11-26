import { R, type Ref } from "@/lib/refs";
// Authored list of references only; the text always comes from the installed edition.
// Mostly one or two verses (about two lines on the home card); a few of the best-known passages run to four.
export const DAILY: Ref[] = [
  "John 3:16", "Hebrews 11:1", "Psalm 23:1-3", "Micah 6:8", "Psalm 46:1", "Proverbs 3:5-6", "Isaiah 40:31", "Romans 8:28",
  "Philippians 4:6-7", "Psalm 19:1", "Matthew 5:9", "Lamentations 3:22-23", "John 1:1", "Ecclesiastes 3:1", "Psalm 139:14",
  "James 1:5", "Colossians 3:12", "Joshua 1:9", "Isaiah 41:10", "Matthew 11:28", "Romans 12:2", "2 Corinthians 5:17",
  "Galatians 5:22-23", "Psalm 119:105", "Jeremiah 29:11", "1 John 4:19", "Psalm 121:1-2", "Mark 1:15", "Genesis 1:1",
  "Isaiah 40:28-31", "Romans 8:38-39", "Matthew 6:33", "Psalm 37:4", "1 Corinthians 13:4-7",
].map((s) => R(s));
export function passageOfTheDay(d = new Date()): Ref {
  const day = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 86400000);
  return DAILY[day % DAILY.length];
}
