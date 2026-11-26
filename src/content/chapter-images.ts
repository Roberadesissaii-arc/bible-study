// A picture for a chapter's card in the Bible Reader. Painted chapter pictures live in public/chapters/<BOOK>-<ch>.webp
// (scripts/paint-missing.mjs); where a scene painting already shows the chapter it is reused. Other chapters use
// their book's cover.
const PAINTED = new Set(["DAN-1", "DAN-3", "DAN-4", "DAN-5", "DAN-6", "DAN-9", "DAN-10", "DAN-11", "DAN-12",
  "OBA-1", "PHM-1", "2JN-1", "3JN-1", "JUD-1", "HAG-1", "HAG-2",
  ...Array.from({ length: 31 }, (_, i) => `PRO-${i + 1}`),
  "REV-2", "REV-3", "REV-19", "REV-22",
  ...Array.from({ length: 24 }, (_, i) => `JOS-${i + 1}`),
  ...Array.from({ length: 50 }, (_, i) => `GEN-${i + 1}`).filter((k) => k !== "GEN-1" && k !== "GEN-5")]);
const REUSED: Record<string, string> = {
  "DAN-2": "/scenes/great-statue.webp",
  "DAN-7": "/scenes/four-beasts.webp",
  "DAN-8": "/scenes/ram-and-goat.webp",
  "GEN-1": "/timeline/creation.webp", "GEN-5": "/timeline/enoch.webp",
  // Revelation's visions, in the order of the book
  "REV-1": "/scenes/seven-lampstands.webp", "REV-4": "/scenes/throne-room.webp", "REV-5": "/scenes/lamb-and-scroll.webp",
  "REV-6": "/scenes/four-horsemen.webp", "REV-7": "/scenes/great-multitude.webp", "REV-8": "/scenes/seven-angels.webp",
  "REV-9": "/scenes/locusts.webp", "REV-10": "/scenes/mighty-angel.webp", "REV-11": "/scenes/two-witnesses.webp",
  "REV-12": "/scenes/woman-and-dragon.webp", "REV-13": "/scenes/beast-from-earth.webp", "REV-14": "/scenes/lamb-on-zion.webp",
  "REV-15": "/scenes/seven-bowls.webp", "REV-16": "/scenes/bowls-poured.webp", "REV-17": "/scenes/babylon-the-great.webp",
  "REV-18": "/scenes/fall-of-babylon.webp", "REV-20": "/scenes/great-white-throne.webp", "REV-21": "/scenes/new-jerusalem.webp",
};
export const CHAPTER_IMAGES = [...[...PAINTED].map((k) => `/chapters/${k}.webp`), ...Object.values(REUSED)];

/** the chapter's own picture, or null when it only has its book's cover */
export function chapterImage(book: string, ch: number): string | null {
  const k = `${book}-${ch}`;
  return REUSED[k] ?? (PAINTED.has(k) ? `/chapters/${k}.webp` : null);
}
