import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { preload } from "react-dom";
import { chapterImage, withThumb } from "@/content/chapter-images";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowRight, Bookmark, BookmarkCheck, ChevronLeft, ChevronRight, Copy, Eye, EyeOff, Feather, Focus, Highlighter, Info, Languages, Layers, Maximize2, Minus, NotebookPen, Plus, X } from "lucide-react";
import { Dialog } from "@/components/Dialog";
import { Select } from "@/components/Select";
import { ListenButton } from "@/components/ListenButton";
import { DramaPlayer } from "@/components/DramaPlayer";
import { ChapterCard } from "@/components/ChapterCard";
import { ListenModes, ListenSkeleton } from "@/components/ListenModes";
import { InkNotes } from "@/components/InkNotes";
import { useListenData } from "@/lib/listenData";
import { charactersFor, getCharacter, portrait, speakersIn } from "@/content/characters";
import { authorOf } from "@/content/authors";
import { namesFor, splitNames } from "@/content/names";
import { NameLink } from "@/components/NameLink";
import { sceneImg, scenesFor } from "@/content/scenes";
import { stopSpeaking, useSpeech } from "@/lib/speech";
import { NoteEditor } from "@/components/NoteEditor";
import { toast } from "@/components/Toast";
import { getGuide } from "@/content/library";
import { EDITIONS, NOTE_TOKEN_SPLIT, chapterVerses, getEdition, getPassage, joinVerses, loadBook, type BookData, type Chapter } from "@/lib/corpus";
import { marksForChapter, selectionFullyHighlighted, toggleBookmark, toggleHighlight } from "@/lib/marks";
import { BOOKS, DEFAULT_EDITION, R, adjacentChapter, chapterVerseCount, formatRef, getBook, refFromPath, refToPath, type Ref } from "@/lib/refs";
import { TEXT_SIZES, deleteNote, libraryStore, prefsStore, readingStore, recordReading, restoreNote, useStore, type Note } from "@/lib/store";
import { crossRefsFor, sendPassageToStudio } from "@/lib/studio";
import manifest from "@/data/web-manifest.json";

const START = R("Hebrews 11");
/** the Reader's language: English for now; the others are listed as coming, and can't be chosen yet */
const LANGUAGES = [
  { value: "en", label: "English" },
  ...["Español", "Français", "Português", "Deutsch", "Kiswahili", "አማርኛ", "Afaan Oromoo", "العربية", "中文", "हिन्दी", "한국어"]
    .map((label) => ({ value: label, label, hint: "Coming soon", disabled: true })),
];

export default function Reader() {
  const { book, chapter, verses } = useParams();
  const last = useStore(readingStore, (s) => s.last);
  if (!book) {
    const to = last ? refToPath({ ...last, v1: last.v1, v2: last.v2 }) : refToPath(START);
    return <Navigate to={to} replace />;
  }
  return <ReaderView key={`${book}/${chapter}`} slug={book} chapter={chapter} verses={verses} />;
}

