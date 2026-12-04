import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, BookOpen, GitFork, Search, Wrench } from "lucide-react";
import { BookCover, coverSrc } from "@/components/BookCover";
import { PeopleGrid } from "./People";
import { ScenesGallery } from "./Scenes";
import { NamesList, TOOLS } from "./Tools";
import { CHARACTERS, getCharacter, portrait } from "@/content/characters";
import { FAMILY_TREES, treeMembers } from "@/content/family";
import { SCENES, sceneImg } from "@/content/scenes";
import { SECTIONS, sectionBooks } from "@/content/sections";
import { GLOSSARY, GUIDES, getGuide } from "@/content/library";
import { PLANS } from "@/content/plans";
import { BOOKS, bookFromSlug, bookSlug, formatRef, refToPath } from "@/lib/refs";

const RefLink = ({ r }: { r: Parameters<typeof refToPath>[0] }) => <Link to={refToPath(r)} className="ref-link">{formatRef(r)}</Link>;

const TABS: [string, string, number][] = [["books", "Books", 66], ["people", "People", CHARACTERS.length], ["scenes", "Scenes", SCENES.length], ["family", "Family trees", FAMILY_TREES.length], ["names", "Names", CHARACTERS.length], ["glossary", "Glossary", GLOSSARY.length]];

