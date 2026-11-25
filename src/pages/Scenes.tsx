import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, BookOpen, Images } from "lucide-react";
import { ListenButton } from "@/components/ListenButton";
import { PassageText } from "@/components/PassageText";
import { ScrollArea } from "@/components/ScrollArea";
import { getCharacter, portrait } from "@/content/characters";
import { SCENES, SCENE_GROUPS, getScene, sceneImg, type SceneGroup } from "@/content/scenes";
import { getPassage, joinVerses } from "@/lib/corpus";
import { formatRef, refToPath } from "@/lib/refs";

/** Library → Scenes: every illustrated scene, grouped. */
export function ScenesGallery() {
  const [g, setG] = useState<"all" | SceneGroup>("all");
  const groups = SCENE_GROUPS.filter((x) => g === "all" || x.id === g);
  return (
    <>
      <div className="people-filter" role="tablist" aria-label="Filter scenes">
        <button role="tab" aria-selected={g === "all"} onClick={() => setG("all")}>All scenes <span>{SCENES.length}</span></button>
        {SCENE_GROUPS.map((x) => <button key={x.id} role="tab" aria-selected={g === x.id} onClick={() => setG(x.id)}>{x.title} <span>{SCENES.filter((s) => s.group === x.id).length}</span></button>)}
      </div>
      {groups.map((grp) => (
        <section key={grp.id} className="scene-group" aria-labelledby={`sg-${grp.id}`}>
          <div className="trail-head"><h2 id={`sg-${grp.id}`}>{grp.title}</h2><span className="tiny">{grp.blurb}</span></div>
          <ul className="scene-grid">
            {SCENES.filter((s) => s.group === grp.id).map((s) => (
              <li key={s.id}>
                <Link to={`/library/scenes/${s.id}`} className="scene-card">
                  <span className="sc-img"><img src={sceneImg(s.id, "thumb")} alt="" loading="lazy" />{s.views > 1 && <i className="sc-views"><Images size={12} /> {s.views}</i>}</span>
                  <span className="sc-tx"><strong>{s.title}</strong><small>{formatRef(s.ref)}</small></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="tiny" style={{ marginTop: 14 }}>Scenes are illustrations made for this app — an artist’s impression of each passage, not a literal picture. Symbolic visions are drawn as the text describes them; read the passage for the words themselves.</p>
    </>
  );
}

export function ScenePage() {
  const { id } = useParams();
  const s = getScene(id ?? "");
  const [view, setView] = useState(1);
  const [text, setText] = useState("");
  useEffect(() => { setView(1); setText(""); if (s) getPassage(s.ref).then((v) => setText(joinVerses(v))); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!s) return <div className="page"><div className="empty" style={{ maxWidth: 560, margin: "40px auto" }}><h3>We don’t have that scene</h3><Link className="btn primary" to="/library?tab=scenes" style={{ marginTop: 12 }}>All scenes</Link></div></div>;
  const list = SCENES.filter((x) => x.group === s.group);
  const i = list.findIndex((x) => x.id === s.id);
  const prev = list[i - 1], next = list[i + 1];
  const grp = SCENE_GROUPS.find((x) => x.id === s.group)!;
  const people = (s.people ?? []).map((p) => getCharacter(p)).filter((x): x is NonNullable<typeof x> => !!x);
  return (
    <div className="page scene-page">
      <div className="person-top">
        <Link to="/library?tab=scenes" className="tiny-link"><ArrowLeft size={13} /> Scenes · {grp.title}</Link>
        <div className="person-nav">
          {prev && <Link className="btn sm" to={`/library/scenes/${prev.id}`}><ArrowLeft size={14} /> {prev.title}</Link>}
          {next && <Link className="btn sm" to={`/library/scenes/${next.id}`}>{next.title} <ArrowRight size={14} /></Link>}
        </div>
      </div>

      <div className="scene-layout">
        <section className="scene-main">
          <figure className="scene-hero">
            <img src={sceneImg(s.id, "full", view)} alt={`Illustration: ${s.title} (${formatRef(s.ref)})`} />
            <figcaption><span className="chip dark">{grp.title} · {i + 1} of {list.length}</span><h1>{s.title}</h1><p className="serif">{s.caption}</p></figcaption>
          </figure>
          {s.views > 1 && (
            <div className="scene-views" role="group" aria-label="Other views of this scene">
              {Array.from({ length: s.views }, (_, k) => k + 1).map((k) => (
                <button key={k} aria-pressed={view === k} aria-label={`View ${k}`} onClick={() => setView(k)}><img src={sceneImg(s.id, "thumb", k)} alt="" /></button>
              ))}
            </div>
          )}
        </section>

        <aside className="card scene-side" aria-labelledby="sc-ref">
          <div className="pc2-head">
            <span id="sc-ref" className="pc2-step">{formatRef(s.ref)} · World English Bible</span>
            <ListenButton id={`scene-${s.id}`} label="Listen" className="btn sm" parts={() => [{ key: "p", text }]} />
          </div>
          <ScrollArea className="pc2-text" label="passage">
            <div className="scripture"><PassageText refValue={s.ref} /></div>
          </ScrollArea>
          <div className="pc2-actions">
            <Link className="btn dark sm" to={refToPath(s.ref)}><BookOpen size={14} /> Open in the Reader</Link>
            {people.map((p) => <Link key={p.id} className="pc2-who" to={`/library/people/${p.id}`}><img src={portrait(p.id)} alt="" /><span>Meet {p.name}</span></Link>)}
          </div>
        </aside>
      </div>

      <section className="stops-trail" aria-labelledby="more-sc">
        <div className="trail-head"><h2 id="more-sc">More from {grp.title}</h2><span className="tiny">{list.length} scenes</span></div>
        <ul className="scene-strip">
          {list.map((x) => (
            <li key={x.id} className={x.id === s.id ? "on" : ""}>
              <Link to={`/library/scenes/${x.id}`} aria-current={x.id === s.id ? "page" : undefined}><img src={sceneImg(x.id, "thumb")} alt="" loading="lazy" /><span>{x.title}</span></Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
