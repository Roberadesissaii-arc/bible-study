import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, GitFork, Maximize2, Minus, Plus, Users } from "lucide-react";
import { ScrollArea } from "@/components/ScrollArea";
import { Select } from "@/components/Select";
import { portrait } from "@/content/characters";
import { FAMILY_TREES, buildForest, continuesFrom, familyName, familyNote, getOther, getTree, isPerson, pictureOf, relativesOf, treeMembers, treeOf, type Relatives } from "@/content/family";
import { CARD_H, CARD_W, layoutForest } from "@/lib/familyLayout";
import { formatRef, refToPath, type Ref } from "@/lib/refs";

const PAD = 40;
const initials = (name: string) => name.replace(/’s.*/, "").split(/[\s,]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("");

/** Round avatar: the portrait for people with a page, initials for everyone else. */
export function FamAvatar({ id, size = 44 }: { id: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  const src = pictureOf(id);
  return src && !failed
    ? <img className="fam-av" src={src} alt="" style={{ width: size, height: size }} onError={() => setFailed(true)} />
    : <span className="fam-av ghost" style={{ width: size, height: size, fontSize: size * 0.34 }} aria-hidden>{initials(familyName(id))}</span>;
}

export function FamilyPage() {
  const [params, setParams] = useSearchParams();
  const pick = params.get("p") ?? "";
  const tree = getTree(params.get("t") ?? "") ?? (pick ? treeOf(pick) : undefined) ?? FAMILY_TREES[0];
  const forest = useMemo(() => buildForest(tree), [tree]);
  const L = useMemo(() => layoutForest(forest), [forest]);
  const members = useMemo(() => treeMembers(tree), [tree]);
  const sel = members.includes(pick) ? pick : "";
  const view = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);
  const centre = useRef<{ x: number; y: number } | null>(null);

  const fitAll = () => { const el = view.current; if (!el) return 1; return Math.max(0.3, Math.min(1, (el.clientWidth - PAD * 2) / L.width, (el.clientHeight - PAD * 2 - 50) / L.height)); };
  /** Readable default: fit the width, but never smaller than 60%. */
  const fitK = () => { const el = view.current; if (!el) return 1; return Math.max(0.6, Math.min(1, (el.clientWidth - PAD * 2) / L.width)); };
  const scrollToCard = (id: string, kk: number) => {
    const el = view.current, c = L.cards.find((x) => x.id === id);
    if (!el || !c) return;
    el.scrollTo({ left: PAD + (c.x + CARD_W / 2) * kk - el.clientWidth / 2, top: PAD + (c.y + CARD_H / 2) * kk - el.clientHeight / 2, behavior: "smooth" });
  };
  // fit on tree change, then bring the picked person into view
  useLayoutEffect(() => {
    const kk = sel ? Math.max(fitK(), 0.8) : fitK();
    setK(kk);
    requestAnimationFrame(() => { const el = view.current; if (sel) scrollToCard(sel, kk); else if (el) el.scrollTo({ left: tree.roots.length > 1 ? 0 : Math.max(0, (L.width * kk + PAD * 2 - el.clientWidth) / 2), top: 0 }); });
  }, [tree.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // keep the centre steady while zooming
  useLayoutEffect(() => {
    const el = view.current, c = centre.current;
    if (!el || !c) return;
    el.scrollLeft = c.x * k - el.clientWidth / 2; el.scrollTop = c.y * k - el.clientHeight / 2;
    centre.current = null;
  }, [k]);
  const zoom = (nk: number) => {
    const el = view.current!;
    centre.current = { x: (el.scrollLeft + el.clientWidth / 2) / k, y: (el.scrollTop + el.clientHeight / 2) / k };
    setK(Math.max(0.35, Math.min(1.6, nk)));
  };
  // drag to pan
  const drag = useRef<{ x: number; y: number; l: number; t: number } | null>(null);
  useEffect(() => {
    const el = view.current!;
    const move = (e: PointerEvent) => { const d = drag.current; if (!d) return; el.scrollLeft = d.l - (e.clientX - d.x); el.scrollTop = d.t - (e.clientY - d.y); };
    const up = () => { drag.current = null; el.classList.remove("dragging"); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
  }, []);

  const choose = (id: string) => setParams({ t: tree.id, p: id }, { replace: true });
  const findOpts = FAMILY_TREES.flatMap((t) => treeMembers(t).filter((id, i, a) => a.indexOf(id) === i && !getOther(id)?.label).map((id) => ({ value: `${t.id}|${id}`, label: familyName(id), group: t.title, hint: familyNote(id) })));

  return (
    <div className="page fam-page">
      <div className="page-title">
        <div>
          <Link to="/library" className="tiny-link"><ArrowLeft size={13} /> Bible Library</Link>
          <h1 style={{ marginTop: 6 }}>Family trees <span className="serif">who belongs to whom</span></h1>
          <p className="muted">{FAMILY_TREES.length} families · every link cites the passage that states it · tap anyone to see their relatives</p>
        </div>
        <Select label="Find a person" placeholder="Find a person…" minWidth={260} value="" options={findOpts}
          onChange={(v) => { const [t, p] = v.split("|"); setParams({ t, p }); }} />
      </div>

      <ul className="fam-trees" aria-label="Choose a family">
        {FAMILY_TREES.map((t) => {
          const faces = treeMembers(t).filter(isPerson).slice(0, 4);
          return (
            <li key={t.id}>
              <button aria-pressed={t.id === tree.id} onClick={() => setParams({ t: t.id })}>
                <span className="ft-faces">{faces.map((f) => <img key={f} src={portrait(f)} alt="" />)}</span>
                <span className="ft-tx"><strong>{t.title}</strong><small>{treeMembers(t).filter((x) => !getOther(x)?.label).length} people</small></span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="fam-layout">
        <section className="fam-stage" aria-label={`${tree.title} family tree`}>
          <div className="fam-bar">
            <div className="fam-legend" aria-hidden>
              <span><i className="lg-line" /> Parent → child</span>
              <span><i className="lg-gap" /> Generations later</span>
              <span><i className="lg-ring" /> Married</span>
            </div>
            <div className="zoom-box static" role="group" aria-label="Tree zoom">
              <button className="icon-btn sm" aria-label="Zoom out" onClick={() => zoom(k / 1.25)}><Minus size={15} /></button>
              <span className="zoom-pct" aria-live="polite">{Math.round(k * 100)}%</span>
              <button className="icon-btn sm" aria-label="Zoom in" onClick={() => zoom(k * 1.25)}><Plus size={15} /></button>
              <button className="icon-btn sm" aria-label="Fit the whole tree" onClick={() => { setK(fitAll()); view.current?.scrollTo({ left: 0, top: 0 }); }}><Maximize2 size={14} /></button>
            </div>
          </div>
          <div ref={view} className="fam-view" data-testid="fam-view"
            onPointerDown={(e) => { if ((e.target as HTMLElement).closest("button,a")) return; drag.current = { x: e.clientX, y: e.clientY, l: view.current!.scrollLeft, t: view.current!.scrollTop }; view.current!.classList.add("dragging"); }}>
            <div className="fam-sizer" style={{ width: Math.max(L.width * k + PAD * 2, 0), height: L.height * k + PAD * 2 }}>
              <div className="fam-canvas" style={{ width: L.width, height: L.height, transform: `scale(${k})`, left: PAD, top: PAD }}>
                <svg className="fam-lines" width={L.width} height={L.height} aria-hidden>
                  {L.lines.map((l, i) => <path key={i} d={l.d} className={l.kind} />)}
                </svg>
                {L.cards.map((c) => {
                  const lab = getOther(c.id)?.label;
                  const chips = continuesFrom(c.id, tree.id);
                  return (
                    <div key={c.id} className={`fam-card ${c.role}${lab ? " label" : ""}${sel === c.id ? " on" : ""}${isPerson(c.id) ? "" : " other"}`} style={{ left: c.x, top: c.y, width: CARD_W, height: CARD_H }}>
                      {lab ? <span className="fam-label"><Users size={14} /> {familyName(c.id)}<small>{familyNote(c.id)}</small></span> : (
                        <button onClick={() => choose(c.id)} aria-pressed={sel === c.id}>
                          <FamAvatar id={c.id} size={74} />
                          <strong>{familyName(c.id)}</strong>
                          <small>{familyNote(c.id)}</small>
                        </button>
                      )}
                      {chips.map((ch) => <Link key={ch.tree} className="fam-chip" to={`/library/family?t=${ch.tree}${ch.person ? `&p=${ch.person}` : ""}`}>{ch.label} <ArrowRight size={11} /></Link>)}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <aside className="card fam-side" aria-label="Details">
          {sel ? <PersonDetail id={sel} tree={tree.id} onPick={(id) => { choose(id); scrollToCard(id, k); }} /> : (
            <>
              <div className="fs-head"><span className="fs-icon"><GitFork size={20} /></span><div><h2>{tree.title}</h2><p className="muted">{tree.blurb}</p></div></div>
              <h3 className="eyebrow">In this tree</h3>
              <ScrollArea className="fs-scroll" label="people in this tree">
                <ul className="fs-list">
                  {members.filter((m, i, a) => a.indexOf(m) === i && !getOther(m)?.label).map((m) => (
                    <li key={m}><button onClick={() => { choose(m); scrollToCard(m, k); }}><FamAvatar id={m} size={36} /><span><strong>{familyName(m)}</strong><small>{familyNote(m)}</small></span></button></li>
                  ))}
                </ul>
              </ScrollArea>
            </>
          )}
        </aside>
      </div>
      <p className="tiny" style={{ marginTop: 12 }}>Only relationships the text states are drawn. Dashed lines skip generations the passage lists in between. Names without a portrait are people mentioned in the passage who don’t have a page yet.</p>
    </div>
  );
}

function RelGroup({ title, list, onPick }: { title: string; list: { id: string; ref: Ref; note?: string; label?: string; gap?: boolean }[]; onPick?: (id: string) => void }) {
  if (!list.length) return null;
  return (
    <div className="rel-group">
      <h3 className="eyebrow">{title}</h3>
      <ul>
        {list.map((r) => {
          const inner = <><FamAvatar id={r.id} size={38} /><span><strong>{familyName(r.id)}</strong><small>{r.label ? `${r.label} · ` : ""}{r.gap ? "generations apart · " : ""}{r.note ?? familyNote(r.id)}</small></span></>;
          return (
            <li key={r.id + title}>
              {onPick ? <button className="rel-who" onClick={() => onPick(r.id)}>{inner}</button>
                : isPerson(r.id) ? <Link className="rel-who" to={`/library/people/${r.id}`}>{inner}</Link> : <span className="rel-who">{inner}</span>}
              <Link className="rel-ref" to={refToPath(r.ref)}>{formatRef(r.ref, { abbr: true })}</Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function RelativeGroups({ r, onPick }: { r: Relatives; onPick?: (id: string) => void }) {
  return (
    <>
      <RelGroup title="Parents" list={r.parents} onPick={onPick} />
      <RelGroup title="Married to" list={r.spouses} onPick={onPick} />
      <RelGroup title="Children" list={r.children} onPick={onPick} />
      <RelGroup title="Brothers & sisters" list={r.siblings} onPick={onPick} />
      <RelGroup title="Other relatives" list={r.kin} onPick={onPick} />
    </>
  );
}

function PersonDetail({ id, tree, onPick }: { id: string; tree: string; onPick: (id: string) => void }) {
  const r = relativesOf(id);
  const nav = useNavigate();
  const chips = continuesFrom(id, tree);
  return (
    <>
      <div className="fs-person">
        <FamAvatar id={id} size={84} />
        <div><h2>{familyName(id)}</h2><p className="muted">{familyNote(id)}</p></div>
      </div>
      {isPerson(id) && <Link className="btn dark sm fs-open" to={`/library/people/${id}`}>Open {familyName(id)}’s page <ArrowRight size={14} /></Link>}
      <ScrollArea className="fs-scroll" label="relatives">
        <RelativeGroups r={r} onPick={(x) => { if (treeMembers(getTree(tree)!).includes(x)) onPick(x); else { const t = treeOf(x); if (t) nav(`/library/family?t=${t.id}&p=${x}`); } }} />
        {chips.map((c) => <Link key={c.tree} className="fam-chip big" to={`/library/family?t=${c.tree}${c.person ? `&p=${c.person}` : ""}`}>{c.label} · {formatRef(c.ref, { abbr: true })} <ArrowRight size={12} /></Link>)}
      </ScrollArea>
    </>
  );
}

/** “Family” card on a person page. */
function FamTile({ id, cite, label, self }: { id: string; cite?: Ref; label?: string; self?: boolean }) {
  const inner = (
    <>
      <FamAvatar id={id} size={self ? 96 : 60} />
      <strong>{familyName(id)}</strong>
      {label ? <small>{label}</small> : !self && <small>{familyNote(id)}</small>}
    </>
  );
  return (
    <li className={`ft2${self ? " self" : ""}${isPerson(id) ? "" : " ghost"}`}>
      {isPerson(id) && !self ? <Link to={`/library/people/${id}`} className="ft2-in">{inner}</Link> : <span className="ft2-in">{inner}</span>}
      {cite && <Link className="ft2-ref" to={refToPath(cite)}>{formatRef(cite, { abbr: true })}</Link>}
    </li>
  );
}

/** “Family” section on a person page: parents above, spouses and siblings beside, children below. */
export function FamilyCard({ id, first }: { id: string; first: string }) {
  const r = relativesOf(id);
  const t = treeOf(id);
  const SIB = 8;
  const sibs = r.siblings.slice(0, SIB);
  return (
    <section className="card fam2" aria-labelledby="fam-h">
      <div className="fam2-head">
        <div><span className="pp-kicker">Family</span><h2 id="fam-h">{first}’s family</h2></div>
        {t && <Link className="btn primary" to={`/library/family?t=${t.id}&p=${id}`}><GitFork size={16} /> Open the family tree</Link>}
      </div>
      <div className="fam2-body">
        {r.parents.length > 0 && (
          <div className="fam2-tier up">
            <span className="fam2-label">{r.parents.some((x) => x.gap) ? "Descended from" : "Parents"}</span>
            <ul>{r.parents.map((x) => <FamTile key={x.id} id={x.id} cite={x.ref} />)}</ul>
          </div>
        )}
        <div className="fam2-mid">
          {sibs.length > 0 && (
            <div className="fam2-side sib">
              <span className="fam2-label">Brothers &amp; sisters{r.siblings.length > SIB ? ` · ${r.siblings.length}` : ""}</span>
              <ul>{sibs.map((x) => <FamTile key={x.id} id={x.id} />)}{r.siblings.length > SIB && t && <li className="ft2 more"><Link className="ft2-in" to={`/library/family?t=${t.id}&p=${id}`}><span className="fam-av ghost" style={{ width: 60, height: 60 }}>+{r.siblings.length - SIB}</span><strong>more</strong></Link></li>}</ul>
            </div>
          )}
          <ul className="fam2-selfwrap"><FamTile id={id} self /></ul>
          {r.spouses.length > 0 && (
            <div className="fam2-side sp">
              <span className="fam2-label">Married to</span>
              <ul>{r.spouses.map((x) => <FamTile key={x.id} id={x.id} cite={x.ref} label={x.note} />)}</ul>
            </div>
          )}
        </div>
        {r.children.length > 0 && (
          <div className="fam2-tier down">
            <span className="fam2-label">Children</span>
            <ul>{r.children.map((x) => <FamTile key={x.id} id={x.id} cite={x.ref} />)}</ul>
          </div>
        )}
        {r.kin.length > 0 && (
          <div className="fam2-kin">
            {r.kin.map((k) => <Link key={k.id} to={isPerson(k.id) ? `/library/people/${k.id}` : refToPath(k.ref)} className="fam2-chip"><FamAvatar id={k.id} size={26} /> {familyName(k.id)} <small>{k.label}</small></Link>)}
          </div>
        )}
      </div>
    </section>
  );
}
