import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Bookmark, BookmarkCheck, BookOpen, Check, Eye, GraduationCap, ImageOff, Layers, ListChecks, NotebookPen, Podcast, RefreshCw, RotateCcw, Signal, Sparkles, Target, Trash2, UserRound, X } from "lucide-react";
import { coverSrc } from "@/components/BookCover";
import { Select } from "@/components/Select";
import { MediaShelf } from "@/components/MediaShelf";
import { PODCAST_EPISODES, TEACHINGS } from "@/content/teachings";
import { isOpenNow, useServerNow } from "@/lib/serverClock";
import planLessons from "@/content/plan-lessons.json";
import planCovers from "@/data/plan-covers.json";
import { getCharacter, portrait } from "@/content/characters";
import { PassageText, usePassage } from "@/components/PassageText";
import { ListenButton } from "@/components/ListenButton";
import { NarrateButton } from "@/components/Narrate";
import { toast } from "@/components/Toast";
import { PLAN_CATEGORIES, planStats, type Plan } from "@/content/plans";
import { PlanIntroduction } from "@/components/PlanIntroduction";
import { BOOKS, formatRef, refKey, refToPath } from "@/lib/refs";
import { toggleBookmark } from "@/lib/marks";
import { addNote, libraryStore, plansStore, resetPlan, setSessionComplete, setSessionReflection, startPlan, useStore } from "@/lib/store";
import { openPlanInStudio } from "@/lib/planStudy";
import { MY_CATEGORY, isMyPlan, myPlansStore, paintCover, removeMyPlan, restoreMyPlan, usePlans } from "@/lib/myPlans";
import { formatViews, loadPlanViews, recordPlanView } from "@/lib/planViews";
import { clock } from "@/lib/listen";

const coverBook = (p: Plan) => p.guide ?? p.sessions[0].ref.book;
type LessonRecording = { seconds: number; peaks: number[] };
const lessons: Record<string, LessonRecording> = planLessons;
/** plans with their own painted cover in public/plans/ (written by scripts/paint-missing.mjs) */
const PAINTED = new Set<string>(planCovers);
/** A plan’s cover: its own painted cover, else its picture (a portrait or scene), otherwise the book artwork
 *  (while a new cover is painted, a shimmer). */
