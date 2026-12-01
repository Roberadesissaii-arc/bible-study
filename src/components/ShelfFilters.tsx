// The filter bar for Teachings and Podcasts, in the same white panel as the Study Plans filters (.pl-filters): a
// segmented testament switch with counts, a book Select, and a status line with "Clear filters".
import { BookOpen, X } from "lucide-react";
import { Select } from "./Select";
import { getBook } from "@/lib/refs";

export type Testament = "all" | "OT" | "NT";
const TABS: [Testament, string, string][] = [["all", "All", "All"], ["OT", "Old Testament", "Old"], ["NT", "New Testament", "New"]];
export const testamentOf = (book: string) => (getBook(book)?.testament === "OT" ? "OT" : "NT");

export function ShelfFilters({ noun, books, testament, setTestament, book, setBook, shown }: {
  /** singular and plural, e.g. ["teaching", "teachings"] */
  noun: [string, string];
  /** the main book of every item (USFM ids) */
  books: string[];
  testament: Testament; setTestament: (t: Testament) => void;
  book: string; setBook: (b: string) => void;
  /** how many items pass the filters */
  shown: number;
}) {
  const inBook = books.filter((b) => book === "all" || b === book);
  const counts = { all: inBook.length, OT: inBook.filter((b) => testamentOf(b) === "OT").length, NT: inBook.filter((b) => testamentOf(b) === "NT").length };
  const unique = [...new Set(books)].sort((a, b) => (getBook(a)?.order ?? 0) - (getBook(b)?.order ?? 0));
  const options = [{ value: "all", label: "All books", hint: String(books.length) }, ...unique.map((b) => ({ value: b, label: getBook(b)?.name ?? b, hint: String(books.filter((x) => x === b).length) }))];
  const filtered = testament !== "all" || book !== "all";
  const clear = () => { setTestament("all"); setBook("all"); };
  return (
    <section className="pl-filters" aria-label={`Filter ${noun[1]}`}>
      <div className="pl-filter-row">
        <div className="pl-seg" role="radiogroup" aria-label={`Filter ${noun[1]} by testament`}>
          {TABS.map(([k, l, short]) => (
            <button key={k} role="radio" aria-checked={testament === k} aria-label={`${l}, ${counts[k]}`} onClick={() => setTestament(k)}>
              <span className="pl-full">{l}</span><span className="pl-short" aria-hidden>{short}</span><b>{counts[k]}</b>
            </button>
          ))}
        </div>
        <Select label="Book" value={book} onChange={setBook} options={options} icon={<BookOpen size={16} />} className="pl-cat" popClassName="nf-pop pl-cat-pop" align="end" minWidth={240} disabled={!books.length} />
      </div>
      <div className="pl-status">
        <span aria-live="polite"><b>{shown}</b>{filtered && ` of ${books.length}`} {shown === 1 && !filtered ? noun[0] : noun[1]}{book !== "all" && <> · {getBook(book)?.name}</>}{testament !== "all" && <> · {testament === "OT" ? "Old Testament" : "New Testament"}</>}</span>
        {filtered && <button className="nf-clear" onClick={clear}>Clear filters <X size={13} /></button>}
      </div>
    </section>
  );
}
