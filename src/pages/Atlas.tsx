import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Check, ChevronLeft, ChevronRight, MapPin, Minus, Pause, Play, Plus, RotateCcw } from "lucide-react";
import { PassageText } from "@/components/PassageText";
import { ScrollArea } from "@/components/ScrollArea";
import { ListenButton } from "@/components/ListenButton";
import { TIMELINES, eventPicture, getTimeline } from "@/content/timelines";
import { getCharacter, portrait } from "@/content/characters";
import { JOURNEYS, MAP_CREDIT, getJourney, type Certainty, type Journey } from "@/content/journeys";
import { formatRef, refToPath } from "@/lib/refs";

const CERT: Record<Certainty, string> = { identified: "Identified site", approximate: "Approximate location", region: "Region (centre of an area)" };
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

/* ───────── the illustrated map with a traced route ───────── */
function JourneyMap({ j, sel, onSelect }: { j: Journey; sel: string; onSelect: (id: string) => void }) {
  const [z, setZ] = useState({ k: 1, x: 0, y: 0 });
  const frame = useRef<HTMLDivElement>(null);
  const drag = useRef<{ sx: number; sy: number; x: number; y: number } | null>(null);
  const AR = j.map.height / j.map.width;
  const limit = (k: number, x: number, y: number) => ({ k, x: clamp(x, -(k - 1) * 100, 0), y: clamp(y, -(k - 1) * 100, 0) });
  const zoomTo = (k: number, cx = 50, cy = 50) => setZ((s) => { const nk = clamp(k, 1, 4); const wx = (cx - s.x) / s.k, wy = (cy - s.y) / s.k; return limit(nk, cx - wx * nk, cy - wy * nk); });
  const home = () => (j.view ? limit(j.view.k, 50 - j.view.x * j.view.k, 50 - j.view.y * j.view.k) : { k: 1, x: 0, y: 0 });
  useEffect(() => { setZ(home()); }, [j.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // follow the selected stop when zoomed in
  useEffect(() => {
    const p = j.stops.find((s) => s.id === sel);
    const inView = (s: { k: number; x: number; y: number }, v: number, o: number) => { const q = v * s.k + o; return q > 10 && q < 90; };
    if (p) setZ((s) => (s.k === 1 || (inView(s, p.x, s.x) && inView(s, p.y, s.y)) ? s : limit(s.k, 50 - p.x * s.k, 50 - p.y * s.k)));
  }, [sel, j]);
  useEffect(() => {
    const el = frame.current!;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomTo(z.k * Math.exp(-e.deltaY * 0.003), ((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  });
  const points = j.stops.map((p) => `${p.x},${(p.y / 100) * AR * 100}`).join(" ");
  return (
    <div className="map-wrap">
      <div ref={frame} className={`imap${z.k > 1 ? " zoomed" : ""}`} style={{ aspectRatio: `${j.map.width} / ${j.map.height}`, width: `min(100%, calc(72vh * ${j.map.width} / ${j.map.height}))` }}
        role="img" aria-label={`Illustrated map: ${j.title}. Stops: ${j.stops.map((p) => p.name).join(", ")}. A text list of the stops follows.`}
        onPointerDown={(e) => { if ((e.target as HTMLElement).closest("button")) return; drag.current = { sx: e.clientX, sy: e.clientY, x: z.x, y: z.y }; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { const d = drag.current; if (!d || z.k === 1) return; const r = e.currentTarget.getBoundingClientRect(); setZ((s) => limit(s.k, d.x + ((e.clientX - d.sx) / r.width) * 100, d.y + ((e.clientY - d.sy) / r.height) * 100)); }}
        onPointerUp={() => { drag.current = null; }}
        onDoubleClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); zoomTo(z.k * 1.6, ((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100); }}>
        <div className="imap-stage" style={{ transform: `translate(${z.x}%, ${z.y}%) scale(${z.k})`, ["--k" as string]: z.k }}>
          <img src={j.map.src} alt="" draggable={false} />
          <svg className="imap-route" viewBox={`0 0 100 ${AR * 100}`} preserveAspectRatio="none" aria-hidden>
            <polyline points={points} fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            <polyline className="route-ink" points={points} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeDasharray="2 7" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {j.stops.map((p, i) => (
            <button key={p.id} className={`imap-pin ${p.certainty}${sel === p.id ? " on" : ""} lab-${p.label ?? "right"}`} style={{ left: `${p.x}%`, top: `${p.y}%`, ["--dy" as string]: p.dy ? `${p.dy}px` : undefined }}
              aria-pressed={sel === p.id} aria-label={`Stop ${i + 1}: ${p.name}. ${CERT[p.certainty]}. ${formatRef(p.ref)}`} onClick={() => onSelect(p.id)}>
              <span className="dotn" aria-hidden>{i + 1}</span>
              <span className="lab" aria-hidden>{p.name}</span>
            </button>
          ))}
        </div>
        {z.k === 1 && <div className="imap-sea" aria-hidden>{j.seas?.map((s) => <span key={s.label} style={{ left: `${s.x}%`, top: `${s.y}%` }}>{s.label}</span>)}</div>}
        <div className="zoom-box map-zoom" role="group" aria-label="Map zoom">
          <button className="icon-btn sm" aria-label="Zoom out" disabled={z.k <= 1} onClick={() => zoomTo(z.k / 1.4)}><Minus size={15} /></button>
          <span className="zoom-pct" aria-live="polite">{Math.round(z.k * 100)}%</span>
          <button className="icon-btn sm" aria-label="Zoom in" disabled={z.k >= 4} onClick={() => zoomTo(z.k * 1.4)}><Plus size={15} /></button>
          <button className="icon-btn sm" aria-label="Reset map" onClick={() => setZ(home())}><RotateCcw size={14} /></button>
        </div>
      </div>
      <div className="legend-row tiny">
        <span><i className="lg-pin" /> City or site</span>
        <span><i className="lg-pin region" /> Region / uncertain site</span>
        <span><i className="lg-route" /> Route in the order of the text</span>
      </div>
    </div>
  );
}

/* ───────── journeys view ───────── */
function Journeys() {
  const [params, setParams] = useSearchParams();
  const j = getJourney(params.get("j") ?? "") ?? JOURNEYS[0];
  const [sel, setSel] = useState(j.stops[0].id);
  useEffect(() => { setSel(j.stops[0].id); }, [j.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const idx = Math.max(0, j.stops.findIndex((s) => s.id === sel));
  const stop = j.stops[idx];
  const [playing, setPlaying] = useState(false);
  const per = usePerPage();
  const [start, setStart] = useState(0);
  const maxStart = Math.max(0, j.stops.length - per);
  useEffect(() => { setStart(0); }, [j.id]);
  // keep the chosen stop inside the visible window
  useEffect(() => { setStart((s0) => Math.min(maxStart, idx < s0 ? idx : idx >= s0 + per ? idx - per + 1 : s0)); }, [idx, per, maxStart]);
  useEffect(() => { setPlaying(false); }, [j.id]);
  useEffect(() => {
    if (!playing) return;
    if (idx >= j.stops.length - 1) { setPlaying(false); return; }
    const t = window.setTimeout(() => setSel(j.stops[idx + 1].id), 3200);
    return () => window.clearTimeout(t);
  }, [playing, idx, j.stops, setSel]);

  const who = getCharacter(j.person);
  return (
    <>
      <div className="journey-pick" role="tablist" aria-label="Choose a journey">
        {JOURNEYS.map((x) => {
          const p = getCharacter(x.person);
          return (
            <button key={x.id} role="tab" aria-selected={x.id === j.id} className="jp-card jp2" onClick={() => setParams({ j: x.id })}>
              <span className="jp2-art">{p && <img src={portrait(p.id)} alt="" />}</span>
              <span className="jp-tx">
                <strong>{x.title.split(":")[0]}</strong>
                <em>{x.title.split(":")[1]?.trim()}</em>
                <span className="jp2-dots" aria-hidden>{x.stops.map((st) => <i key={st.id} />)}</span>
                <small>{x.short} · {x.stops.length} stops</small>
              </span>
            </button>
          );
        })}
      </div>

      <div className="atlas-grid">
        <section className="card map-card" aria-labelledby="map-h">
          <div className="map-head">
            <div>
              <h2 id="map-h" className="card-h-sm">{j.title}</h2>
              <p className="tiny">{j.summary}</p>
            </div>
          </div>
          <JourneyMap j={j} sel={sel} onSelect={setSel} />
        </section>

        <aside className="card place-card2" aria-live="polite">
          <div className="pc2-head">
            <span className="pc2-step">Stop {idx + 1} of {j.stops.length}</span>
            <div style={{ display: "flex", gap: 6 }}>
              <button className="icon-btn sm" aria-label="Previous stop" disabled={idx === 0} onClick={() => setSel(j.stops[idx - 1].id)}><ChevronLeft size={15} /></button>
              <button className="icon-btn sm" aria-label="Next stop" disabled={idx === j.stops.length - 1} onClick={() => setSel(j.stops[idx + 1].id)}><ChevronRight size={15} /></button>
            </div>
          </div>
          <div className="pc2-progress" aria-hidden><i style={{ width: `${((idx + 1) / j.stops.length) * 100}%` }} /></div>
          <h2>{stop.name}</h2>
          <p className="tiny"><span className={`cert ${stop.certainty}`}>{CERT[stop.certainty]}</span>{stop.modern && <> · Today: {stop.modern}</>}</p>
          <p className="pc2-note">{stop.note}</p>
          <ScrollArea className="pc2-text" label="passage">
            <div className="scripture">
              <div className="eyebrow" style={{ fontFamily: "var(--font-ui)", marginBottom: 6 }}>{formatRef(stop.ref)} · World English Bible</div>
              <PassageText refValue={stop.ref} />
            </div>
          </ScrollArea>
          <div className="pc2-actions">
            <Link className="btn dark sm" to={refToPath(stop.ref)}>Open in the Reader <ArrowRight size={14} /></Link>
            {who && <Link className="pc2-who" to={`/library/people/${who.id}`}><img src={portrait(who.id)} alt="" /><span>Meet {who.name}</span></Link>}
          </div>
        </aside>
      </div>

      <section className="stops-trail route2" aria-labelledby="trail-h">
        <div className="route2-head">
          <div>
            <span className="route2-kicker">The route</span>
            <h2 id="trail-h">Stop by stop</h2>
            <p className="tiny">{j.stops.length} stops in the order of {j.short}{who ? ` · following ${who.name}` : ""}</p>
          </div>
          <dl className="route2-stats">
            <div><dt>Stops</dt><dd>{j.stops.length}</dd></div>
            <div><dt>Identified</dt><dd>{j.stops.filter((x) => x.certainty === "identified").length}</dd></div>
            <div><dt>Approximate</dt><dd>{j.stops.filter((x) => x.certainty !== "identified").length}</dd></div>
          </dl>
          <div className="route2-ctl">
            <button className="icon-btn" aria-label="Previous stop" disabled={idx === 0} onClick={() => setSel(j.stops[idx - 1].id)}><ChevronLeft size={16} /></button>
            <button className={`btn ${playing ? "dark" : "primary"}`} onClick={() => setPlaying(!playing)} aria-pressed={playing}>{playing ? <><Pause size={15} /> Pause</> : <><Play size={15} /> Play the route</>}</button>
            <button className="icon-btn" aria-label="Next stop" disabled={idx === j.stops.length - 1} onClick={() => setSel(j.stops[idx + 1].id)}><ChevronRight size={16} /></button>
          </div>
        </div>
        <div className="route2-bar" aria-hidden><i style={{ width: `${((idx + 1) / j.stops.length) * 100}%` }} /></div>
        <div className="route2-window">
          <button className="route2-arrow left" aria-label="Show earlier stops" disabled={start === 0} onClick={() => setStart((x) => Math.max(0, x - 1))}><ChevronLeft size={20} /></button>
        <ol className="route2-track" style={{ ["--per" as string]: per }} aria-label={`Stops ${start + 1} to ${Math.min(j.stops.length, start + per)} of ${j.stops.length}`}>
          {j.stops.map((p, i) => i < start || i >= start + per ? null : (
            <li key={p.id} data-i={i} className={sel === p.id ? "on" : i < idx ? "past" : ""}>
              <span className="r2-node" aria-hidden>{i < idx ? <Check size={13} /> : i + 1}</span>
              <button onClick={() => { setPlaying(false); setSel(p.id); }} aria-pressed={sel === p.id}>
                <span className="r2-top"><b>{String(i + 1).padStart(2, "0")}</b><span className={`cert ${p.certainty}`}>{p.certainty === "identified" ? "Identified" : p.certainty === "approximate" ? "Approximate" : "Region"}</span></span>
                <strong>{p.name}</strong>
                {p.modern && <span className="r2-modern"><MapPin size={11} /> {p.modern}</span>}
                <span className="r2-note">{p.note}</span>
                <span className="r2-ref">{formatRef(p.ref, { abbr: true })}</span>
              </button>
            </li>
          ))}
        </ol>
          <button className="route2-arrow right" aria-label="Show later stops" disabled={start >= maxStart} onClick={() => setStart((x) => Math.min(maxStart, x + 1))}><ChevronRight size={20} /></button>
        </div>
        {j.stops.length > per && (
          <div className="route2-pages" aria-hidden>{j.stops.map((x, i) => <i key={x.id} className={i >= start && i < start + per ? "in" : ""} />)}</div>
        )}
        <div className="trail-notes">
          <strong>About this map</strong>
          <ul>{j.sources.map((s) => <li key={s}>{s}</li>)}<li>{MAP_CREDIT}</li></ul>
        </div>
      </section>
    </>
  );
}

/* ───────── timelines with portraits ───────── */
function Timeline() {
  const [params, setParams] = useSearchParams();
  const T = getTimeline(params.get("t") ?? "") ?? TIMELINES[0];
  const [sel, setSel] = useState(T.entries[0].id);
  useEffect(() => { setSel(T.id === "heb11" ? T.entries[4].id : T.entries[0].id); }, [T.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const idx = Math.max(0, T.entries.findIndex((x) => x.id === sel));
  const e = T.entries[idx];
  const people = (e.people ?? []).map((id) => getCharacter(id)).filter((x): x is NonNullable<typeof x> => !!x);
  const hero = people[0];
  return (
    <>
      <div className="tl-pick" role="tablist" aria-label="Choose a timeline">
        {TIMELINES.map((t) => (
          <button key={t.id} role="tab" aria-selected={t.id === T.id} className="tl-pick-card" onClick={() => setParams({ tab: "timeline", t: t.id })}>
            <img src={portrait(t.cover)} alt="" />
            <span><strong>{t.title}</strong><small>{t.entries.length} moments</small></span>
          </button>
        ))}
      </div>
      <div className="atlas-grid tl-grid">
        <section className="card tl-card" aria-labelledby="tl-h">
          <div className="map-head"><div><h2 id="tl-h" className="card-h-sm">{T.heading}</h2><p className="tiny">{T.blurb} In story order; no dates are asserted.</p></div></div>
          <ScrollArea className="tl-scroll" label="timeline">
            <ol className="tl2">
              {T.entries.map((t, i) => {
                const p = (t.people ?? [])[0];
                return (
                  <li key={t.id} className={sel === t.id ? "on" : ""}>
                    <button onClick={() => setSel(t.id)} aria-pressed={sel === t.id} aria-label={`${i + 1}. ${t.who}: ${t.what} ${formatRef(t.ref)}`}>
                      <span className="tl2-av">{p ? <img src={portrait(p)} alt="" /> : t.image ? <img src={eventPicture(t.image)} alt="" /> : <span>{i + 1}</span>}</span>
                      <span className="tl2-tx"><strong>{t.who}</strong><span>{t.what}</span></span>
                      <span className="tl2-ref">{formatRef(t.ref, { abbr: true })}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </ScrollArea>
        </section>

        <aside className="card place-card2 tl-detail" aria-live="polite">
          {hero ? <div className="tl-hero"><img src={portrait(hero.id, "full")} alt="" /><span>{hero.name}<small>{hero.title}</small></span></div> : e.image ? <div className="tl-hero"><img src={eventPicture(e.image, "full")} alt="" /><span>{e.who}<small>{formatRef(e.ref)}</small></span></div> : <div className="tl-hero blank"><span>{e.who}</span></div>}
          <div className="pc2-head">
            <span className="pc2-step">{idx + 1} of {T.entries.length} · {e.who}</span>
            <div style={{ display: "flex", gap: 6 }}>
              <button className="icon-btn sm" aria-label="Previous" disabled={idx === 0} onClick={() => setSel(T.entries[idx - 1].id)}><ChevronLeft size={15} /></button>
              <button className="icon-btn sm" aria-label="Next" disabled={idx === T.entries.length - 1} onClick={() => setSel(T.entries[idx + 1].id)}><ChevronRight size={15} /></button>
            </div>
          </div>
          <ScrollArea className="pc2-text" label="passage">
            <div className="scripture">
              <div className="eyebrow" style={{ fontFamily: "var(--font-ui)", marginBottom: 6 }}>{formatRef(e.ref)} · World English Bible</div>
              <PassageText refValue={e.ref} />
            </div>
          </ScrollArea>
          <div className="pc2-actions">
            <Link className="btn dark sm" to={refToPath(e.ref)}>Open {formatRef(e.ref)}</Link>
            {e.story && <Link className="btn sm" to={refToPath(e.story)}>The story: {formatRef(e.story)}</Link>}
            {people.map((p) => <Link key={p.id} className="pc2-who" to={`/library/people/${p.id}`}><img src={portrait(p.id)} alt="" /><span>Meet {p.name}</span></Link>)}
            {hero && <ListenButton id={`tl-${T.id}-${e.id}`} label={`Hear ${hero.name}`} parts={() => [{ key: "s", text: hero.story }]} />}
          </div>
        </aside>
      </div>
    </>
  );
}

export default function Atlas() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "timeline" ? "timeline" : "map";
  return (
    <div className="page">
      <div className="page-title"><div><h1>Maps &amp; Timelines <span className="serif">places and sequences</span></h1><p className="muted">{JOURNEYS.length} journeys traced on illustrated maps and {TIMELINES.length} timelines in story order, each linked to its verses.</p></div></div>
      <div className="seg2 big" role="tablist" aria-label="Atlas views">
        <button role="tab" aria-selected={tab === "map"} aria-pressed={tab === "map"} onClick={() => setParams({})}>Journeys</button>
        <button role="tab" aria-selected={tab === "timeline"} aria-pressed={tab === "timeline"} onClick={() => setParams({ tab: "timeline" })}>Timelines</button>
      </div>
      <div style={{ height: 18 }} />
      {tab === "map" ? <Journeys /> : <Timeline />}
    </div>
  );
}

/** How many route stops fit side by side: 5 on wide screens, fewer on small ones. */
function usePerPage() {
  const pick = () => (typeof window === "undefined" ? 5 : window.innerWidth <= 640 ? 1 : window.innerWidth <= 1000 ? 3 : 5);
  const [n, setN] = useState(pick);
  useEffect(() => { const on = () => setN(pick()); window.addEventListener("resize", on); return () => window.removeEventListener("resize", on); }, []);
  return n;
}
