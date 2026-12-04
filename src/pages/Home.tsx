// Overview, laid out like LIMN's: a greeting, a dark hero (8) with two matched cards beside it (4),
// then the books of the Bible (8) with the practice queue (4), and three cards along the bottom.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Bookmark, BookmarkCheck, Check, ChevronLeft, ChevronRight, GraduationCap, Highlighter, Layers, NotebookPen, Sparkles, Users } from "lucide-react";
import { BookCover, coverSrc } from "@/components/BookCover";
import { usePassage } from "@/components/PassageText";
import { toast } from "@/components/Toast";
import { ListenButton } from "@/components/ListenButton";
import { NarrateButton } from "@/components/Narrate";
import { PEOPLE_OF_THE_DAY, personaOf, personStorySource, voiceKind } from "@/content/voices";
import { useUi } from "@/ui";
import { planStats } from "@/content/plans";
import { PlanIntroduction } from "@/components/PlanIntroduction";
import { usePlans } from "@/lib/myPlans";
import { passageOfTheDay } from "@/content/daily";
import { SECTIONS, sectionBooks } from "@/content/sections";
import { CHARACTERS, portrait } from "@/content/characters";
import { toggleBookmark } from "@/lib/marks";
import { R, bookAbbr, formatRef, getBook, refKey, refToPath, type Ref } from "@/lib/refs";
import { libraryStore, plansStore, practiceStore, readingStore, useStore } from "@/lib/store";
import { activeStudy, studioStore } from "@/lib/studio";

const STARTERS: Ref[] = [R("Hebrews 11"), R("Psalm 23"), R("John 1")];
const TRIO = ["ruth", "naomi", "boaz"];
/** examples of the links Auto connect draws */
const LINKS = [
  { a: "ruth", b: "naomi", label: "Ruth & Naomi", why: "Daughter-in-law", ref: "Ruth 1:16" },
  { a: "ruth", b: "boaz", label: "Ruth & Boaz", why: "Married", ref: "Ruth 4:13" },
  { a: "david", b: "ruth", label: "David & Ruth", why: "Great-grandson", ref: "Ruth 4:17" },
];

function ago(t: number) {
  const s = Math.max(1, Math.round((Date.now() - t) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60); if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60); if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24); return d === 1 ? "yesterday" : `${d} days ago`;
}
/** the twelve books most people start with, shown on the home page; the Library has all 66 */
const TOP_BOOKS = ["GEN", "EXO", "PSA", "PRO", "ISA", "MAT", "MRK", "LUK", "JHN", "ACT", "ROM", "REV"];
const sectionOf = (id: string) => SECTIONS.findIndex((s) => sectionBooks(s).some((b) => b.id === id));

/** Person of the day: their portrait and story, told in their own voice (made once a day, then saved), with a
 *  bookmark for their key passage and a way to their page. */