function ReaderView({ slug, chapter, verses }: { slug: string; chapter?: string; verses?: string }) {
  const nav = useNavigate();
  const loc = useLocation();
  const prefs = useStore(prefsStore);
  const lib = useStore(libraryStore);
  const last = useStore(readingStore, (s) => s.last);
  const speech = useSpeech();
  useEffect(() => () => stopSpeaking(), []); // leaving the chapter stops reading aloud
  const parsed = useMemo(() => refFromPath(slug, chapter, verses, loc.search), [slug, chapter, verses, loc.search]);
  const [data, setData] = useState<{ book: string; ed: string; value: BookData } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [noteDlg, setNoteDlg] = useState<null | { note?: Note }>(null);
  const [about, setAbout] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listen = useListenData(parsed.ok ? { book: parsed.ref.book, ch: parsed.ref.ch } : null);
  // the listen card's picture is the page's largest image: start it now, alongside the chapter text and the listen data (F15)
  if (parsed.ok) { const a = withThumb(chapterImage(parsed.ref.book, parsed.ref.ch) ?? `/covers/${parsed.ref.book}.webp`); preload(a.src, { as: "image", fetchPriority: "high", imageSrcSet: a.srcSet, imageSizes: a.sizes }); }
  const internal = useRef(false);
  const edition = getEdition(parsed.ok ? parsed.ref.ed : prefs.edition);

  const refBook = parsed.ok ? parsed.ref.book : null;
  const refEd = parsed.ok ? parsed.ref.ed : DEFAULT_EDITION;
  useEffect(() => {
    if (!refBook) return;
    let live = true;
    setError(null);
    loadBook(refBook, refEd).then((value) => live && setData({ book: refBook, ed: refEd, value })).catch((e) => live && setError(String(e.message ?? e)));
    return () => { live = false; };
  }, [refBook, refEd]);

  const ref = parsed.ok ? parsed.ref : null;
  const chap: Chapter | null = useMemo(() => (data && ref && data.book === ref.book ? data.value.chapters.find((c) => c.n === ref.ch) ?? null : null), [data, ref]);
  const maxV = ref ? chapterVerseCount(ref.book, ref.ch) : 0;

  // selection is derived from the URL (so refresh, Back and shared links all restore it)
  const sel = useMemo(() => {
    if (!ref || ref.v1 === undefined) return null;
    const a = ref.v1;
    const b = ref.ch2 !== undefined ? maxV : (ref.v2 ?? a);
    return { a, b };
  }, [ref, maxV]);
  const selRef: Ref | null = ref && sel ? { book: ref.book, ch: ref.ch, ed: ref.ed, v1: sel.a, ...(sel.b !== sel.a ? { v2: sel.b } : {}) } : null;

  const setSel = useCallback((next: { a: number; b: number } | null) => {
    if (!ref) return;
    internal.current = true;
    const r: Ref = next ? { book: ref.book, ch: ref.ch, ed: ref.ed, v1: next.a, ...(next.b !== next.a ? { v2: next.b } : {}) } : { book: ref.book, ch: ref.ch, ed: ref.ed };
    nav(refToPath(r), { replace: true });
  }, [ref, nav]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && sel && !document.querySelector('[role="dialog"]')) setSel(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sel, setSel]);

  // remember reading position once the chapter is on screen
  useEffect(() => { if (chap && ref) recordReading(ref.v1 !== undefined ? ref : { book: ref.book, ch: ref.ch, ed: ref.ed }); }, [chap, ref?.book, ref?.ch, ref?.v1, ref?.v2]); // eslint-disable-line react-hooks/exhaustive-deps

  // scroll to the linked verse only on external navigation, never after in-page selection changes
  const firstScroll = useRef(true);
  useLayoutEffect(() => {
    if (!chap) return;
    if (internal.current) { internal.current = false; return; }
    if (!firstScroll.current && !ref?.v1) return;
    firstScroll.current = false;
    const el = ref?.v1 ? rootRef.current?.querySelector<HTMLElement>(`[data-v="${ref.v1}"]`) : null;
    if (el) el.scrollIntoView({ block: "center" });
    else rootRef.current?.closest(".page")?.scrollTo({ top: 0 });
  }, [chap, loc.key]); // eslint-disable-line react-hooks/exhaustive-deps

  const marks = useMemo(() => (ref ? marksForChapter(lib, ref.book, ref.ch, ref.ed) : null), [lib, ref]);

  /* ───── invalid reference: keep the session, explain, offer a way forward ───── */
  if (!parsed.ok) {
    return (
      <div className="page"><div className="reader-empty empty" role="alert" style={{ maxWidth: 640, margin: "40px auto" }}>
        <h3>That passage can’t be opened</h3>
        <p>{parsed.error}</p>
        <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap", marginTop: 14 }}>
          {parsed.suggestions.map((b) => <Link key={b.id} className="btn" to={refToPath({ book: b.id, ch: 1, ed: DEFAULT_EDITION })}>Open {b.name}</Link>)}
          <Link className="btn primary" to={last ? refToPath(last) : refToPath(START)}>{last ? `Back to ${formatRef(last)}` : "Open Hebrews 11"}</Link>
        </div>
      </div></div>
    );
  }
  const r = parsed.ref;
  const bk = getBook(r.book)!;
  const prev = adjacentChapter(r.book, r.ch, -1);
  const next = adjacentChapter(r.book, r.ch, 1);
  const chRef = (c: { book: string; ch: number }): string => refToPath({ book: c.book, ch: c.ch, ed: r.ed });
  const guide = getGuide(r.book);
  const scopeRef: Ref = selRef ?? { book: r.book, ch: r.ch, ed: r.ed };
  const xrefs = crossRefsFor(scopeRef);
  const chapterNotes = lib.notes.filter((n) => n.ref.book === r.book && n.ref.ed === r.ed && (n.ref.ch === r.ch || (n.ref.ch2 !== undefined && n.ref.ch <= r.ch && n.ref.ch2 >= r.ch)));
  const shownNotes = selRef ? chapterNotes.filter((n) => crossRefsOverlap(n.ref, selRef)) : chapterNotes;

  const doCopy = async () => {
    if (!selRef) return;
    const vs = await getPassage(selRef);
    const text = `“${joinVerses(vs)}” — ${formatRef(selRef)} (${edition.abbreviation})`;
    try { await navigator.clipboard.writeText(text); toast(`Copied ${formatRef(selRef)}`); } catch { toast("Copy isn’t available in this browser"); }
  };
  const doStudio = () => {
    if (!selRef) return;
    const { card, existed, study } = sendPassageToStudio(selRef);
    toast(existed ? `${formatRef(selRef)} is already in “${study.name}”` : `Added ${formatRef(selRef)} to “${study.name}”`);
    nav(`/studio?focus=${card.id}`);
  };
  const doHighlight = () => { if (!selRef) return; const res = toggleHighlight(selRef); toast(res === "added" ? `Highlighted ${formatRef(selRef)}` : `Removed highlight from ${formatRef(selRef)}`); };
  const doBookmark = () => { if (!selRef) return; const res = toggleBookmark(selRef); toast(res === "added" ? `Bookmarked ${formatRef(selRef)}` : `Removed bookmark ${formatRef(selRef)}`); };

  const clickVerse = (v: number, shift: boolean) => {
    if (!sel) return setSel({ a: v, b: v });
    if (shift) return setSel({ a: Math.min(sel.a, v), b: Math.max(sel.b, v) });
    if (sel.a === v && sel.b === v) return setSel(null);
    setSel({ a: v, b: v });
  };
  const onVerseKey = (e: React.KeyboardEvent, v: number) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); clickVerse(v, e.shiftKey); }
  };

  const noteLetters = chap?.notes?.map((_, i) => String.fromCharCode(97 + (i % 26)).repeat(1 + Math.floor(i / 26))) ?? [];
  const started = new Set<number>();
  const fullyHl = selRef ? selectionFullyHighlighted(lib, selRef) : false;
  const bookmarked = selRef ? lib.bookmarks.some((b) => b.ref.book === selRef.book && b.ref.ch === selRef.ch && b.ref.v1 === selRef.v1 && b.ref.v2 === selRef.v2 && b.ref.ed === selRef.ed) : false;
  const fs = TEXT_SIZES[prefs.textSize];
  const style = { ["--read-size" as string]: `${fs}px`, ["--read-max" as string]: prefs.width === "narrow" ? "560px" : prefs.width === "wide" ? "820px" : "680px" };

  const speakers = speakersIn(r.book, r.ch);
  const chapterPeople = charactersFor({ book: r.book, ch: r.ch, ed: r.ed });
  const chapterScenes = scenesFor({ book: r.book, ch: r.ch, ed: r.ed });
  // at most three pictures: spread across the chapter (first, middle, last); the rest are a link away
  const shownScenes = chapterScenes.length <= 3 ? chapterScenes : [chapterScenes[0], chapterScenes[Math.floor((chapterScenes.length - 1) / 2)], chapterScenes[chapterScenes.length - 1]];
  const nameMatcher = prefs.nameLinks === false ? null : namesFor(r.book, r.ch);
  const author = authorOf(r.book);
  const authorPerson = author?.person ? getCharacter(author.person) : undefined;
  /** writers without a page of their own have a painted portrait (scripts/paint-missing.mjs); John's books use John's */
  const authorPicture = (by: string) => {
    const k = by.toLowerCase().replace(/[“”"]/g, "").replace(/^the /, "");
    if (k === "john" || k === "elder") return portrait("john");
    return ["luke", "jeremiah", "ezekiel", "ezra", "nehemiah", "hosea", "joel", "amos", "obadiah", "micah", "nahum", "habakkuk", "zephaniah", "haggai", "zechariah", "malachi", "james", "jude", "chronicler"].includes(k) ? `/people/thumb/x-author-${k}.webp` : null;
  };
  const chapterSpeechId = `ch:${r.book}.${r.ch}`;
  const selSpeechId = selRef ? `sel:${r.book}.${r.ch}.${selRef.v1}-${selRef.v2 ?? selRef.v1}` : "";
  const renderSeg = (v: number, t: string, key: string) => {
    const isFirst = v > 0 && !started.has(v);
    if (v > 0) started.add(v);
    const inSel = sel && v >= sel.a && v <= sel.b;
    const speaking = !!speech.id && (speech.id === chapterSpeechId || speech.id === selSpeechId) && speech.part === String(v);
    const spk = speakers.find((x) => v >= x.from && v <= x.to);
    const spkStart = isFirst && speakers.find((x) => x.from === v);
    const cls = ["vs", marks?.highlighted.has(v) ? "hl" : "", inSel ? "sel" : "", speaking ? "speaking" : "", spk ? "spoken" : ""].join(" ");
    const parts = t.split(NOTE_TOKEN_SPLIT);
    return (
      <span key={key} className={cls} data-v={v} title={spk ? `${spk.c.name} is speaking (${formatRef(spk.ref)})` : undefined}
        onMouseDown={(e) => { if (e.shiftKey) e.preventDefault(); /* shift-click extends the range instead of starting a text selection */ }}
        onClick={(e) => { if (!e.shiftKey && window.getSelection()?.toString()) return; if ((e.target as HTMLElement).closest("button,a")) return; clickVerse(v, e.shiftKey); }}>
        {spkStart && (
          <Link to={`/library/people/${spkStart.c.id}`} className="spk-chip" onClick={(e) => e.stopPropagation()} aria-label={`${spkStart.c.name} speaks in ${formatRef(spkStart.ref)}. Open ${spkStart.c.name}`}>
            <img src={portrait(spkStart.c.id)} alt="" /><span>{spkStart.c.name}</span>
          </Link>
        )}
        {isFirst && (
          <>
            <button className={`vn${prefs.verseNumbers ? "" : " hidden"}`} aria-pressed={!!inSel} aria-label={`Verse ${v}${marks?.bookmarked.has(v) ? ", bookmarked" : ""}${marks?.notes.has(v) ? ", has a note" : ""}`} onClick={(e) => { e.stopPropagation(); clickVerse(v, e.shiftKey); }} onKeyDown={(e) => onVerseKey(e, v)}>
              {v}
            </button>
            {marks?.bookmarked.has(v) && <Bookmark className="vmark" size={11} aria-hidden fill="currentColor" />}
            {marks?.notes.has(v) && <NotebookPen className="vmark" size={11} aria-hidden />}
          </>
        )}
        {parts.map((p, i) => {
          const m = p.match(/^⟦(\d+)⟧$/);
          if (m) return <sup key={i} className="fn"><a href={`#fn-${m[1]}`} aria-label={`Footnote ${noteLetters[Number(m[1])]}`}>{noteLetters[Number(m[1])]}</a></sup>;
          return <Fragment key={i}>{splitNames(p, nameMatcher).map((x, j) => (typeof x === "string" ? x : <NameLink key={j} id={x.id}>{x.name}</NameLink>))}</Fragment>;
        })}{" "}
      </span>
    );
  };

  const verseList = chap ? chapterVerses(chap) : [];
  const stepBtn = (d: number, which: "a" | "b") => () => {
    if (!sel) return;
    const n = { ...sel };
    n[which] = Math.max(1, Math.min(maxV, n[which] + d));
    if (n.a > n.b) { if (which === "a") n.b = n.a; else n.a = n.b; }
    setSel(n);
  };

  return (
    <div className={`page reader-page${prefs.focusMode ? " focus" : ""}`} data-testid="reader">
      <div className="reader-bar" role="toolbar" aria-label="Reader controls">
        <div className="rb-group">
          <Select id="rd-book" label="Book" size="sm" minWidth={240} value={r.book} onChange={(v) => nav(refToPath({ book: v, ch: 1, ed: r.ed }))}
            options={BOOKS.map((b) => ({ value: b.id, label: b.name, group: b.testament === "OT" ? "Old Testament" : "New Testament", hint: String(b.chapters) }))} className="w-book" />
          <Select id="rd-ch" label="Chapter" size="sm" grid value={String(r.ch)} onChange={(v) => nav(refToPath({ book: r.book, ch: Number(v), ed: r.ed }))}
            options={Array.from({ length: bk.chapters }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))} className="w-ch" />
          <Select id="rd-v" label="Jump to verse" size="sm" grid placeholder="Verse…" value="" onChange={(val) => { const v = Number(val); if (v) { setSel({ a: v, b: v }); requestAnimationFrame(() => rootRef.current?.querySelector(`[data-v="${v}"]`)?.scrollIntoView({ block: "center" })); } }}
            options={Array.from({ length: maxV }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))} className="w-v" />
          {EDITIONS.length > 1 && (
            <Select label="Edition" size="sm" value={r.ed} onChange={(v) => { prefsStore.set((s) => ({ ...s, edition: v })); nav(refToPath({ ...r, ed: v })); }}
              options={EDITIONS.map((e) => ({ value: e.id, label: `${e.abbreviation} — ${e.name}` }))} />
          )}
        </div>
        <div className="rb-group">
          <Link className="icon-btn sm" to={prev ? chRef(prev) : "#"} aria-label="Previous chapter" aria-disabled={!prev} onClick={(e) => !prev && e.preventDefault()}><ChevronLeft size={17} /></Link>
          <Link className="icon-btn sm" to={next ? chRef(next) : "#"} aria-label="Next chapter" aria-disabled={!next} onClick={(e) => !next && e.preventDefault()}><ChevronRight size={17} /></Link>
          <Select label="Language" size="sm" value="en" onChange={() => {}} icon={<Languages size={15} aria-hidden />} align="end" minWidth={260} className="w-lang" options={LANGUAGES} />
          <span className="rb-sep" />
          <button className="icon-btn sm" aria-label="Smaller text" disabled={prefs.textSize === 0} onClick={() => prefsStore.set((s) => ({ ...s, textSize: Math.max(0, s.textSize - 1) }))}><Minus size={15} /></button>
          <span className="tiny" style={{ minWidth: 34, textAlign: "center" }} aria-live="polite">{fs}px</span>
          <button className="icon-btn sm" aria-label="Larger text" disabled={prefs.textSize === TEXT_SIZES.length - 1} onClick={() => prefsStore.set((s) => ({ ...s, textSize: Math.min(TEXT_SIZES.length - 1, s.textSize + 1) }))}><Plus size={15} /></button>
          <button className="icon-btn sm" aria-pressed={prefs.verseNumbers} aria-label="Verse numbers" title="Verse numbers" onClick={() => prefsStore.set((s) => ({ ...s, verseNumbers: !s.verseNumbers }))}>{prefs.verseNumbers ? <Eye size={16} /> : <EyeOff size={16} />}</button>
          <button className="icon-btn sm" aria-pressed={prefs.focusMode} aria-label="Focus reading mode" title="Focus reading mode" onClick={() => prefsStore.set((s) => ({ ...s, focusMode: !s.focusMode }))}><Focus size={16} /></button>
        </div>
      </div>

      <div className="reader-grid">
        <article ref={rootRef} className="reader-main" style={style} aria-labelledby="chap-title">
          <header className="chap-head">
            <p className="eyebrow">{bk.testament === "OT" ? "Old Testament" : "New Testament"}</p>
            <h1 id="chap-title" tabIndex={-1}>{bk.name}{bk.chapters > 1 ? <> <span className="serif">{r.ch}</span></> : null}</h1>
            <p className="tiny"><button className="link-btn" onClick={() => setAbout(true)}><Info size={13} aria-hidden /> {edition.name} ({edition.abbreviation})<span className="ed-variant"> · {edition.variant}</span></button></p>
          </header>

          {chap && !listen && <ListenSkeleton art={chapterImage(r.book, r.ch) ?? `/covers/${r.book}.webp`} />}
          {chap && listen && <ListenModes data={listen} book={r.book} bookName={bk.name} ch={r.ch} root={rootRef} next={next ? { book: next.book, ch: next.ch, go: () => nav(chRef(next)) } : undefined} scripture={(() => {
            const d = listen.dramaFor(r.book, r.ch);
            const card = <ChapterCard key={`${r.book}.${r.ch}`} book={r.book} bookName={bk.name} ch={r.ch} verses={chapterVerses(chap)} speechId={chapterSpeechId} root={rootRef} />;
            if (d) {
              const nd = next ? listen.dramaFor(next.book, next.ch) : undefined;
              const label = next ? `${getBook(next.book)!.name} ${next.ch}` : "";
              return <DramaPlayer key={d.id} drama={d} root={rootRef} next={next ? { label, dramaId: nd?.id, go: () => nav(chRef(next)) } : undefined} fallback={card} />;
            }
            return card;
          })()} />}

          {error && <div className="empty" role="alert"><h3>Couldn’t load {bk.name}</h3><p>{error}</p><button className="btn" onClick={() => location.reload()}>Try again</button></div>}
          {!error && !chap && <div className="skeleton" aria-busy="true" aria-label="Loading chapter">{Array.from({ length: 9 }, (_, i) => <i key={i} style={{ width: `${70 + ((i * 37) % 30)}%` }} />)}</div>}
          {parsed.ok && parsed.ref.ch2 !== undefined && <p className="tiny" style={{ marginBottom: 12 }}>This link continues into chapter {parsed.ref.ch2}. <Link to={refToPath({ book: r.book, ch: parsed.ref.ch2, ed: r.ed, v1: 1, v2: parsed.ref.v2 })}>Open the rest</Link>.</p>}
          {chap && (
            <div className="scripture" lang={edition.language} dir={edition.direction}>
              {chap.blocks.map((b, i) => {
                if (b.k === "b") return <div key={i} className="blk-b" />;
                if (b.k === "d") return <p key={i} className="superscription" title="Superscription: a heading that belongs to the Hebrew text of the psalm"><span className="sr-only">Superscription: </span>{b.t}</p>;
                if (b.k === "s" || b.k === "ms" || b.k === "r") return <h2 key={i} className={`sec ${b.k}`} title="Section heading added by the publisher">{b.t}</h2>;
                return <p key={i} className={`blk blk-${b.k}`}>{b.s!.map((s, j) => renderSeg(s.v, s.t, `${i}.${j}`))}</p>;
              })}
              <InkNotes root={rootRef} book={r.book} ch={r.ch} />
              {chap.notes && chap.notes.length > 0 && (
                <aside className="footnotes" aria-label="Publisher footnotes">
                  <h3>Footnotes <span className="tiny">from the edition’s publisher</span></h3>
                  <ol>{chap.notes.map((n, i) => <li id={`fn-${i}`} key={i}><b>{noteLetters[i]}</b> <span className="tiny">{n.ref}</span> {n.t}</li>)}</ol>
                </aside>
              )}
              <nav className="chap-nav" aria-label="Chapter navigation">
                {prev ? <Link className="btn" to={chRef(prev)}><ChevronLeft size={16} />{formatRef({ book: prev.book, ch: prev.ch, ed: r.ed })}</Link> : <span />}
                {next ? <Link className="btn" to={chRef(next)}>{formatRef({ book: next.book, ch: next.ch, ed: r.ed })}<ChevronRight size={16} /></Link> : <span />}
              </nav>
            </div>
          )}

          {selRef && (
            <div className="action-bar" role="group" aria-label={`Actions for ${formatRef(selRef)}`}>
              <div className="ab-ref">
                <strong data-testid="sel-label">{formatRef(selRef)}</strong>
                <span className="ab-range" role="group" aria-label="Adjust verse range">
                  <button aria-label="Start one verse earlier" onClick={stepBtn(-1, "a")} disabled={sel!.a <= 1}><ChevronLeft size={14} /></button>
                  <button aria-label="Start one verse later" onClick={stepBtn(1, "a")} disabled={sel!.a >= sel!.b}><ChevronRight size={14} /></button>
                  <span className="ab-sep" />
                  <button aria-label="End one verse earlier" onClick={stepBtn(-1, "b")} disabled={sel!.b <= sel!.a}><Minus size={14} /></button>
                  <button aria-label="End one verse later" onClick={stepBtn(1, "b")} disabled={sel!.b >= maxV}><Plus size={14} /></button>
                </span>
                <button className="ab-clear" aria-label="Clear selection" onClick={() => setSel(null)}><X size={15} /></button>
              </div>
              <div className="ab-actions">
                <button className="ab-btn" aria-pressed={fullyHl} title={fullyHl ? "Press to remove the highlight" : "Highlight these verses"} onClick={doHighlight}><Highlighter size={16} /><span>{fullyHl ? "Highlighted" : "Highlight"}</span></button>
                <button className="ab-btn" aria-pressed={bookmarked} onClick={doBookmark}>{bookmarked ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}<span>{bookmarked ? "Bookmarked" : "Bookmark"}</span></button>
                <button className="ab-btn" onClick={() => setNoteDlg({})}><NotebookPen size={16} /><span>Add note</span></button>
                <button className="ab-btn" onClick={doCopy} title="Copy the verses with their reference"><Copy size={16} /><span>Copy</span></button>
                <button className="ab-btn" onClick={doStudio}><Layers size={16} /><span>Open in Studio</span></button>
                <ListenButton id={selSpeechId} label="Listen" className="ab-btn" parts={() => (chap ? chapterVerses(chap) : []).filter((v) => sel && v.v >= sel.a && v.v <= sel.b).map((v) => ({ key: String(v.v), text: v.text }))} />
              </div>
            </div>
          )}
        </article>

        {!prefs.focusMode && (
          <aside className="reader-side" aria-label="Study panel">
            {author && (
              <section className="side-author" aria-labelledby="author-h">
                <h2 id="author-h" className="side-h">Who wrote {bk.name} <span className="badge-c">Study aid · not Scripture</span></h2>
                <div className="sa-card">
                  {authorPerson ? <img src={portrait(authorPerson.id)} alt="" /> : authorPicture(author.by) ? <img src={authorPicture(author.by)!} alt="" /> : <span className="sa-ghost" aria-hidden><Feather size={20} /></span>}
                  <div className="sa-tx">
                    <strong>{author.by}</strong>
                    <span className={`sa-how ${author.how}`}>{author.how === "named" ? "Named in the text" : author.how === "tradition" ? "By tradition" : "Not known"}</span>
                  </div>
                </div>
                <p className="sa-note">{author.note}</p>
                <dl className="sa-facts">
                  {author.when && <div><dt>When</dt><dd>{author.when}</dd></div>}
                  {author.to && <div><dt>Written to</dt><dd>{author.to}</dd></div>}
                  {author.ref && <div><dt>See</dt><dd><Link to={refToPath(author.ref)}>{formatRef(author.ref)}</Link></dd></div>}
                </dl>
                {authorPerson && <Link className="btn sm" to={`/library/people/${authorPerson.id}`}>Meet {authorPerson.name} <ArrowRight size={13} /></Link>}
              </section>
            )}
            {chapterScenes.length > 0 && (
              <section>
                <h2 className="side-h">Picture this</h2>
                <div className="side-scenes">
                  {shownScenes.map((sc) => (
                    <Link key={sc.id} to={`/library/scenes/${sc.id}`} className="side-scene">
                      <img src={sceneImg(sc.id, "thumb")} alt="" loading="lazy" />
                      <span><strong>{sc.title}</strong><small>{formatRef(sc.ref, { abbr: true })}</small></span>
                    </Link>
                  ))}
                </div>
                {chapterScenes.length > shownScenes.length && <Link className="tiny-link side-more" to="/library/scenes">{chapterScenes.length - shownScenes.length} more {chapterScenes.length - shownScenes.length === 1 ? "picture" : "pictures"} in Scenes <ArrowRight size={12} /></Link>}
              </section>
            )}
            {chapterPeople.length > 0 && (
              <section>
                <h2 className="side-h">People in this chapter</h2>
                <div className="side-people">
                  {chapterPeople.map((p) => (
                    <Link key={p.id} to={`/library/people/${p.id}`} className="side-person">
                      <img src={portrait(p.id)} alt="" />
                      <span><strong>{p.name}</strong><small>{speakers.some((x) => x.c.id === p.id) ? `Speaks here · ${speakers.filter((x) => x.c.id === p.id).map((x) => formatRef(x.ref, { abbr: true })).join(", ")}` : p.title}</small></span>
                    </Link>
                  ))}
                </div>
              </section>
            )}
            <section>
              <h2 className="side-h">Cross-references <span className="badge-c">Study aid · not Scripture</span></h2>
              {xrefs.length === 0 ? <p className="tiny">No curated cross-references for {formatRef(scopeRef)} yet. Select a verse range such as Hebrews 11:8–10 to see examples.</p> : xrefs.map(({ x, other }) => (
                <div className="xref" key={x.id}>
                  <div className="row-between"><Link to={refToPath(other)} className="xref-ref">{formatRef(other)}</Link><span className="chip accent">{x.relation}</span></div>
                  <p className="tiny" style={{ color: "var(--ink-2)", margin: "4px 0 8px" }}>{x.reason}</p>
                  <div style={{ display: "flex", gap: 6 }}>
                    <Link className="btn sm" to={refToPath(other)}>Open</Link>
                    <button className="btn sm" onClick={() => { const { card, study } = sendPassageToStudio(other); toast(`Added ${formatRef(other)} to “${study.name}”`); void card; }}>Add to Studio</button>
                  </div>
                </div>
              ))}
            </section>
            <section>
              <h2 className="side-h">{selRef ? "Notes on this passage" : "Notes in this chapter"}</h2>
              {shownNotes.length === 0 ? <p className="tiny">{selRef ? "No notes on these verses yet. Choose Add note." : "No notes yet. Select verses, then choose Add note."}</p> : shownNotes.map((n) => (
                <div className="note-card" key={n.id}>
                  <strong>{n.title || "Untitled note"}</strong> <span className="tiny">{formatRef(n.ref)}</span>
                  <p className="tiny" style={{ color: "var(--ink-2)", whiteSpace: "pre-wrap" }}>{n.body.slice(0, 160)}{n.body.length > 160 ? "…" : ""}</p>
                  <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
                    <button className="btn sm" onClick={() => setNoteDlg({ note: n })}>Edit</button>
                    <button className="btn sm danger" onClick={() => { deleteNote(n.id); toast("Note deleted", { label: "Undo", run: () => restoreNote(n) }); }}>Delete</button>
                  </div>
                </div>
              ))}
              <p className="tiny" style={{ marginTop: 8 }}><Maximize2 size={12} aria-hidden /> Saved on this device.</p>
            </section>
            <section>
              <h2 className="side-h">About {bk.name} <span className="badge-c">Study aid · not Scripture</span></h2>
              {guide ? <><p className="tiny" style={{ color: "var(--ink-2)" }}>{guide.tagline}</p><Link className="btn sm" style={{ marginTop: 8 }} to={`/library/${bk.name.toLowerCase().replace(/\s+/g, "-")}`}>Open the book guide</Link></> : <p className="tiny">A guide for {bk.name} hasn’t been published yet. Guides exist for Genesis, Psalms, Mark, John, Acts, Romans and Hebrews.</p>}
            </section>
          </aside>
        )}
      </div>

      {prefs.focusMode && <button className="btn dark focus-exit" onClick={() => prefsStore.set((s) => ({ ...s, focusMode: false }))}>Exit focus mode</button>}
      {noteDlg && (
        <NoteEditor note={noteDlg.note} refValue={selRef ?? { book: r.book, ch: r.ch, ed: r.ed }} onClose={() => setNoteDlg(null)} onSaved={() => toast("Note saved on this device")} />
      )}
      {about && (
        <Dialog title="About this text" onClose={() => setAbout(false)}>
          <dl className="about">
            <dt>Edition</dt><dd>{manifest.edition.name} ({manifest.edition.abbreviation}), {manifest.edition.variant}</dd>
            <dt>Edition id</dt><dd><code>{manifest.edition.id}</code> (eBible.org id <code>{manifest.edition.ebibleId}</code>)</dd>
            <dt>Publisher</dt><dd>{manifest.edition.publisher} — <a href={manifest.edition.detailsUrl} target="_blank" rel="noreferrer">{manifest.edition.detailsUrl}</a></dd>
            <dt>Source file</dt><dd><a href={manifest.edition.sourceUrl} target="_blank" rel="noreferrer">{manifest.edition.sourceUrl}</a> (USFM)</dd>
            <dt>Text version</dt><dd>{manifest.edition.textVersion}</dd>
            <dt>Licence</dt><dd>{manifest.edition.license}</dd>
            <dt>Imported</dt><dd>{manifest.counts.books} books · {manifest.counts.chapters} chapters · {manifest.counts.verses.toLocaleString()} verses. Archive SHA-256 <code style={{ wordBreak: "break-all" }}>{manifest.importedFrom.sha256}</code></dd>
            <dt>Added by this app</dt><dd>Verse selection, highlights, notes and cross-references are layered on top of the text; the publisher’s words are not altered. Section headings and psalm superscriptions are shown exactly as the publisher supplies them, and footnotes are the publisher’s.</dd>
          </dl>
        </Dialog>
      )}
      <span className="sr-only" aria-live="polite">{verseList.length ? `${bk.name} ${r.ch}, ${verseList.length} verses` : ""}</span>
    </div>
  );
}

function crossRefsOverlap(a: Ref, b: Ref): boolean {
  if (a.book !== b.book || a.ed !== b.ed) return false;
  const lo = (r: Ref) => r.ch * 1000 + (r.v1 ?? 0);
  const hi = (r: Ref) => (r.ch2 ?? r.ch) * 1000 + (r.ch2 !== undefined ? (r.v2 ?? 999) : r.v1 === undefined ? 999 : (r.v2 ?? r.v1));
  return lo(a) <= hi(b) && lo(b) <= hi(a);
}
