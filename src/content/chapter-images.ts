// A picture for a chapter's card in the Bible Reader. Most chapter paintings use public/chapters/<BOOK>-<ch>.webp.
// Scene art and versioned Reader illustrations have explicit paths. Chapters without art use their book's cover.
const PAINTED = new Set(["2JN-1", "3JN-1",
  "RUT-1", "RUT-2", "RUT-3", "RUT-4",
  "1JN-1", "1JN-2", "1JN-3", "1JN-4", "1JN-5",
  ...Array.from({ length: 8 }, (_, i) => `SNG-${i + 1}`),
  ...Array.from({ length: 48 }, (_, i) => `EZK-${i + 1}`),
  ...Array.from({ length: 14 }, (_, i) => `HOS-${i + 1}`),
  "JOL-1", "JOL-2", "JOL-3",
  ...Array.from({ length: 9 }, (_, i) => `AMO-${i + 1}`),
  "JON-1", "JON-2", "JON-3", "JON-4",
  ...Array.from({ length: 7 }, (_, i) => `MIC-${i + 1}`),
  "NAM-1", "NAM-2", "NAM-3",
  "HAB-1", "HAB-2", "HAB-3",
  "ZEP-1", "ZEP-2", "ZEP-3",
  ...Array.from({ length: 52 }, (_, i) => `JER-${i + 1}`),
  ...Array.from({ length: 14 }, (_, i) => `ZEC-${i + 1}`),
  "MAL-1", "MAL-2", "MAL-3", "MAL-4",
  ...Array.from({ length: 150 }, (_, i) => `PSA-${i + 1}`),
  "LAM-1", "LAM-2", "LAM-3", "LAM-4", "LAM-5",
  ...Array.from({ length: 28 }, (_, i) => `MAT-${i + 1}`),
  ...Array.from({ length: 24 }, (_, i) => `LUK-${i + 1}`),
  ...Array.from({ length: 21 }, (_, i) => `JHN-${i + 1}`),
  ...Array.from({ length: 13 }, (_, i) => `HEB-${i + 1}`),
  "JAS-1", "JAS-2", "JAS-3", "JAS-4", "JAS-5",
  ...Array.from({ length: 5 }, (_, i) => `1PE-${i + 1}`),
  "2PE-1", "2PE-2", "2PE-3",
  ...Array.from({ length: 6 }, (_, i) => `1TI-${i + 1}`),
  "2TI-1", "2TI-2", "2TI-3", "2TI-4",
  ...Array.from({ length: 16 }, (_, i) => `MRK-${i + 1}`),
  ...Array.from({ length: 16 }, (_, i) => `ROM-${i + 1}`),
  ...Array.from({ length: 16 }, (_, i) => `1CO-${i + 1}`),
  ...Array.from({ length: 13 }, (_, i) => `2CO-${i + 1}`),
  ...Array.from({ length: 6 }, (_, i) => `GAL-${i + 1}`),
  ...Array.from({ length: 6 }, (_, i) => `EPH-${i + 1}`),
  "PHP-1", "PHP-2", "PHP-3", "PHP-4",
  "COL-1", "COL-2", "COL-3", "COL-4",
  "1TH-1", "1TH-2", "1TH-3", "1TH-4", "1TH-5",
  "2TH-1", "2TH-3",
  "TIT-1", "TIT-3",
  ...Array.from({ length: 28 }, (_, i) => `ACT-${i + 1}`),
  ...Array.from({ length: 66 }, (_, i) => `ISA-${i + 1}`),
  ...Array.from({ length: 40 }, (_, i) => `EXO-${i + 1}`),
  ...Array.from({ length: 27 }, (_, i) => `LEV-${i + 1}`),
  ...Array.from({ length: 36 }, (_, i) => `NUM-${i + 1}`),
  ...Array.from({ length: 34 }, (_, i) => `DEU-${i + 1}`),
  ...Array.from({ length: 21 }, (_, i) => `JDG-${i + 1}`),
  ...Array.from({ length: 31 }, (_, i) => `1SA-${i + 1}`),
  ...Array.from({ length: 24 }, (_, i) => `2SA-${i + 1}`),
  ...Array.from({ length: 22 }, (_, i) => `1KI-${i + 1}`),
  ...Array.from({ length: 25 }, (_, i) => `2KI-${i + 1}`),
  ...Array.from({ length: 29 }, (_, i) => `1CH-${i + 1}`),
  ...Array.from({ length: 36 }, (_, i) => `2CH-${i + 1}`),
  ...Array.from({ length: 10 }, (_, i) => `EZR-${i + 1}`),
  ...Array.from({ length: 13 }, (_, i) => `NEH-${i + 1}`),
  ...Array.from({ length: 10 }, (_, i) => `EST-${i + 1}`),
  ...Array.from({ length: 42 }, (_, i) => `JOB-${i + 1}`),
  ...Array.from({ length: 12 }, (_, i) => `ECC-${i + 1}`),
  ...Array.from({ length: 31 }, (_, i) => `PRO-${i + 1}`),
  ...Array.from({ length: 24 }, (_, i) => `JOS-${i + 1}`),
  ...Array.from({ length: 50 }, (_, i) => `GEN-${i + 1}`).filter((k) => k !== "GEN-1" && k !== "GEN-5")]);
const ART_PATHS: Record<string, string> = {
  ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`DAN-${i + 1}`, `/chapters/DAN-${i + 1}-reader.webp`])),
  "GEN-1": "/timeline/creation.webp", "GEN-5": "/timeline/enoch.webp",
  "JUD-1": "/chapters/JUD-1-reader.webp",
  "HAG-1": "/chapters/HAG-1-reader.webp",
  "HAG-2": "/chapters/HAG-2-reader.webp",
  "OBA-1": "/chapters/OBA-1-reader.webp",
  "PHM-1": "/chapters/PHM-1-reader.webp",
  "2TH-2": "/chapters/2TH-2-reader.webp",
  "TIT-2": "/chapters/TIT-2-reader.webp",
  ...Object.fromEntries(Array.from({ length: 22 }, (_, i) => [`REV-${i + 1}`, `/chapters/REV-${i + 1}-reader.webp`])),
};
export const CHAPTER_IMAGES = [...[...PAINTED].map((k) => `/chapters/${k}.webp`), ...Object.values(ART_PATHS)];

/** the chapter's own picture, or null when it only has its book's cover */
export function chapterImage(book: string, ch: number): string | null {
  const k = `${book}-${ch}`;
  return ART_PATHS[k] ?? (PAINTED.has(k) ? `/chapters/${k}.webp` : null);
}

/** a picture with its small copy for narrow screens: every /chapters/ and /covers/ picture has a 640 px one in thumb/
 *  (the listen card is at most ~900 px wide; on a phone the small copy is enough). Audit F15. */
export function withThumb(src: string): { src: string; srcSet?: string; sizes?: string } {
  const m = /^\/(chapters|covers)\/([^/]+\.webp)$/.exec(src);
  return m ? { src, srcSet: `/${m[1]}/thumb/${m[2]} 640w, ${src} 1600w`, sizes: "(max-width: 600px) 100vw, 900px" } : { src };
}