function PersonOfTheDay({ person }: { person: (typeof CHARACTERS)[number] }) {
  const key = person.keyRefs[0]?.ref ?? person.storyFrom[0];
  const saved = useStore(libraryStore, (l) => !!key && l.bookmarks.some((b) => refKey(b.ref) === refKey(key)));
  const pronoun = voiceKind(person.id).startsWith("f") ? "her" : "his";
  return (
    <section className="ov-card ov-person" aria-labelledby="potd-h">
      <div className="ov-person-top">
        <span className="ov-muted">Person of the day</span>
        {key && <button className={`ov-bookmark${saved ? " on" : ""}`} aria-pressed={saved} aria-label={saved ? `Remove ${person.name}’s passage from your saves` : `Save ${person.name}’s key passage (${formatRef(key)})`} title={saved ? "Saved" : `Save ${formatRef(key)}`}
          onClick={() => toast(toggleBookmark(key) === "added" ? `Saved ${person.name}’s passage, ${formatRef(key)}` : "Removed from your saves")}>{saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}</button>}
      </div>
      <div className="ov-person-main">
        <Link to={`/library/people/${person.id}`} className="ov-person-pic" aria-label={`${person.name}’s page`}><img src={portrait(person.id)} alt="" /></Link>
        <div className="ov-person-tx">
          <Link id="potd-h" to={`/library/people/${person.id}`} className="ov-title">{person.name}</Link>
          <span className="ov-muted sm">{person.title}</span>
          {key && <div className="ov-person-passage">
            <div className="ov-plan-next"><span className="ov-plan-step">Key passage</span><Link className="ov-plan-ref" to={refToPath(key)}>{formatRef(key)}</Link></div>
            {person.keyRefs[0]?.why && <h3 className="ov-title">{person.keyRefs[0].why}</h3>}
          </div>}
          <p className="ov-clamp3">{person.bio}</p>
        </div>
      </div>
      <div className="ov-person-foot">
        <NarrateButton variant="strip" id={`person-${person.id}`} role={`person:${person.id}`} persona={personaOf(person)} label={`${person.name} tells ${pronoun} story`} sub="In their own voice · new each day" className="ov-person-voice" {...personStorySource(person)} />
        <Link className="ov-round" to={`/library/people/${person.id}`} aria-label={`Open ${person.name}’s page`}><ArrowRight size={17} /></Link>
      </div>
    </section>
  );
}

/** The books row. On phones it shows exactly two books, with arrows over the pictures that step one book left or right
 *  and wrap around (past the last comes the first, before the first the last). On computers the wrapper and arrows
 *  don't exist in the layout (display: contents / none). */
function Shelf({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);
  const step = (dir: -1 | 1) => {
    const el = ref.current, li = el?.querySelector("li");
    if (!el || !li) return;
    const max = el.scrollWidth - el.clientWidth;
    if (dir > 0 && el.scrollLeft >= max - 4) el.scrollTo({ left: 0, behavior: "smooth" });
    else if (dir < 0 && el.scrollLeft <= 4) el.scrollTo({ left: max, behavior: "smooth" });
    else el.scrollBy({ left: dir * (li.getBoundingClientRect().width + (parseFloat(getComputedStyle(el).columnGap) || 10)), behavior: "smooth" });
  };
  return (
    <div className="ov-shelf-wrap">
      <ul ref={ref} className="ov-shelf">{children}</ul>
      <button type="button" className="ov-shelf-nav prev" aria-label="Previous book" onClick={() => step(-1)}><ChevronLeft size={20} /></button>
      <button type="button" className="ov-shelf-nav next" aria-label="Next book" onClick={() => step(1)}><ChevronRight size={20} /></button>
    </div>
  );
}

