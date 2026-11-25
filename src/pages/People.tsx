import { useState, type ReactElement } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, BookOpen, Calendar, GitFork, Layers, ListChecks, Map as MapIcon, MapPin, Quote, Search, Sparkles, Tag, Users } from "lucide-react";
import { FamilyCard } from "./Family";
import { ERAS, eraOf } from "@/content/eras";
import { hasFamily, relativesOf, treeOf } from "@/content/family";
import { NarrateButton } from "@/components/Narrate";
import { ScrollArea } from "@/components/ScrollArea";
import { PassageText, usePassage } from "@/components/PassageText";
import { toast } from "@/components/Toast";
import { CHARACTERS, getCharacter, portrait, type Character } from "@/content/characters";
import { getJourney } from "@/content/journeys";
import { getPlan } from "@/content/plans";
import { getProfile } from "@/content/profiles";
import { sceneImg, scenesOfPerson } from "@/content/scenes";
import { formatRef, getBook, refToPath } from "@/lib/refs";
import { addPersonCard, ensureActiveStudy } from "@/lib/studio";

/** Portrait grid used by the Library’s People tab. */
export function PeopleGrid() {
  const [t, setT] = useState<"all" | "OT" | "NT">("all");
  const [view, setView] = useState<"era" | "az">("era");
  const [q, setQ] = useState("");
  const qq = q.trim().toLowerCase();
  const list = [...CHARACTERS].sort((a, b) => a.order - b.order)
    .filter((c) => (t === "all" || c.testament === t) && (!qq || `${c.name} ${c.title}`.toLowerCase().includes(qq)));
  const card = (c: (typeof CHARACTERS)[number]) => (
    <li key={c.id}>
      <Link to={`/library/people/${c.id}`} className="px-card">
        <img src={portrait(c.id)} alt="" loading="lazy" />
        <span className="px-book">{getBook(c.book)?.name}</span>
        <span className="px-tx">
          <strong>{c.name}</strong>
          <em className="serif">{c.title}</em>
          <span className="px-meta">
            {c.speaks.length > 0 && <span title="Passages where they speak"><Quote size={11} /> {c.speaks.length}</span>}
            {hasFamily(c.id) && <span title="In a family tree"><GitFork size={11} /> family</span>}
            {c.journey && <span title="Has a journey map"><MapIcon size={11} /> journey</span>}
          </span>
        </span>
      </Link>
    </li>
  );
  const eras = ERAS.map((e) => ({ e, people: list.filter((c) => eraOf(c) === e) })).filter((x) => x.people.length);
  return (
    <>
      <div className="lx-toolbar">
        <div className="search-field" style={{ maxWidth: 300 }}><Search size={16} /><input aria-label="Find a person" placeholder="Find a person" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="seg2" role="group" aria-label="Testament">
          {([["all", "Everyone"], ["OT", "Old Testament"], ["NT", "New Testament"]] as const).map(([k, l]) => (
            <button key={k} aria-pressed={t === k} onClick={() => setT(k)}>{l} <span className="seg-n">{k === "all" ? CHARACTERS.length : CHARACTERS.filter((c) => c.testament === k).length}</span></button>
          ))}
        </div>
        <div className="seg2" role="group" aria-label="Arrange">
          <button aria-pressed={view === "era"} onClick={() => setView("era")}>By era</button>
          <button aria-pressed={view === "az"} onClick={() => setView("az")}>A–Z</button>
        </div>
        <Link className="btn sm" to="/library/family"><GitFork size={14} /> Family trees</Link>
      </div>
      {list.length === 0 ? <div className="empty"><h3>No one matches “{q}”</h3><p>Try a shorter name.</p></div> : view === "az" ? (
        <ul className="px-grid">{[...list].sort((a, b) => a.name.replace(/^King /, "").localeCompare(b.name.replace(/^King /, ""))).map(card)}</ul>
      ) : (
        <>
          <nav className="px-eras" aria-label="Eras">
            {eras.map(({ e, people }, i) => <a key={e.id} href={`#era-${e.id}`}><b>{String(i + 1).padStart(2, "0")}</b>{e.title}<span>{people.length}</span></a>)}
          </nav>
          {eras.map(({ e, people }, i) => (
            <section key={e.id} className="px-era" aria-labelledby={`era-${e.id}`}>
              <header className="px-era-head">
                <span className="lx-num">{String(i + 1).padStart(2, "0")}</span>
                <h2 id={`era-${e.id}`}>{e.title}</h2>
                <p className="serif">{e.blurb}</p>
                <span className="tiny">{people.length} {people.length > 1 ? "people" : "person"}</span>
              </header>
              <ul className="px-grid">{people.map(card)}</ul>
            </section>
          ))}
        </>
      )}
      <p className="tiny" style={{ marginTop: 14 }}>Portraits are illustrations made for this app. Each person’s “own words” are an imagined retelling based on the passages listed with it — not Scripture.</p>
    </>
  );
}

