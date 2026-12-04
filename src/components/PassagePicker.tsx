import { useMemo, useState } from "react";
import { Check, ChevronLeft, Search, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Dialog } from "./Dialog";
import { ScrollArea } from "./ScrollArea";
import { BOOKS, DEFAULT_EDITION, formatRef, parseRef, refToPath, type Book } from "@/lib/refs";
import { prefsStore, readingStore, useStore } from "@/lib/store";

export function PassagePicker({ onClose }: { onClose: () => void }) {
  const nav = useNavigate();
  const last = useStore(readingStore, (s) => s.last);
  const ed = useStore(prefsStore, (s) => s.edition);
  const [text, setText] = useState("");
  const [book, setBook] = useState<Book | null>((last && BOOKS.find((b) => b.id === last.book)) || BOOKS.find((b) => b.id === "HEB") || BOOKS[0]);
  const parsed = useMemo(() => (text.trim() ? parseRef(text, ed ?? DEFAULT_EDITION) : null), [text, ed]);
  const go = (path: string) => { onClose(); nav(path); };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsed?.ok) go(refToPath(parsed.ref));
  };
  // phones: no typing (the keyboard would cover the sheet) — pick a book, then a chapter
  const [phone] = useState(() => typeof window !== "undefined" && window.matchMedia?.("(max-width: 600px)").matches === true);
  const [step, setStep] = useState<"book" | "chapter">("book");
  const [testament, setTestament] = useState<"OT" | "NT">(book?.testament === "OT" ? "OT" : "NT");
  const open = (b: Book, ch: number) => go(refToPath({ book: b.id, ch, ed: ed ?? DEFAULT_EDITION }));
  if (phone) {
    const here = last && book && last.book === book.id ? last.ch : null;
    return (
      <Dialog title="Choose a passage" onClose={onClose}>
        <div className="pk">
          {step === "book" ? (
            <>
              <div className="seg2 pk-tabs" role="group" aria-label="Testament">
                <button aria-pressed={testament === "OT"} onClick={() => setTestament("OT")}>Old Testament</button>
                <button aria-pressed={testament === "NT"} onClick={() => setTestament("NT")}>New Testament</button>
              </div>
              <div className="pk-books" role="group" aria-label={testament === "OT" ? "Old Testament books" : "New Testament books"}>
                {BOOKS.filter((b) => b.testament === testament).map((b) => (
                  <button key={b.id} className={`pk-book${book?.id === b.id ? " on" : ""}`} aria-pressed={book?.id === b.id}
                    onClick={() => { setBook(b); if (b.chapters === 1) open(b, 1); else setStep("chapter"); }}>
                    <img src={`/covers/thumb/${b.id}.webp`} alt="" loading="lazy" decoding="async" />
                    <span><b>{b.name}</b><small>{b.chapters} chapter{b.chapters > 1 ? "s" : ""}</small></span>
                  </button>
                ))}
              </div>
            </>
          ) : book && (
            <>
              <div className="pk-head">
                <button className="pk-back" onClick={() => setStep("book")}><ChevronLeft size={18} /> Books</button>
                <h3>{book.name}</h3>
                <span>{book.chapters} chapters</span>
              </div>
              <div className="pk-chs" role="group" aria-label={`Chapters of ${book.name}`}>
                {Array.from({ length: book.chapters }, (_, i) => i + 1).map((c) => (
                  <button key={c} className={c === here ? "on" : undefined} aria-label={`${book.name} ${c}`} onClick={() => open(book, c)}>{c}</button>
                ))}
              </div>
            </>
          )}
        </div>
      </Dialog>
    );
  }
  const here = last && book && last.book === book.id ? last.ch : null;
  return (
    <Dialog title="Choose a passage" onClose={onClose} wide>
      <div className="pp">
        <form className="pp-search" onSubmit={submit}>
          <label className="sr-only" htmlFor="pp-ref">Type a reference</label>
          <span className="pp-field">
            <Search size={17} aria-hidden />
            <input id="pp-ref" data-autofocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a reference: Hebrews 11, Jn 3:16, 1 Cor 13" autoComplete="off" aria-describedby="pp-msg" aria-invalid={parsed ? !parsed.ok : undefined} />
            {text && <button type="button" className="pp-clear" aria-label="Clear" onClick={() => setText("")}><X size={13} strokeWidth={2.6} /></button>}
          </span>
          <button className="pp-open" type="submit" disabled={!parsed?.ok}>Open</button>
        </form>
        <div id="pp-msg" aria-live="polite" className={`pp-msg${parsed && !parsed.ok ? " bad" : ""}`}>
          {!parsed && <>Or choose a book and a chapter below.</>}
          {parsed?.ok && <>Opens <strong>{formatRef(parsed.ref)}</strong> · press Enter</>}
          {parsed && !parsed.ok && (
            <>{parsed.error} {parsed.suggestions.map((b) => <button key={b.id} type="button" className="pp-sug" onClick={() => setText(b.name + " 1")}>{b.name}</button>)}</>
          )}
        </div>

        <div className="pp-cols">
          <div className="pp-card pp-books" role="group" aria-label="Books">
            {(["OT", "NT"] as const).map((t) => (
              <div key={t} className="pp-sec">
                <div className="pp-sec-h">{t === "OT" ? "Old Testament" : "New Testament"}</div>
                {BOOKS.filter((b) => b.testament === t).map((b) => (
                  <button key={b.id} className={`pp-book${book?.id === b.id ? " on" : ""}`} aria-pressed={book?.id === b.id} onClick={() => setBook(b)}>
                    <span>{b.name}</span>
                    {book?.id === b.id ? <Check size={16} strokeWidth={2.5} aria-hidden /> : <small>{b.chapters}</small>}
                  </button>
                ))}
              </div>
            ))}
          </div>
          {/* no scrollbar here: a floating arrow at the bottom shows there are more chapters (a new book starts at the top) */}
          <ScrollArea key={book?.id ?? "none"} className="pp-card pp-chapters" label="chapters">
            {book && (
              <>
                <div className="pp-bookhead">
                  <img src={`/covers/thumb/${book.id}.webp`} alt="" />
                  <span>
                    <small>{book.testament === "OT" ? "Old Testament" : "New Testament"}</small>
                    <h3>{book.name}</h3>
                    <em>{book.chapters} chapter{book.chapters > 1 ? "s" : ""}{here ? ` · you were in chapter ${here}` : ""}</em>
                  </span>
                </div>
                <div className="pp-chs" role="group" aria-label={`Chapters of ${book.name}`}>
                  {Array.from({ length: book.chapters }, (_, i) => i + 1).map((c) => (
                    <button key={c} className={c === here ? "on" : undefined} aria-label={`${book.name} ${c}`} onClick={() => open(book, c)}>{c}</button>
                  ))}
                </div>
              </>
            )}
          </ScrollArea>
        </div>
      </div>
    </Dialog>
  );
}