export default function Home() {
  const nav = useNavigate();
  const ui = useUi();
  const last = useStore(readingStore, (s) => s.last);
  const recents = useStore(readingStore, (s) => s.recents);
  const lib = useStore(libraryStore);
  const progress = useStore(plansStore, (s) => s.progress);
  const attempts = useStore(practiceStore, (s) => s.attempts);
  const studio = useStore(studioStore);
  const study = activeStudy(studio);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  // hero: the last three distinct chapters read (or three places to start), one featured at a time
  const featured = useMemo(() => {
    const seen = new Set<string>(), out: { ref: Ref; at?: number }[] = [];
    for (const r of recents) { const k = `${r.ref.book}.${r.ref.ch}`; if (!seen.has(k)) { seen.add(k); out.push({ ref: r.ref, at: r.at }); } if (out.length === 3) break; }
    if (!out.length && last) out.push({ ref: last });
    for (const s of STARTERS) if (out.length < 3 && !seen.has(`${s.book}.${s.ch}`)) out.push({ ref: s });
    return out;
  }, [recents, last]);
  const [fi, setFi] = useState(0);
  // phones: which card of the swipeable Today row is in view (for its page dots)
  const sideRef = useRef<HTMLDivElement>(null);
  const [sideIx, setSideIx] = useState(0);
  const onSideScroll = () => {
    const el = sideRef.current;
    if (el) setSideIx(el.scrollLeft > (el.scrollWidth - el.clientWidth) / 2 ? 1 : 0);
  };
  const cur = featured[Math.min(fi, featured.length - 1)];
  const book = getBook(cur.ref.book)!;
  const visited = new Set(recents.filter((r) => r.ref.book === book.id).map((r) => r.ref.ch));
  const section = SECTIONS[sectionOf(book.id)];

  // plan
  const PLANS = usePlans();
  const firstOpen = PLANS.map((p) => ({ p, st: planStats(p, progress[p.id]?.completed) })).filter((x) => progress[x.p.id] && !x.st.complete)
    .sort((a, b) => (progress[b.p.id]?.startedAt ?? 0) - (progress[a.p.id]?.startedAt ?? 0))[0]?.p.id
    // nothing in progress: a different plan each day (the same for everyone that day)
    ?? PLANS[Math.floor(Date.now() / 864e5) % PLANS.length]?.id ?? "hebrews-11";
  const plan = PLANS.find((p) => p.id === firstOpen)!;
  const pst = planStats(plan, progress[plan.id]?.completed);
  const planInProgress = !!progress[plan.id];
  const planImage = plan.image ?? `/covers/thumb/${plan.sessions[0]?.ref.book ?? "HEB"}.webp`;
  const nextIx = pst.next ? plan.sessions.findIndex((x) => x.id === pst.next!.id) : -1;
  const sessionsDone = Object.values(progress).reduce((n, p) => n + Object.keys(p.completed).length, 0);

  // person of the day
  const day = Math.floor(Date.now() / 864e5);
  const pool = PEOPLE_OF_THE_DAY.map((id) => CHARACTERS.find((c) => c.id === id)).filter((c): c is (typeof CHARACTERS)[number] => !!c);
  const person = pool[day % pool.length];

  // practice queue: what was missed, otherwise what is new
  // (the question bank is large, so it loads after Home has drawn)
  const [bank, setBank] = useState<typeof import("@/content/practice-bank") | null>(null);
  useEffect(() => { let on = true; void import("@/content/practice-bank").then((m) => { if (on) setBank(m); }); return () => { on = false; }; }, []);
  const pq = useMemo(() => bank?.homeQueue(attempts) ?? { missed: 0, list: [] }, [bank, attempts]);
  const missed = pq.missed, queue = pq.list;
  // counted like the Practice page: scored questions only (reflections are private and never scored)
  const graded = bank?.BANK_GRADED ?? [];
  const total = graded.length || 1;
  const attempted = graded.filter((q) => attempts[q.id]).length, correct = graded.filter((q) => attempts[q.id]?.correct).length;

  // verse for today
  const daily = useMemo(() => passageOfTheDay(), []);
  const { verses } = usePassage(daily);
  const verseText = (verses ?? []).map((v) => v.text).join(" ");
  const saved = lib.bookmarks.some((b) => refKey(b.ref) === refKey(daily));

  const readBooks = new Set(recents.map((r) => r.ref.book));
  const feed = useMemo(() => {
    const out: { at: number; icon: React.ReactNode; text: React.ReactNode; to: string }[] = [];
    for (const n of lib.notes) out.push({ at: n.updatedAt, icon: <NotebookPen size={14} />, text: <>Note <b>{n.title || "Untitled"}</b></>, to: `/notes?note=${n.id}` });
    for (const h of lib.highlights) out.push({ at: h.createdAt, icon: <Highlighter size={14} />, text: <>Highlighted <b>{formatRef(h.ref)}</b></>, to: refToPath(h.ref) });
    for (const b of lib.bookmarks) out.push({ at: b.createdAt, icon: <Bookmark size={14} />, text: <>Saved <b>{formatRef(b.ref)}</b></>, to: refToPath(b.ref) });
    for (const p of PLANS) for (const [sid, at] of Object.entries(progress[p.id]?.completed ?? {})) {
      const s = p.sessions.find((x) => x.id === sid);
      if (s) out.push({ at, icon: <Check size={14} />, text: <>Finished <b>{s.title}</b></>, to: `/plans/${p.id}?session=${sid}` });
    }
    return out.sort((a, b) => b.at - a.at).slice(0, 4);
  }, [lib, progress, PLANS]);

  return (
    <div className="page home ov">
      <header className="ov-head">
        <div>
          <h1>{greeting} <span className="serif">ready to read?</span></h1>
          <p>Bible Study · {plan.title}{pst.done ? ` · ${pst.done} of ${pst.total} sessions complete` : ` · ${pst.total} sessions to begin`}</p>
        </div>
        <Link className="ov-pill dark" to="/studio"><Layers size={17} /> Open Study Studio</Link>
      </header>

      <div className="ov-grid">
        {/* hero */}
        <section className="ov-hero hero2 c8" aria-labelledby="hero2-h">
          {/* the book's picture fills the card: dark on the left behind the text, clear on the right */}
          <BookCover key={book.id} book={book.id} size="full" title={false} className="ov-hero-bg" priority sizes="(max-width: 600px) 100vw, 60vw" />
          <div className="ov-hero-shade" aria-hidden />
          <div className="ov-glow" aria-hidden />
          <div className="ov-hero-text">
            <span className="glass-chip"><i className="dot" />{last ? "Continue reading" : "Start here"}</span>
            <h2 id="hero2-h">{book.name}{book.chapters > 1 && <><br /><span className="serif">chapter {cur.ref.ch}</span></>}</h2>
            <p>{cur.at ? `${formatRef(cur.ref)} · opened ${ago(cur.at)}. ` : ""}{section?.blurb ?? ""}{section ? "." : ""}</p>
            <div className="ov-hero-actions hero2-actions">
              <button className="ov-pill accent btn primary" onClick={() => nav(refToPath(cur.ref))}>{last ? "Continue reading" : `Open ${formatRef(cur.ref)}`} <ArrowRight size={17} /></button>
              <div className="ov-seg" role="radiogroup" aria-label="Featured chapter">
                {featured.map((f, i) => (
                  <button key={refKey(f.ref)} role="radio" aria-checked={i === fi} onClick={() => setFi(i)}>{bookAbbr(f.ref.book)}{getBook(f.ref.book)!.chapters > 1 ? ` ${f.ref.ch}` : ""}</button>
                ))}
              </div>
            </div>
          </div>
          <div className="ov-hero-art">
            <Link to={refToPath(cur.ref)} className="ov-hero-tag" aria-label={`Open ${formatRef(cur.ref)}`}>{book.testament === "OT" ? "Old Testament" : "New Testament"} · {section?.name}</Link>
            {/* where this chapter sits in its book: one tick per chapter (here, opened, the rest); a tick opens its chapter */}
            <div className="ov-place">
              <div className="ov-place-head">
                <span className="ov-place-label">{book.name}</span>
                <span className="ov-place-num"><b>{cur.ref.ch}</b><small>/ {book.chapters}</small></span>
              </div>
              <div className={`ov-place-ticks${book.chapters > 40 ? " dense" : ""}`} role="list" aria-label={`Chapters of ${book.name}`}>
                {Array.from({ length: book.chapters }, (_, i) => i + 1).map((n) => (
                  <Link key={n} role="listitem" to={refToPath({ book: book.id, ch: n, ed: cur.ref.ed })} title={`${book.name} ${n}`} aria-label={`${book.name} ${n}${n === cur.ref.ch ? " (this chapter)" : visited.has(n) ? " (opened)" : ""}`}
                    className={n === cur.ref.ch ? "here" : visited.has(n) ? "seen" : ""} />
                ))}
              </div>
              <div className="ov-place-foot">
                <span>{visited.size ? `${visited.size} of ${book.chapters} opened` : `${book.chapters} chapter${book.chapters > 1 ? "s" : ""}`}</span>
                <button onClick={ui.openPicker}>All chapters</button>
              </div>
            </div>
          </div>
        </section>

        {/* phones: Practice and Huddle (the live group quiz, otherwise a tab inside Practice), which aren't in the bottom bar;
            computers have them in the side rail, so it's hidden there */}
        <nav className="ov-shortcuts" aria-label="Practice shortcuts">
          <Link to="/practice" className="ov-sc">
            <span className="ov-sc-head"><span className="ov-sc-ic"><GraduationCap size={20} /></span><ArrowUpRight size={17} className="ov-sc-go" aria-hidden /></span>
            <span className="ov-sc-tx"><b>Practice</b><small>{bank ? `${attempted} of ${graded.length.toLocaleString()} answered` : "Questions on every book"}</small></span>
          </Link>
          <Link to="/practice?tab=huddle" className="ov-sc">
            <span className="ov-sc-head"><span className="ov-sc-ic"><Users size={20} /></span><span className="ov-sc-status"><ArrowUpRight size={17} className="ov-sc-go" aria-hidden /><span className="ov-sc-live"><i aria-hidden />Live</span></span></span>
            <span className="ov-sc-tx"><b>Huddle</b><small>Quiz with your group</small></span>
          </Link>
        </nav>

        {/* right column, matched to the hero; on phones a row that swipes sideways */}
        <div className="ov-side c4" aria-label="Today for you" ref={sideRef} onScroll={onSideScroll}>
          <section className="ov-card ov-plan">
            <div className="ov-row"><span className="ov-strong">{pst.done ? "Continue your plan" : planInProgress ? "Your plan" : "Plan of the day"}</span><span className="num">{pst.done}/{pst.total}</span></div>
            <Link className="ov-plan-head" to={`/plans/${plan.id}`}>
              <img src={planImage} alt="" />
              <span><b>{plan.title}</b><small>{plan.subtitle}</small></span>
            </Link>
            {pst.next ? <>
              <div className="ov-plan-next">
                <span className="ov-plan-step">Session {nextIx + 1}</span>
                <span className="ov-plan-ref">{formatRef(pst.next.ref)}</span>
              </div>
              <div className="ov-title">{pst.next.title}</div>
              <p className="ov-clamp2"><span className="ov-plan-summary">{plan.blurb} </span>{pst.next.objective}</p>
            </> : <div className="ov-title"><Check size={20} /> {plan.title} complete</div>}
            <div className="ov-plan-foot">
              <PlanIntroduction plan={plan} progress={{ ...pst, started: planInProgress }} variant="strip" label="About this plan" className="ov-plan-voice" />
              <div className="ov-bars">{plan.sessions.map((s) => <span key={s.id} className={progress[plan.id]?.completed[s.id] ? "done" : s.id === pst.next?.id ? "next" : ""} />)}</div>
              <Link className="ov-round" to={pst.next ? `/plans/${plan.id}?session=${pst.next.id}` : "/plans"} aria-label={pst.next ? `Open ${pst.next.title}` : "All plans"}><ArrowRight size={17} /></Link>
            </div>
          </section>
          {person && (
            <PersonOfTheDay person={person} />
          )}
        </div>
        {person && <div className="ov-dots" aria-hidden>{[0, 1].map((i) => <span key={i} className={i === sideIx ? "on" : ""} />)}</div>}

        {/* books of the Bible, like a periodic table */}
        <section className="ov-card ov-books c8" aria-labelledby="books-h">
          <div className="ov-row"><h3 id="books-h" className="ov-h-serif">Books <span className="serif">of the Bible</span></h3><Link className="ov-link" to="/library">Explore all 66 <ArrowUpRight size={15} /></Link></div>
          <Shelf>
            {TOP_BOOKS.map((id) => getBook(id)!).map((b) => (
              <li key={b.id}>
                <Link to={refToPath({ book: b.id, ch: b.id === book.id ? cur.ref.ch : 1, ed: cur.ref.ed })} aria-label={`${b.name}, ${b.chapters} chapter${b.chapters > 1 ? "s" : ""}`}
                  className={`ov-book${b.id === book.id ? " on" : ""}`}>
                  {coverSrc(b.id) && <img src={coverSrc(b.id)!} alt="" decoding="async" draggable={false} />}
                  {readBooks.has(b.id) && <span className="ov-book-read">{b.id === book.id ? "Reading" : "Opened"}</span>}
                  <span className="ov-book-tx"><b>{b.name}</b><small>{b.chapters} chapter{b.chapters > 1 ? "s" : ""}</small></span>
                </Link>
              </li>
            ))}
          </Shelf>
          <Link className="ov-explore" to="/library"><span><b>Explore the Library</b><small>All 66 books · 39 Old Testament · 27 New Testament</small></span><ArrowRight size={18} /></Link>
        </section>

        <h2 className="ov-sec ov-sec-grow">Keep <span className="serif">growing</span></h2>

        <section className="ov-card ov-queue c4" aria-labelledby="queue-h">
          <div className="ov-row"><h3 id="queue-h">{missed ? "Revisit what you missed" : "Practice queue"}</h3><Link className="ov-link" to="/practice">{bank ? `${graded.length.toLocaleString()} questions` : "All questions"}</Link></div>
          <ol>
            {queue.map((q, i) => (
              <li key={q.id}><Link to="/practice">
                <span className="ov-n">{String(i + 1).padStart(2, "0")}</span>
                <span className="ov-q"><b>{q.prompt}</b><small>{q.topic} · {formatRef(q.ref)}</small></span>
                <ArrowRight size={16} />
              </Link></li>
            ))}
            {!bank && [0, 1, 2, 3, 4].map((n) => <li key={n} className="ov-q-skel" aria-hidden><span /></li>)}
            {bank && !queue.length && <li className="ov-done">Every question answered correctly. Try a new plan for more.</li>}
          </ol>
          <div className="ov-queue-foot">
            <div>
              <div className="ov-row sm"><span>{attempted ? `${correct} correct of ${attempted} attempted` : "No questions attempted yet"}</span><span className="num">{attempted}/{graded.length.toLocaleString()}</span></div>
              <div className="ov-track"><i style={{ width: `${(attempted / total) * 100}%` }} /></div>
            </div>
            <Link className="ov-pill dark sm" to="/practice">Practise <ArrowRight size={15} /></Link>
          </div>
        </section>

        {/* bottom row */}
        <section className="ov-card ov-studio c4">
          <span className="ov-kicker"><Sparkles size={15} /> Study Studio</span>
          <h3 className="ov-title">Auto connect</h3>
          <p>Place people on the canvas, and Studio draws the links between them with the verse behind each one.</p>
          <ul className="ov-links" aria-label="Links Studio finds">
            {LINKS.map((l) => (
              <li key={l.a + l.b}>
                <span className="pair">{[l.a, l.b].map((id) => <img key={id} src={portrait(id)} alt="" />)}</span>
                <span><b>{l.label}</b> <small>{l.why}</small></span>
                <span className="ref">{l.ref}</span>
              </li>
            ))}
          </ul>
          <div className="ov-studio-foot">
            <svg className="ov-mini" viewBox="0 0 72 72" aria-hidden>
              <defs>{[[16, 19], [56, 19], [36, 54]].map(([x, y], i) => <clipPath key={i} id={`ovm${i}`}><circle cx={x} cy={y} r="9" /></clipPath>)}</defs>
              <g className="ov-mini-links">
                <path d="M16 19 Q36 6 56 19" /><path d="M16 19 Q20 44 36 54" /><path d="M56 19 Q52 44 36 54" />
              </g>
              <g className="ov-mini-pins"><circle cx="36" cy="12.5" r="2.6" /><circle cx="22.5" cy="40" r="2.6" /><circle cx="49.5" cy="40" r="2.6" /></g>
              {TRIO.map((id, i) => {
                const [x, y] = [[16, 19], [56, 19], [36, 54]][i];
                return (
                  <g key={id} className="ov-mini-node">
                    <circle cx={x} cy={y} r="11.5" className="ring" />
                    <image href={portrait(id)} x={x - 9} y={y - 9} width="18" height="18" preserveAspectRatio="xMidYMin slice" clipPath={`url(#ovm${i})`} />
                  </g>
                );
              })}
            </svg>
            <Link className="ov-pill line sm" to="/studio">{study ? "Open" : "Try it"} <ArrowRight size={15} /></Link>
          </div>
        </section>

        <section className="ov-card ov-verse c4" aria-labelledby="verse-h">
          <div className="ov-verse-head"><h3 className="ov-h-serif">Verse <span className="serif">of the day</span></h3><span className="ov-muted sm">World English Bible</span></div>
          <blockquote id="verse-h" className={`ov-quote${verseText.length > 320 ? " xlong" : verseText.length > 170 ? " long" : ""}`}><span>{verses ? verseText : "…"}</span></blockquote>
          <div className="ov-row ov-verse-foot">
            <Link className="ov-verse-ref" to={refToPath(daily)}>{formatRef(daily)}</Link>
            <div className="ov-verse-actions">
              <button className="ov-verse-tool" aria-pressed={saved} aria-label={saved ? "Remove from review" : "Save verse for review"} onClick={() => toast(toggleBookmark(daily) === "added" ? `Saved ${formatRef(daily)} for review` : `Removed ${formatRef(daily)}`)}>{saved ? <BookmarkCheck size={17} /> : <Bookmark size={17} />}</button>
              <ListenButton id="daily" iconOnly className="ov-verse-tool" label="Listen to the verse" parts={() => (verses ?? []).map((v) => ({ key: String(v.v), text: v.text }))} />
              <Link className="ov-pill dark sm" to={refToPath(daily)}>Read <ArrowRight size={14} /></Link>
            </div>
          </div>
        </section>

        <section className="ov-card ov-recent c4" aria-labelledby="recent-h">
          <div className="ov-row"><h3 id="recent-h">Your notes &amp; saves</h3><Link className="ov-link" to="/notes">Open <ArrowUpRight size={15} /></Link></div>
          <div className="glance">
            <Link to="/notes"><b>{lib.notes.length}</b><span>notes</span></Link>
            <Link to="/notes?tab=highlights"><b>{lib.highlights.length}</b><span>highlights</span></Link>
            <Link to="/practice"><b>{lib.bookmarks.length}</b><span>saved</span></Link>
            <Link to="/plans"><b>{sessionsDone}</b><span>sessions</span></Link>
          </div>
          {feed.length ? (
            <ul className="mini-feed">
              {feed.map((f, i) => <li key={i}><Link to={f.to}><span className="mf-ic">{f.icon}</span><span className="mf-tx">{f.text}</span><span className="tiny">{ago(f.at)}</span></Link></li>)}
            </ul>
          ) : (
            <>
              <p className="ov-muted sm ov-empty">Nothing yet — your notes and saves will show up here. Start with one of these:</p>
              <ul className="ov-starts">
                <li><Link to={refToPath(daily)}><span className="mf-ic"><Highlighter size={14} /></span>Highlight a line in today’s verse</Link></li>
                <li><Link to="/notes"><span className="mf-ic"><NotebookPen size={14} /></span>Write your first note</Link></li>
                <li><Link to="/plans"><span className="mf-ic"><Check size={14} /></span>Finish a plan session</Link></li>
              </ul>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