export function PersonPage() {
  const { id } = useParams();
  const c = getCharacter(id ?? "");
  if (!c) return <div className="page"><div className="empty" style={{ maxWidth: 560, margin: "40px auto" }}><h3>We don’t have a page for that person yet</h3><Link className="btn primary" to="/library?tab=people" style={{ marginTop: 12 }}>All people</Link></div></div>;
  const ordered = [...CHARACTERS].sort((a, b) => a.order - b.order);
  const i = ordered.findIndex((x) => x.id === c.id);
  const prev = ordered[i - 1], next = ordered[i + 1];
  const journey = c.journey ? getJourney(c.journey) : undefined;
  const plan = c.plan ? getPlan(c.plan) : undefined;
  const p = getProfile(c.id);
  const first = c.name.replace(/^King /, "").split(" ")[0].replace(/’s$/, "");
  const related = (p?.related ?? []).map((r) => getCharacter(r)).filter((x): x is NonNullable<typeof x> => !!x);
  const tree = treeOf(c.id);
  const scenes = scenesOfPerson(c.id);
  const rel = relativesOf(c.id);
  const relCount = new Set([...rel.parents, ...rel.spouses, ...rel.children, ...rel.siblings, ...rel.kin].map((x) => x.id)).size;
  const visions = scenes.length > 0 && scenes.every((x) => x.group === "prophets");
  return (
    <div className="page person-page">
      <section className="pp-hero" aria-labelledby="pp-name">
        <img className="pp-bg" src={portrait(c.id, "full")} alt={`Illustration of ${c.name}`} />
        <div className="pp-shade" aria-hidden />
        <div className="pp-topbar">
          <Link to="/library?tab=people" className="pp-glass"><ArrowLeft size={14} /> People of the Bible</Link>
          <div className="pp-nav">
            {prev && <Link className="pp-glass pp-np" to={`/library/people/${prev.id}`} aria-label={`Previous: ${prev.name}`}><ArrowLeft size={14} /><img src={portrait(prev.id)} alt="" /><span><small>Previous</small>{prev.name}</span></Link>}
            {next && <Link className="pp-glass pp-np" to={`/library/people/${next.id}`} aria-label={`Next: ${next.name}`}><img src={portrait(next.id)} alt="" /><span><small>Next</small>{next.name}</span><ArrowRight size={14} /></Link>}
          </div>
        </div>
        <div className="pp-body">
          <div className="pp-chips">
            <span className="pp-chip accent">{eraOf(c).title}</span>
            <span className="pp-chip">{c.testament === "OT" ? "Old Testament" : "New Testament"} · {getBook(c.book)?.name}</span>
            {c.heb11 && <span className="pp-chip">Hebrews 11</span>}
          </div>
          <h1 id="pp-name">{c.name}</h1>
          <p className="pp-title">{c.title}</p>
          {p?.meaning && <p className="pp-meaning"><Tag size={14} /> <b>Name</b> {p.meaning}</p>}
          <div className="pp-actions">
            <Link className="btn primary" to={refToPath(c.keyRefs[0].ref)}><BookOpen size={16} /> Start reading</Link>
            {tree && <Link className="btn pp-ghost" to={`/library/family?t=${tree.id}&p=${c.id}`}><GitFork size={16} /> Family tree</Link>}
            <NarrateButton variant="hero" id={`person-${c.id}`} role={`person:${c.id}`} persona={`${c.name}, ${c.title}`} label={`Hear ${first} tell the story`} className="pp-voice" script={() => c.story.replace(/LORD/g, "Lord")} />
          </div>
        </div>
        <aside className="pp-quote" aria-label={c.speaks.length ? `${first} in the Bible` : "What we can learn"}>
          {c.speaks.length > 0 ? (
            <>
              <span className="pp-q-label"><Quote size={13} /> {first} says · <Link to={refToPath(c.speaks[0].ref)}>{formatRef(c.speaks[0].ref)}</Link></span>
              <div className="pp-q-text"><PassageText refValue={c.speaks[0].ref} max={2} /></div>
              <SaysButton c={c} speak={c.speaks[0]} variant="hero" />
            </>
          ) : (
            <>
              <span className="pp-q-label"><Sparkles size={13} /> What we can learn</span>
              <p className="pp-q-text serif">{p?.lessons[0] ?? c.keyRefs[0].why}</p>
            </>
          )}
        </aside>
        <dl className="pp-stats">
          <div><dt>Speaks in</dt><dd>{c.speaks.length}<small> passage{c.speaks.length === 1 ? "" : "s"}</small></dd></div>
          <div><dt>Life events</dt><dd>{p?.life.length ?? 0}</dd></div>
          <div><dt>Relatives</dt><dd>{relCount}</dd></div>
          <div><dt>Key passages</dt><dd>{c.keyRefs.length}</dd></div>
          {scenes.length > 0 && <div><dt>Scenes</dt><dd>{scenes.length}</dd></div>}
        </dl>
      </section>

      <nav className="pp-sections" aria-label="On this page">
        <a href="#about">About</a>
        <a href="#story-h">Story</a>
        {c.speaks.length > 0 && <a href="#speaks-h">Their words</a>}
        {scenes.length > 0 && <a href="#scenes-h">Scenes</a>}
        {hasFamily(c.id) && <a href="#fam-h">Family</a>}
        {p && <a href="#life-h">Life</a>}
        <a href="#keys-h">Passages</a>
      </nav>

      {p && (
        <section className="card person-facts" aria-label={`Facts about ${c.name}`}>
          <div><Tag size={16} /><span><small>Name</small><strong>{p.meaning ?? "Not given in Scripture"}</strong>{p.also && <em>{p.also}</em>}</span></div>
          <div><Users size={16} /><span><small>Family</small><strong>{p.family}</strong></span></div>
          <div><Calendar size={16} /><span><small>When</small><strong>{p.era}</strong></span></div>
          <div><MapPin size={16} /><span><small>Where</small><strong>{p.places}</strong></span></div>
        </section>
      )}

      {(() => {
        const about = (
          <section key="about" className="card pad">
            <h2 id="about" className="card-h-sm">Who {first} is</h2>
            <p className="person-bio">{c.bio}</p>
            {p && p.lessons.length > 0 && (
              <div className="lessons">
                <h3><Sparkles size={14} /> What we can learn</h3>
                <ul>{p.lessons.map((l) => <li key={l}>{l}</li>)}</ul>
              </div>
            )}
          </section>
        );
        const story = (
          <section key="story" className="card pad story-card" aria-labelledby="story-h">
            <h2 id="story-h" className="card-h-sm" style={{ marginBottom: 14 }}><Quote size={16} /> In {first}’s own words</h2>
            <p className="story-label">Imagined first-person retelling · not Scripture</p>
            <blockquote className="story">{c.story}</blockquote>
            <p className="tiny">Based on {c.storyFrom.map((r, k) => <span key={k}>{k ? ", " : ""}<Link to={refToPath(r)}>{formatRef(r)}</Link></span>)}. Read the passages for the words themselves.</p>
            <NarrateButton variant="strip" id={`person-${c.id}`} role={`person:${c.id}`} persona={`${c.name}, ${c.title}`} label={`Hear ${first} tell it`} sub="In their own voice" className="story-voice dark" script={() => c.story.replace(/LORD/g, "Lord")} />
          </section>
        );
        const speaks = c.speaks.length > 0 && (
          <section key="speaks" className="card pad" aria-labelledby="speaks-h">
            <h2 id="speaks-h" className="card-h-sm">Where {first} speaks</h2>
            <div className="speaks">
              {c.speaks.map((s) => (
                <figure key={formatRef(s.ref)} className="speak">
                  <figcaption><Link to={refToPath(s.ref)}>{formatRef(s.ref)}</Link> · World English Bible</figcaption>
                  <div className="scripture"><PassageText refValue={s.ref} max={6} /></div>
                  <SaysButton c={c} speak={s} variant="strip" />
                </figure>
              ))}
            </div>
          </section>
        );
        const keys = (
          <section key="keys" className="card pad pp-side">
            <h2 id="keys-h" className="card-h-sm">Key passages <span className="pp-count">{c.keyRefs.length}</span></h2>
            <ScrollArea className="pp-side-scroll" label="key passages">
              <ul className="key-list">{c.keyRefs.map((k) => <li key={formatRef(k.ref)}><Link to={refToPath(k.ref)}><BookOpen size={14} /> <strong>{formatRef(k.ref)}</strong><span>{k.why}</span></Link></li>)}</ul>
            </ScrollArea>
          </section>
        );
        const people = related.length > 0 && (
          <section key="related" className="card pad pp-side">
            <h2 className="card-h-sm">Connected people <span className="pp-count">{related.length}</span></h2>
            <ScrollArea className="pp-side-scroll" label="connected people">
              <div className="related">
                {related.map((r) => (
                  <Link key={r.id} to={`/library/people/${r.id}`} className="side-person"><img src={portrait(r.id)} alt="" /><span><strong>{r.name}</strong><small>{r.title}</small></span></Link>
                ))}
              </div>
            </ScrollArea>
          </section>
        );
        const deeper = (wide: boolean) => (
          <section key="deeper" className={`card pad person-links${wide ? " wide" : " pp-side"}`}>
            <h2 className="card-h-sm">Go deeper</h2>
            <div className="pl-grid">
              <Link to={refToPath(c.keyRefs[0].ref)}><BookOpen size={16} /> <span><strong>Start reading</strong><small>{formatRef(c.keyRefs[0].ref)} · {c.keyRefs[0].why}</small></span></Link>
              {tree && <Link to={`/library/family?t=${tree.id}&p=${c.id}`}><GitFork size={16} /> <span><strong>Family tree</strong><small>{tree.title}</small></span></Link>}
              {journey && <Link to={`/atlas?j=${journey.id}`}><MapIcon size={16} /> <span><strong>Trace the journey</strong><small>{journey.title}</small></span></Link>}
              {plan && <Link to={`/plans/${plan.id}`}><ListChecks size={16} /> <span><strong>Study plan</strong><small>{plan.title}</small></span></Link>}
              {c.heb11 && <Link to="/atlas?tab=timeline&t=heb11"><Quote size={16} /> <span><strong>In Hebrews 11</strong><small>The roll call of faith</small></span></Link>}
              <Link to={`/library/tools/compare?a=${c.id}${related[0] ? `&b=${related[0].id}` : ""}`}><Users size={16} /> <span><strong>Compare</strong><small>Side by side with {related[0]?.name ?? "someone else"}</small></span></Link>
              <button onClick={() => { const s = ensureActiveStudy(); addPersonCard(s.id, c.id); toast(`Added ${c.name} to “${s.name}”`); }}><Layers size={16} /> <span><strong>Add to Study Studio</strong><small>A person card for your current study</small></span></button>
            </div>
          </section>
        );
        const lefts = [about, story, speaks].filter(Boolean) as ReactElement[];
        const rights = [keys, people].filter(Boolean) as ReactElement[];
        const pairDeeper = lefts.length > rights.length;
        if (pairDeeper) rights.push(deeper(false));
        return (
          <div className="pp-rows">
            {lefts.map((l, i) => <div key={i} className={`pp-row${rights[i] ? "" : " solo"}`}>{l}{rights[i]}</div>)}
            {!pairDeeper && deeper(true)}
          </div>
        );
      })()}

      {scenes.length > 0 && (
        <section className="card pad pp-full" aria-labelledby="scenes-h">
          <h2 id="scenes-h" className="card-h-sm">{visions ? `Scenes from ${first}’s visions` : `Scenes with ${first}`}</h2>
          <ul className="scene-strip compact">
            {scenes.map((x) => <li key={x.id}><Link to={`/library/scenes/${x.id}`}><img src={sceneImg(x.id, "thumb")} alt="" loading="lazy" /><span>{x.title}</span></Link></li>)}
          </ul>
        </section>
      )}

      {hasFamily(c.id) && <FamilyCard id={c.id} first={first} />}

      {p && (
        <section className="card pp-life" aria-labelledby="life-h">
          <div className="pp-life-head">
            <div><span className="pp-kicker">Timeline</span><h2 id="life-h">{first}’s life at a glance</h2></div>
            <span className="pp-life-meta">{p.life.length} moments · {p.era}</span>
          </div>
          <ol className="pp-track">
            {p.life.map((e, k) => (
              <li key={k} className={k === 0 ? "first" : k === p.life.length - 1 ? "last" : ""}>
                <span className="pt-num">{String(k + 1).padStart(2, "0")}</span>
                <span className="pt-dot" aria-hidden />
                <div className="pt-card">
                  {(k === 0 || k === p.life.length - 1) && <small className="pt-tag">{k === 0 ? "Beginning" : "Last recorded"}</small>}
                  <strong>{e.what}</strong>
                  <Link to={refToPath(e.ref)}>{formatRef(e.ref)} <ArrowRight size={12} /></Link>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="card pad pp-full pp-more" aria-labelledby="more-h">
        <div className="row-between">
          <h2 id="more-h" className="card-h-sm">More from {eraOf(c).title.toLowerCase()}</h2>
          <Link className="btn sm" to="/library?tab=people">All people <ArrowRight size={14} /></Link>
        </div>
        <ul className="pp-more-strip">
          {[...ordered.filter((x) => x.id !== c.id && eraOf(x) === eraOf(c)), ...ordered.filter((x) => eraOf(x) !== eraOf(c))].slice(0, 14).map((x) => (
            <li key={x.id}><Link to={`/library/people/${x.id}`} className="px-card"><img src={portrait(x.id)} alt="" loading="lazy" /><span className="px-tx"><strong>{x.name}</strong><em className="serif">{x.title}</em></span></Link></li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** The words a person says in a passage: only what is inside the quotation marks (the lines with the evidence phrase
 *  first), not the narration around them. Falls back to the verses themselves. */
export function speechOf(verses: { text: string }[], evidence: string): string {
  const all = verses.map((v) => v.text).join(" ");
  const quotes = [...all.matchAll(/“([^”]+)”/g)].map((m) => m[1].replace(/[‘’]/g, "’").trim()).filter(Boolean);
  if (!quotes.length) return all;
  const ev = evidence.toLowerCase().replace(/[’']/g, "");
  const hit = quotes.filter((q) => q.toLowerCase().replace(/[’']/g, "").includes(ev.slice(0, 24)));
  return (hit.length ? hit : quotes).join(" … ");
}

/** A person saying their own words, as if we were there: performed in their voice, directed from the scene. */
function SaysButton({ c, speak, variant }: { c: Character; speak: Character["speaks"][number]; variant: "hero" | "strip" }) {
  const { verses } = usePassage(speak.ref);
  const first = c.name.replace(/^King /, "").split(" ")[0];
  if (!verses?.length) return null;
  const words = speechOf(verses, speak.evidence).replace(/LORD/g, "Lord");
  const scene = verses.map((v) => v.text).join(" ");
  return (
    <NarrateButton variant={variant} id={`says-${c.id}-${formatRef(speak.ref)}`} role={`person:${c.id}`} persona={`${c.name}, ${c.title}`} mode="says" context={`${formatRef(speak.ref)}: ${scene}`}
      label={variant === "hero" ? `Hear ${first} say it` : `${first} says it`} sub={formatRef(speak.ref)} className={variant === "strip" ? "says-voice" : "pp-says"} script={() => words} />
  );
}