const planImage = (p: Plan, size: "thumb" | "full") => {
  const image = !isMyPlan(p) && PAINTED.has(p.id) ? `/plans/${p.id}.webp` : p.image;
  return image ? (size === "thumb" ? image.replace(/\/(people|scenes|plans)\//, "/$1/thumb/") : image) : coverSrc(coverBook(p), size);
};
function PlanCover({ p, size = "thumb", className = "", children }: { p: Plan; size?: "thumb" | "full"; className?: string; children?: ReactNode }) {
  const [loadedSrc, setLoadedSrc] = useState("");
  const [failedSrc, setFailedSrc] = useState("");
  const painting = isMyPlan(p) && p.imageStatus === "painting";
  const src = planImage(p, size);
  const loading = !!src && loadedSrc !== src && failedSrc !== src;
  return (
    <div className={`cover plan-cover ${className}${loading ? " is-loading" : ""}${painting ? " painting" : ""}`} aria-busy={loading}>
      {src && failedSrc !== src ? <img key={src} src={src} alt="" loading={size === "full" ? "eager" : "lazy"} decoding="async" draggable={false} style={{ objectPosition: "center 25%" }}
        onLoad={(e) => { const img = e.currentTarget; void img.decode().catch(() => {}).then(() => { if (img.isConnected) setLoadedSrc(src); }); }} onError={() => setFailedSrc(src)} /> : <div className="cover-blank" />}
      {loading && <span className="plan-cover-skeleton" aria-hidden />}
      <div className="cover-shade" aria-hidden />
      {children}
      {painting && <span className="cover-painting"><Sparkles size={13} /> Painting the cover…</span>}
    </div>
  );
}
const state = (p: Plan, prog: ReturnType<typeof plansStore.get>["progress"]) => {
  const st = planStats(p, prog[p.id]?.completed);
  return { ...st, started: !!prog[p.id], label: st.complete ? "Completed" : prog[p.id] ? "In progress" : "Not started" };
};

type Progress = "all" | "progress" | "new" | "done";
const PROGRESS: [Progress, string, string][] = [["all", "All", "All"], ["progress", "In progress", "Started"], ["new", "Not started", "New"], ["done", "Completed", "Done"]];
type View = "plans" | "teachings" | "podcasts";
const VIEWS: { id: View; label: string; icon: ReactNode; accent: string; soon?: boolean }[] = [
  { id: "plans", label: "Plans", icon: <ListChecks size={16} />, accent: "finishable paths" },
  { id: "teachings", label: "Teachings", icon: <GraduationCap size={16} />, accent: "to listen to", soon: TEACHINGS.length === 0 },
  { id: "podcasts", label: "Podcasts", icon: <Podcast size={16} />, accent: "conversations on Scripture", soon: PODCAST_EPISODES.length === 0 },
];

const catLabel = (c: string) => c === MY_CATEGORY ? "Made for you" : c;
/** the section a plan the Study Guide made belongs to, from its passages: Old Testament, Gospels & Acts, Letters, or Topics when mixed */
const ACTS = BOOKS.find((b) => b.id === "ACT")?.order ?? 44;
const planSection = (p: Plan) => {
  const secs = new Set(p.sessions.map(({ ref }) => {
    const b = BOOKS.find((x) => x.id === ref.book);
    return !b ? "Topics" : b.testament === "OT" ? "Old Testament" : b.order <= ACTS ? "Gospels & Acts" : "Letters";
  }));
  return secs.size === 1 ? [...secs][0] : "Topics";
};

export function PlansIndex() {
  const PLANS = usePlans();
  const progress = useStore(plansStore, (s) => s.progress);
  const [params, setParams] = useSearchParams();
  const view: View = params.get("view") === "teachings" ? "teachings" : params.get("view") === "podcasts" ? "podcasts" : "plans";
  const setView = (v: View) => setParams(v === "plans" ? {} : { view: v }, { replace: true });
  const [filter, setFilter] = useState<Progress>("all");
  const [cat, setCat] = useState("all");
  const [views, setViews] = useState<Record<string, number>>({});
  useEffect(() => { void loadPlanViews().then(setViews); }, []);
  const cats = PLANS.some((p) => p.category === MY_CATEGORY) ? [MY_CATEGORY, ...PLAN_CATEGORIES] : PLAN_CATEGORIES;
  const rows = PLANS.filter((p) => cat === "all" || p.category === cat).map((p) => ({ p, s: state(p, progress) }));
  const counts = { all: rows.length, progress: rows.filter((r) => r.s.started && !r.s.complete).length, new: rows.filter((r) => !r.s.started).length, done: rows.filter((r) => r.s.complete).length };
  const shown = rows.filter(({ s }) => filter === "all" || (filter === "progress" ? s.started && !s.complete : filter === "new" ? !s.started : s.complete));
  const current = rows.filter((r) => r.s.started && !r.s.complete).sort((x, y) => (progress[y.p.id]?.startedAt ?? 0) - (progress[x.p.id]?.startedAt ?? 0))[0];
  const totalSessions = PLANS.reduce((n, p) => n + p.sessions.length, 0);
  const doneSessions = rows.reduce((n, r) => n + r.s.done, 0);
  const catOptions = [{ value: "all", label: "All categories", hint: String(PLANS.length) }, ...cats.map((c) => ({ value: c, label: catLabel(c), hint: String(PLANS.filter((p) => p.category === c).length) }))];
  const filtered = cat !== "all" || filter !== "all";
  const v = VIEWS.find((x) => x.id === view)!;
  // the teachings count follows the server's clock (audit F05)
  const { now: serverTime } = useServerNow(5 * 60_000);
  const sub = view === "plans" ? `${PLANS.length} guided plans · ${totalSessions} sessions · ${doneSessions} finished · ask the Study Guide to make one for you`
    : view === "teachings" ? (TEACHINGS.length ? `${TEACHINGS.filter((t) => isOpenNow(t.id, serverTime)).length} short teachings on a passage, a few minutes each · each says who reads it and is labelled as teaching, not Scripture` : "Short teachings on a passage or a theme, to listen to. Coming soon.") : PODCAST_EPISODES.length ? `${PODCAST_EPISODES.length} ${PODCAST_EPISODES.length === 1 ? "episode" : "episodes"} · longer conversations about the Bible · each says who speaks and is labelled as discussion, not Scripture` : "Longer conversations about the Bible, in episodes. Coming soon.";
  return (
    <div className="page">
      <div className="page-title pl-head">
        <div><h1>{view === "plans" ? "Study Plans" : v.label} <span className="serif">{v.accent}</span></h1><p className="muted">{sub}</p></div>
        <div className="pl-switch" role="radiogroup" aria-label="Show plans, teachings or podcasts">
          {VIEWS.map((x) => (
            <button key={x.id} role="radio" aria-checked={view === x.id} onClick={() => setView(x.id)}>
              {x.icon}<span>{x.label}</span>{x.soon && <small aria-label="coming soon">Soon</small>}
            </button>
          ))}
        </div>
      </div>

      {view !== "plans" ? <MediaShelf kind={view === "teachings" ? "teaching" : "podcast"} /> : <>
      {current && (
        <Link to={`/plans/${current.p.id}`} className="plan-feature">
          <PlanCover p={current.p} size="full" className="pf-art" />
          <div className="pf-body">
            <span className="glass-chip"><i className="dot" />Continue your plan</span>
            <h2>{current.p.title}</h2>
            <p>Next: <strong>{current.s.next?.title}</strong> · {current.s.next && formatRef(current.s.next.ref)}</p>
            <div className="pf-bar"><i style={{ width: `${current.s.pct}%` }} /></div>
            <span className="tiny" style={{ color: "#ddd" }}>{current.s.done} of {current.s.total} sessions · {current.s.pct}%</span>
          </div>
          <span className="pf-go" aria-hidden><ArrowRight size={20} /></span>
        </Link>
      )}

      <section className="pl-filters" aria-label="Filter plans">
        <div className="pl-filter-row">
          <div className="pl-seg" role="radiogroup" aria-label="Filter plans by progress">
            {PROGRESS.map(([k, l, short]) => (
              <button key={k} role="radio" aria-checked={filter === k} aria-label={`${l}, ${counts[k]}`} onClick={() => setFilter(k)}>
                <span className="pl-full">{l}</span><span className="pl-short" aria-hidden>{short}</span><b>{counts[k]}</b>
              </button>
            ))}
          </div>
          <Select label="Plan category" value={cat} onChange={setCat} options={catOptions} icon={cat === MY_CATEGORY ? <Sparkles size={16} /> : <Layers size={16} />} className="pl-cat" popClassName="nf-pop pl-cat-pop" align="end" minWidth={240} />
        </div>
        <div className="pl-status">
          <span aria-live="polite"><b>{shown.length}</b>{filtered && ` of ${PLANS.length}`} {shown.length === 1 && !filtered ? "plan" : "plans"}{cat !== "all" && <> · {catLabel(cat)}</>}{filter !== "all" && <> · {PROGRESS.find((x) => x[0] === filter)![1].toLowerCase()}</>}</span>
          {filtered && <button className="nf-clear" onClick={() => { setCat("all"); setFilter("all"); }}>Clear filters <X size={13} /></button>}
        </div>
      </section>

      {shown.length === 0 ? <div className="empty pl-empty"><h3>No plans here yet</h3><p>{filter === "done" ? "Finish every session of a plan and it will show here." : filter === "progress" ? "Start any plan and it will move to In progress." : "Nothing matches these filters."}</p>{filtered && <button className="btn" onClick={() => { setCat("all"); setFilter("all"); }}>Show all plans</button>}</div> : (
        <div className="plans-grid2">
          {shown.map(({ p, s }) => (
            <Link key={p.id} to={`/plans/${p.id}`} className={`plan-card2 pv${isMyPlan(p) ? " mine" : ""}`}>
              <PlanCover p={p} className="pc-art">
                {/* every card shows its % ring (0% until started); a started or finished plan also gets the chip */}
                {s.started && <span className={`pc-status ${s.complete ? "done" : "on"}`}>{s.label}</span>}
                <span className="pv-ring" style={{ ["--p" as string]: `${s.pct}` }} aria-label={`${s.pct}% complete`}><b>{s.pct}%</b></span>
                <span className="pv-title">
                  {p.category && <small>{isMyPlan(p) ? planSection(p) : p.category}</small>}
                  <h2 title={p.title}>{p.title}</h2>
                </span>
                {/* built-in plans show how often they were opened (0 included); a plan the Study Guide made is marked as yours */}
                {isMyPlan(p)
                  ? <span className="pc-views pc-mine" aria-label="Your plan"><UserRound size={13} aria-hidden /> Yours</span>
                  : <span className="pc-views" aria-label={`${views[p.id] ?? 0} ${views[p.id] === 1 ? "view" : "views"}`}><Eye size={13} aria-hidden /> {formatViews(views[p.id] ?? 0)}</span>}
              </PlanCover>
              <div className="pc-body">
                <p className="muted">{p.blurb}</p>
                {p.people && p.people.length > 0 && (
                  <span className="pv-faces" aria-label={`People: ${p.people.map((x) => getCharacter(x)?.name).join(", ")}`}>
                    {p.people.slice(0, 5).map((x) => <img key={x} src={portrait(x)} alt="" loading="lazy" />)}
                    <small>{p.people.slice(0, 3).map((x) => getCharacter(x)?.name.replace(/^King /, "")).join(", ")}{p.people.length > 3 ? ` +${p.people.length - 3}` : ""}</small>
                  </span>
                )}
                <div className="pv-meta">
                  <span><ListChecks size={13} /> {p.sessions.length} sessions</span>
                  <span><Signal size={13} /> {p.level}</span>
                  <span className="pv-go">{s.complete ? "Review" : s.started ? "Continue" : "Start"} <ArrowRight size={14} /></span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
      </>}
    </div>
  );
}

export function PlanDetail() {
  const { planId } = useParams();
  const nav = useNavigate();
  const PLANS = usePlans();
  const plan = PLANS.find((x) => x.id === planId);
  const progress = useStore(plansStore, (s) => s.progress);
  const [params, setParams] = useSearchParams();
  const p = plan ? progress[plan.id] : undefined;
  const st = plan ? state(plan, progress) : null;
  const sessionId = params.get("session") ?? st?.next?.id ?? plan?.sessions[0]?.id;
  const session = plan?.sessions.find((s) => s.id === sessionId);
  const { verses } = usePassage(session?.ref);
  // a plan whose cover was still being painted when the page closed: ask again (the server never paints twice)
  const mine = isMyPlan(plan) ? plan : null;
  // the line under the title: a real tagline only (older plans the guide made only said "made for you")
  const tagline = plan ? plan.subtitle.replace(/^\d+ sessions · /, "").replace(/^made for you$/i, "") : "";
  useEffect(() => { if (mine?.imageStatus === "painting") void paintCover(mine.id); }, [mine?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // personal plans (made by the Study Guide, ids "my-<title>-…") are never counted: the counts are public
  useEffect(() => { if (plan && !isMyPlan(plan)) void recordPlanView(plan.id); }, [plan?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!plan || !st) {
    return <div className="page"><div className="empty" style={{ maxWidth: 560, margin: "40px auto" }}><h3>That plan doesn’t exist</h3><p>Choose one of the starter plans.</p><Link className="btn primary" to="/plans" style={{ marginTop: 12 }}>All plans</Link></div></div>;
  }
  const idx = session ? plan.sessions.indexOf(session) : -1;
  const lessonId = session ? `${plan.id}-${session.id}` : "";
  const lesson = lessonId ? lessons[lessonId] : undefined;
  const done = !!(session && p?.completed[session.id]);
  const complete = (v: boolean) => {
    if (!session) return;
    setSessionComplete(plan.id, session.id, v);
    if (v) {
      const after = planStats(plan, { ...(p?.completed ?? {}), [session.id]: Date.now() });
      toast(after.complete ? `${plan.title} complete — well done` : `Session ${idx + 1} complete`, after.next ? { label: "Next session", run: () => setParams({ session: after.next!.id }) } : undefined);
    }
  };
  const del = () => {
    if (!mine) return;
    const copy = myPlansStore.get().plans.find((x) => x.id === mine.id)!;
    removeMyPlan(mine.id); nav("/plans");
    toast(`Deleted “${mine.title}”`, { label: "Undo", run: () => restoreMyPlan(copy) }, 8000);
  };

  return (
    <div className="page pd2">
      {/* hero: the plan's picture, large */}
      <section className="pd2-hero" aria-labelledby="pd2-h">
        <PlanCover p={plan} size="full" className="pd2-art" />
        <div className="pd2-hero-top">
          <Link to="/plans" className="pd2-back"><ArrowLeft size={14} /> All plans</Link>
          {mine && (
            <div className="pd2-tools">
              {mine.imageStatus === "failed" && <button className="pd2-chip" onClick={() => { void paintCover(mine.id); toast("Painting a new cover…"); }}><RefreshCw size={13} /> Paint the cover again</button>}
              <button className="pd2-chip" onClick={del} aria-label={`Delete the plan “${plan.title}”`}><Trash2 size={13} /> Delete plan</button>
            </div>
          )}
        </div>
        <div className="pd2-hero-body">
          <div className="pd2-kicker">
            {mine ? <span className="glass-chip"><Sparkles size={12} /> Made for you by the Study Guide</span> : <span className="glass-chip"><i className="dot" />{plan.category ?? "Study plan"}</span>}
            {mine?.imageStatus === "failed" && <span className="glass-chip"><ImageOff size={12} /> Cover not painted</span>}
          </div>
          <h1 id="pd2-h">{plan.title}</h1>
          {tagline && <p className="pd2-sub serif">{tagline}</p>}
          <p className="pd2-blurb">{plan.blurb}</p>
          <PlanIntroduction plan={plan} progress={st} variant="hero" className="pd2-listen" />
          <div className="pd2-meta">
            <span><ListChecks size={14} /> {plan.sessions.length} sessions</span>
            <span><Signal size={14} /> {plan.level}</span>
            {plan.people && plan.people.length > 0 && (
              <span className="pd2-faces">{plan.people.slice(0, 4).map((x) => <img key={x} src={portrait(x)} alt="" />)}<small>{plan.people.slice(0, 3).map((x) => getCharacter(x)?.name.replace(/^King /, "")).filter(Boolean).join(", ")}</small></span>
            )}
          </div>
        </div>
        {mine?.coverCaption && mine.image && <p className="pd2-cover-note">Cover · <b>{mine.coverCaption}</b></p>}
        <aside className="pd2-glass" aria-label="Your progress">
          <div className="pd2-ring" style={{ ["--p" as string]: st.pct }}><b>{st.pct}<small>%</small></b></div>
          <div className="pd2-glass-tx">
            <strong data-testid="plan-count">{st.done} of {st.total} complete</strong>
            <span>{st.complete ? "Plan finished" : st.next ? `Next: ${st.next.title}` : ""}</span>
          </div>
        </aside>
      </section>

      {!st.started && (
        <div className="card pad plan-banner">
          <div><h2>Ready to begin?</h2><p className="muted">{plan.sessions.length} sessions, each with a real passage, an objective, a question and an optional reflection. Your progress is saved on this device.</p></div>
          <button className="btn primary lg" onClick={() => { startPlan(plan.id); toast(`Started ${plan.title}`); }}>Start plan <ArrowRight size={17} /></button>
        </div>
      )}
      {st.complete && (
        <div className="card pad plan-banner done">
          <div><h2>Plan complete</h2><p className="muted">You finished all {st.total} sessions. Revisit any session below, or restart the plan.</p></div>
          <button className="btn" onClick={() => { resetPlan(plan.id); toast("Plan progress reset"); }}><RotateCcw size={15} /> Restart plan</button>
        </div>
      )}

      <div className="pd2-layout">
        {/* the path: every session as a step, with progress */}
        <aside className="pd2-path" aria-label="Sessions">
          <div className="pd2-path-head">
            <span>Your path</span>
            <b>{st.done}/{st.total}</b>
          </div>
          <div className="pd2-bar"><i style={{ width: `${st.pct}%` }} /></div>
          <ol className="pd2-steps">
            {plan.sessions.map((s, i) => {
              const d = !!p?.completed[s.id];
              const isNext = st.next?.id === s.id && st.started;
              const cur = s.id === sessionId;
              return (
                <li key={s.id} className={`${d ? "done" : ""}${cur ? " cur" : ""}${isNext ? " next" : ""}`}>
                  <button className="session-item" aria-current={cur ? "step" : undefined} onClick={() => setParams({ session: s.id })}>
                    <span className="pd2-node">{d ? <Check size={14} strokeWidth={3} /> : i + 1}</span>
                    <span className="pd2-step-tx">
                      <strong>{s.title}</strong>
                      <small>{formatRef(s.ref)}{d ? " · complete" : isNext ? " · up next" : ""}</small>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </aside>

        {session && (
          <section className="card pad session-view pd2-session" aria-labelledby="sess-h">
            <p className="eyebrow">Session {idx + 1} of {plan.sessions.length}{done ? " · complete" : ""}</p>
            <h2 id="sess-h">{session.title}</h2>
            {!lesson && <NarrateButton id={`plan-${plan.id}-${session.id}-all`} label="Listen to this session" className="pd2-narrate" now={{ title: session.title, sub: plan.title, art: planImage(plan, "thumb") ?? undefined }} script={() => sessionScript(idx, session, verses)} />}
            <div className="pd2-objective"><Target size={16} /><p><strong>Objective</strong>{session.objective}</p></div>
            {lesson && <SessionTeaching key={lessonId} lessonId={lessonId} lesson={lesson} now={{ title: session.title, sub: plan.title, art: planImage(plan, "thumb") ?? undefined }} />}
            <SessionReading key={`${plan.id}/${session.id}`} plan={plan} session={session} />
            <div className="prompt-box"><strong>Question.</strong> {session.prompt}</div>
            {session.reflection && <Reflection key={`r-${plan.id}/${session.id}`} planId={plan.id} sessionId={session.id} prompt={session.reflection} initial={progress[plan.id]?.reflections[session.id] ?? ""} />}
            <div className="session-foot">
              {done ? <button className="btn" onClick={() => complete(false)}>Mark as not complete</button> : <button className="btn primary" onClick={() => complete(true)}><Check size={16} /> Mark session complete</button>}
              {idx < plan.sessions.length - 1 && <button className="btn ghost" onClick={() => setParams({ session: plan.sessions[idx + 1].id })}>Next session <ArrowRight size={15} /></button>}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

// keeps playing when you leave the page; the "now playing" bar (Shell) shows it there
function SessionTeaching({ lessonId, lesson, now }: { lessonId: string; lesson: LessonRecording; now: { title: string; sub: string; art?: string } }) {
  const id = `plan-teaching-${lessonId}`;
  return (
    <section className="pd2-teaching" aria-label="Session teaching">
      <span className="pd2-teaching-label"><GraduationCap size={15} aria-hidden /> Session teaching</span>
      <NarrateButton id={id} variant="strip" label="Listen to teaching" sub={`AI narrator · ${clock(lesson.seconds)}`} now={now} recording={{ src: `/plan-audio/${lessonId}.mp3?v=${lesson.seconds}`, ...lesson }} />
    </section>
  );
}

/** What the narrator says for a session: the aim, the passage read aloud, then the question and the reflection. */
function sessionScript(idx: number, s: Plan["sessions"][number], verses: { v: number; text: string }[] | null | undefined) {
  const reading = (verses ?? []).map((v) => v.text).join(" ").replace(/\bLORD\b/g, "Lord");
  return `Session ${idx + 1}. ${s.title}. ${s.objective} Let's read ${formatRef(s.ref).replace(/[–-]/g, " to ")}. ${reading} Here is your question. ${s.prompt}${s.reflection ? ` And something to reflect on. ${s.reflection}` : ""} Take your time, and when you are done, mark the session complete.`;
}

/** The passage, with what you can do with it underneath: save, write, listen, open. */
function SessionReading({ plan, session }: { plan: Plan; session: Plan["sessions"][number] }) {
  const { verses } = usePassage(session.ref);
  const nav = useNavigate();
  const saved = useStore(libraryStore, (l) => l.bookmarks.some((b) => refKey(b.ref) === refKey(session.ref)));
  const [writing, setWriting] = useState(false);
  const [note, setNote] = useState("");
  const save = () => {
    if (!note.trim()) return;
    addNote({ title: `${plan.title}: ${session.title}`, body: note.trim(), ref: session.ref, tags: ["plan", plan.id] });
    setNote(""); setWriting(false);
    toast("Saved to Notes & Saves", { label: "Open", run: () => nav("/notes") });
  };
  return (
    <div className="pd2-reading">
      <div className="session-passage scripture">
        <div className="pd2-read-head"><BookOpen size={14} /> {formatRef(session.ref)} <span>· World English Bible</span></div>
        <PassageText refValue={session.ref} />
      </div>
      <div className="pd2-actions" role="toolbar" aria-label="Passage actions">
        <button className={`pd2-act${saved ? " on" : ""}`} aria-pressed={saved} onClick={() => toast(toggleBookmark(session.ref) === "added" ? `Bookmarked ${formatRef(session.ref)}` : "Bookmark removed")}>
          {saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />} {saved ? "Bookmarked" : "Bookmark"}
        </button>
        <button className={`pd2-act${writing ? " on" : ""}`} aria-expanded={writing} onClick={() => setWriting((v) => !v)}><NotebookPen size={16} /> Write a note</button>
        <ListenButton id={`plan-${plan.id}-${session.id}`} className="pd2-act" label="Listen to Scripture" parts={() => (verses ?? []).map((v) => ({ key: String(v.v), text: v.text }))} />
        <span className="pd2-act-gap" />
        <button className="pd2-act" title="Open this whole plan as a study on the canvas: every session’s passage, question and reflection, in order"
          onClick={() => { const r = openPlanInStudio(plan); toast(r.existed ? `Opened “${r.study.name}” in Study Studio` : `Laid out “${r.study.name}” in Study Studio — ${plan.sessions.length} sessions`); nav(r.existed && r.sessionCard[session.id] ? `/studio?focus=${r.sessionCard[session.id]}` : "/studio"); }}><Layers size={16} /> Open in Studio</button>
        <Link className="pd2-act dark" to={refToPath(session.ref)}>Read in context <ArrowRight size={15} /></Link>
      </div>
      {writing && (
        <div className="pd2-note">
          <textarea className="field" autoFocus value={note} onChange={(e) => setNote(e.target.value)} placeholder={`Your note on ${formatRef(session.ref)}…`} onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) save(); if (e.key === "Escape") setWriting(false); }} />
          <div className="pd2-note-foot">
            <span className="tiny">Saved to Notes & Saves, linked to this passage · Ctrl+Enter to save</span>
            <button className="btn sm ghost" onClick={() => setWriting(false)}><X size={14} /> Cancel</button>
            <button className="btn sm primary" disabled={!note.trim()} onClick={save}>Save note</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Reflection({ planId, sessionId, prompt, initial }: { planId: string; sessionId: string; prompt: string; initial: string }) {
  const [t, setT] = useState(initial);
  return (
    <div style={{ marginTop: 14 }}>
      <label className="lbl" htmlFor="refl">Reflection (optional): {prompt}</label>
      <textarea id="refl" className="field" value={t} onChange={(e) => { setT(e.target.value); setSessionReflection(planId, sessionId, e.target.value); }} placeholder="Private — saved on this device" />
    </div>
  );
}
