import type { ReactNode } from "react";
import covers from "@/data/covers.json";
import { getBook } from "@/lib/refs";

const MAP = covers as Record<string, string>;
// where to aim the crop in tall cards, for covers whose people sit well right of centre (default: the middle)
const FOCUS: Record<string, string> = { COL: "76% 50%", "1TH": "74% 50%", HOS: "76% 50%", JOB: "62% 50%", DAN: "80% 50%", "1SA": "70% 50%", PSA: "68% 50%", JHN: "86% 50%", SNG: "70% 50%", RUT: "62% 50%", EST: "30% 50%", ISA: "88% 50%", LUK: "72% 50%", MAT: "70% 50%" };
export const coverSrc = (book: string, size: "thumb" | "full" = "thumb") => {
  const id = MAP[book];
  return id ? (size === "thumb" ? `/covers/thumb/${id}.webp` : `/covers/${id}.webp`) : null;
};

/** Book artwork with the title always drawn by the app at the top, on a legible gradient. */
/** priority: the page's main picture (Home's hero): loaded at once and first, the small copy on narrow screens (F15) */
export function BookCover({ book, size = "thumb", title = true, className = "", children, priority = false, sizes }: { book: string; size?: "thumb" | "full"; title?: boolean; className?: string; children?: ReactNode; priority?: boolean; sizes?: string }) {
  const b = getBook(book);
  const src = coverSrc(book, size);
  return (
    <div className={`cover ${className}`}>
      {src ? <img src={src} alt="" loading={priority ? "eager" : "lazy"} decoding={priority ? "sync" : "async"} fetchPriority={priority ? "high" : "auto"}
        srcSet={size === "full" && sizes ? `${coverSrc(book, "thumb")} 640w, ${src} 1600w` : undefined} sizes={size === "full" ? sizes : undefined}
        draggable={false} style={FOCUS[MAP[book]] ? { objectPosition: FOCUS[MAP[book]] } : undefined} /> : <div className="cover-blank" />}
      <div className="cover-shade" aria-hidden />
      {title && b && (
        <div className="cover-title">
          <span className="cover-kicker">{b.testament === "OT" ? "Old Testament" : "New Testament"}</span>
          <span className="cover-name">{b.name}</span>
        </div>
      )}
      {children}
    </div>
  );
}
