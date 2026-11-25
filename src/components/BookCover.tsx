import type { ReactNode } from "react";
import covers from "@/data/covers.json";
import { getBook } from "@/lib/refs";

const MAP = covers as Record<string, string>;
export const coverSrc = (book: string, size: "thumb" | "full" = "thumb") => {
  const id = MAP[book];
  return id ? (size === "thumb" ? `/covers/thumb/${id}.webp` : `/covers/${id}.webp`) : null;
};

/** Book artwork with the title always drawn by the app at the top, on a legible gradient. */
export function BookCover({ book, size = "thumb", title = true, className = "", children }: { book: string; size?: "thumb" | "full"; title?: boolean; className?: string; children?: ReactNode }) {
  const b = getBook(book);
  const src = coverSrc(book, size);
  return (
    <div className={`cover ${className}`}>
      {src ? <img src={src} alt="" loading="lazy" decoding="async" draggable={false} /> : <div className="cover-blank" />}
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