/** One search across books, people, scenes and tools. */
function JumpSearch() {
  const [q, setQ] = useState("");
  const nav = useNavigate();
  const t = q.trim().toLowerCase();
  const hits = !t ? [] : [
    ...BOOKS.filter((b) => b.name.toLowerCase().includes(t)).map((b) => ({ k: "Book", label: b.name, to: getGuide(b.id) ? `/library/${bookSlug(b.id)}` : refToPath({ book: b.id, ch: 1, ed: "eng-webp" }), img: coverSrc(b.id) })),
    ...CHARACTERS.filter((c) => c.name.toLowerCase().includes(t)).map((c) => ({ k: "Person", label: c.name, to: `/library/people/${c.id}`, img: portrait(c.id) as string | null })),
    ...SCENES.filter((x) => x.title.toLowerCase().includes(t)).map((x) => ({ k: "Scene", label: x.title, to: `/library/scenes/${x.id}`, img: sceneImg(x.id, "thumb") as string | null })),
    ...TOOLS.filter((x) => x.title.toLowerCase().includes(t)).map((x) => ({ k: "Tool", label: x.title, to: x.to, img: null as string | null })),
  ].slice(0, 8);
  return (
    <div className="lx-jump" role="search">
      <div className="search-field"><Search size={17} /><input aria-label="Search the Library" placeholder="Search books, people, scenes, tools" value={q} onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" && hits[0]) nav(hits[0].to); if (e.key === "Escape") setQ(""); }} /></div>
      {t && (
        <ul className="lx-hits" aria-label="Search results">
          {hits.length === 0 ? <li className="lx-none">Nothing found for “{q}”</li> : hits.map((h) => (
            <li key={h.k + h.to}><Link to={h.to}>{h.img ? <img src={h.img} alt="" /> : <span className="lx-hit-ic"><Wrench size={15} /></span>}<strong>{h.label}</strong><small>{h.k}</small></Link></li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function LibraryIndex() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") ?? "books";
  const [q, setQ] = useState(params.get("q") ?? "");
  const [testament, setTestament] = useState<"all" | "OT" | "NT">("all");
  const [guidesOnly, setGuidesOnly] = useState(false);
  const terms = GLOSSARY.filter((g) => !q.trim() || (g.term + " " + g.def).toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="page lx">
      <section className="lx-hero">
        <div className="lx-hero-tx">
          <span className="glass-chip"><i className="dot" />Bible Library</span>
          <h1>Everything <span className="serif">behind the text</span></h1>
          <p>Guides to the books, the people who lived the story, the scenes they saw and the families they came from.</p>
          <JumpSearch />
          <dl className="lx-stats">
            <div><dt>Books</dt><dd>66</dd></div>
            <div><dt>People</dt><dd>{CHARACTERS.length}</dd></div>
            <div><dt>Scenes</dt><dd>{SCENES.length}</dd></div>
            <div><dt>Families</dt><dd>{FAMILY_TREES.length}</dd></div>
            <div><dt>Guides</dt><dd>{GUIDES.length}</dd></div>
          </dl>
        </div>
        <div className="lx-mosaic" aria-hidden>
          <img className="m0" src={portrait("moses", "full")} alt="" />
          <img className="m1" src={portrait("esther")} alt="" />
          <img className="m2" src={portrait("paul", "full")} alt="" />
          <img className="m3" src={portrait("david")} alt="" />
          <img className="m4" src={portrait("mary")} alt="" />
        </div>
      </section>

      <section className="lx-tools" aria-labelledby="tools-h">
        <div className="lx-head"><h2 id="tools-h">Tools</h2><span className="serif">to dig a little deeper</span></div>
        <ul className="lx-tools-2">
          {TOOLS.map((t) => (
            <li key={t.id}>
              <Link to={t.to} className="lx-tool big">
                <span className="lx-tool-ic">{t.icon}</span>
                <span className="lx-tool-tx"><strong>{t.title}</strong><small>{t.blurb}</small></span>
                <span className="lx-tool-cta">Open <ArrowUpRight size={15} /></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="lx-tabs" role="tablist" aria-label="Library sections">
        {TABS.map(([k, l, n]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setParams({ tab: k })}>{l} <span>{n}</span></button>)}
      </div>

      {tab === "books" && (
        <>
          <div className="lx-toolbar">
            <div className="search-field" style={{ maxWidth: 320 }}><Search size={16} /><input aria-label="Find a book" placeholder="Find a book" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <div className="seg2" role="group" aria-label="Testament">
              {([["all", "Both"], ["OT", "Old Testament"], ["NT", "New Testament"]] as const).map(([k, l]) => <button key={k} aria-pressed={testament === k} onClick={() => setTestament(k)}>{l}</button>)}
            </div>
            <label className="lib-toggle"><input className="switch" type="checkbox" role="switch" checked={guidesOnly} onChange={(e) => setGuidesOnly(e.target.checked)} /> Only books with a guide</label>
          </div>
          {SECTIONS.map((sec, si) => {
            const list = sectionBooks(sec).filter((b) => (testament === "all" || b.testament === testament) && (!guidesOnly || getGuide(b.id)) && (!q.trim() || b.name.toLowerCase().includes(q.trim().toLowerCase())));
            if (!list.length) return null;
            const chapters = list.reduce((n, b) => n + b.chapters, 0);
            return (
              <section key={sec.name} className="lx-sec" aria-labelledby={`sec-${sec.from}`}>
                <header className="lx-sec-head">
                  <span className="lx-num">{String(si + 1).padStart(2, "0")}</span>
                  <h2 id={`sec-${sec.from}`}>{sec.name}</h2>
                  <p className="serif">{sec.blurb}</p>
                  <span className="tiny">{list.length} book{list.length > 1 ? "s" : ""} · {chapters} chapters</span>
                </header>
                <ul className="lx-books">
                  {list.map((b) => {
                    const g = getGuide(b.id);
                    return (
                      <li key={b.id}>
                        <Link to={g ? `/library/${bookSlug(b.id)}` : refToPath({ book: b.id, ch: 1, ed: "eng-webp" })} className="lx-book" aria-label={`${b.name}${g ? ", open the guide" : ", read chapter 1"}`}>
                          <BookCover book={b.id} title={false}>{g && <span className="lx-guide">Guide</span>}</BookCover>
                          <span className="lx-book-tx">
                            <small className="lx-kicker">{b.testament === "OT" ? "Old Testament" : "New Testament"}</small>
                            <strong>{b.name}</strong>
                            <small>{b.chapters} chapter{b.chapters > 1 ? "s" : ""}{g ? ` · ${g.tagline}` : ""}</small>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </>
      )}
      {tab === "glossary" && (
        <>
          <div className="lx-gloss-intro">
            <div>
              <h2>Words you’ll meet <span className="serif">in the Bible</span></h2>
              <p className="muted">Short, plain explanations of words that come up when you read Scripture or hear it taught, each with a passage where you can see it used. Tap a reference to open it in the Reader.</p>
            </div>
            <span className="lx-gloss-count"><b>{GLOSSARY.length}</b> words</span>
          </div>
          <div className="lx-toolbar"><div className="search-field" style={{ maxWidth: 420 }}><Search size={16} /><input aria-label="Search the glossary" placeholder="Search words, e.g. covenant" value={q} onChange={(e) => setQ(e.target.value)} /></div></div>
          {terms.length === 0 ? <div className="empty"><h3>No matching terms</h3><p>Try a shorter word.</p></div> : (
            <dl className="glossary lx-gloss">
              {terms.map((t) => (
                <div key={t.term} className="card pad">
                  <dt><span className="lx-letter" aria-hidden>{t.term[0]}</span>{t.term}</dt><dd>{t.def}</dd>
                  {t.refs && <p className="tiny">See {t.refs.map((r, i) => <span key={i}>{i ? ", " : ""}<RefLink r={r} /></span>)}</p>}
                </div>
              ))}
            </dl>
          )}
        </>
      )}
      {tab === "people" && <PeopleGrid />}
      {tab === "scenes" && <ScenesGallery />}
      {tab === "family" && (
        <ul className="lx-families">
          {FAMILY_TREES.map((t) => {
            const m = treeMembers(t);
            const faces = m.filter((x) => getCharacter(x)).slice(0, 5);
            return (
              <li key={t.id}>
                <Link to={`/library/family?t=${t.id}`} className="lx-family">
                  <span className="lx-faces">{faces.map((f) => <img key={f} src={portrait(f)} alt="" loading="lazy" />)}</span>
                  <strong>{t.title}</strong>
                  <small>{t.blurb}</small>
                  <span className="lx-fam-foot"><GitFork size={14} /> {m.length} people · open the tree <ArrowUpRight size={14} /></span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {tab === "names" && <NamesList />}
    </div>
  );
}

export function GuidePage() {
  const { book: slug } = useParams();
  const b = slug ? bookFromSlug(slug) : undefined;
  const g = b ? getGuide(b.id) : undefined;
  if (!b || !g) return <div className="page"><div className="empty" style={{ maxWidth: 560, margin: "40px auto" }}><h3>No guide for “{slug}”</h3><p>Guides are published for Genesis, Psalms, Mark, John, Acts, Romans and Hebrews.</p><Link className="btn primary" to="/library" style={{ marginTop: 12 }}>Back to the Library</Link></div></div>;
  const plans = PLANS.filter((p) => g.plans.includes(p.id));
  return (
    <div className="page">
      <div className="page-title">
        <div><Link to="/library" className="tiny-link"><ArrowLeft size={13} /> Bible Library</Link><h1 style={{ marginTop: 6 }}>{b.name} <span className="serif">guide</span></h1><p className="muted">{g.tagline}</p></div>
        <Link className="btn dark lg" to={refToPath({ book: b.id, ch: 1, ed: "eng-webp" })}><BookOpen size={17} /> Read {b.name}</Link>
      </div>
      <div className="guide-layout">
        <div style={{ display: "grid", gap: "var(--gap)" }}>
          <section className="card pad"><span className="badge-pill">Close reading · what the book is</span><h2 className="card-h-sm" style={{ margin: "10px 0" }}>Overview</h2>{g.overview.map((p, i) => <p key={i} style={{ marginBottom: 10 }}>{p}</p>)}</section>
          <section className="card pad"><span className="badge-pill">Close reading · structure</span><h2 className="card-h-sm" style={{ margin: "10px 0" }}>Reading outline</h2>
            <ol className="outline-list">{g.outline.map((o, i) => <li key={i}><span>{o.label}</span><RefLink r={o.ref} /></li>)}</ol></section>
          <section className="card pad"><span className="badge-pill">Close reading · themes</span><h2 className="card-h-sm" style={{ margin: "10px 0" }}>Significant themes</h2>
            {g.themes.map((t) => <div key={t.title} style={{ marginBottom: 14 }}><strong>{t.title}</strong><p className="muted">{t.text}</p><p className="tiny">{t.refs.map((r, i) => <span key={i}>{i ? " · " : ""}<RefLink r={r} /></span>)}</p></div>)}</section>
          <section className="card pad interp"><span className="badge-pill interp">Interpretive notes · Christians differ</span><h2 className="card-h-sm" style={{ margin: "10px 0" }}>Interpretation</h2>{g.interpretive.map((n) => <div key={n.title}><strong>{n.title}</strong><p className="muted">{n.text}</p></div>)}</section>
          <section className="card pad interp"><span className="badge-pill interp">Application · suggestions, not the text</span><h2 className="card-h-sm" style={{ margin: "10px 0" }}>Putting it to use</h2><ul className="plain-list">{g.application.map((a, i) => <li key={i}>{a}</li>)}</ul></section>
        </div>
        <aside style={{ display: "grid", gap: "var(--gap)", alignContent: "start" }}>
          <section className="card pad"><h2 className="card-h-sm">Authorship &amp; date</h2><p style={{ margin: "8px 0" }}>{g.authorship.summary}</p>{g.authorship.uncertain && <p className="muted"><strong>Uncertain:</strong> {g.authorship.uncertain}</p>}
            <h3 className="eyebrow" style={{ marginTop: 12 }}>Sources</h3><ul className="plain-list tiny">{g.authorship.sources.map((s, i) => <li key={i}>{s.label}{s.ref && <> <RefLink r={s.ref} /></>}</li>)}</ul></section>
          <section className="card pad"><h2 className="card-h-sm">Key passages</h2><ul className="plain-list">{g.keyRefs.map((k, i) => <li key={i}><RefLink r={k.ref} /> <span className="muted">— {k.why}</span></li>)}</ul></section>
          <section className="card pad"><h2 className="card-h-sm">Continue</h2>
            <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
              <Link className="btn" to={refToPath({ book: b.id, ch: 1, ed: "eng-webp" })}>Open in the Reader</Link>
              {plans.map((p) => <Link key={p.id} className="btn" to={`/plans/${p.id}`}>Study plan: {p.title}</Link>)}
              {b.id === "HEB" && <Link className="btn" to="/atlas?tab=timeline&t=heb11">Hebrews 11 timeline</Link>}
              {b.id === "ACT" && <Link className="btn" to="/atlas">Acts 16 journey map</Link>}
            </div></section>
        </aside>
      </div>
    </div>
  );
}
