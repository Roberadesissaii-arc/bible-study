import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowDown, ArrowUp, Check, PenLine, Shuffle, X } from "lucide-react";
import { PassageText } from "@/components/PassageText";
import { ReviewSaved } from "@/components/ReviewSaved";
import { HuddleHome } from "@/pages/Huddle";
import { GamePlay, GamesHub } from "@/components/Games";
import { BoardGame } from "@/components/BoardGame";
import { GAME_IDS, type GameId } from "@/lib/games";
import { Select } from "@/components/Select";
import { ScrollArea } from "@/components/ScrollArea";
import { BOOKS } from "@/lib/refs";
import { toast } from "@/components/Toast";
import { pickRound, shuffled, type Question } from "@/content/practice";
import { BANK, BANK_GRADED } from "@/content/practice-bank";
import { formatRef, refToPath } from "@/lib/refs";
import { practiceStore, recordAttempt, useStore } from "@/lib/store";

type Result = { ok: boolean | null; detail?: string };

function QuestionView({ q, seed, index, total, onNext, onPrev, onNewRound }: { q: Question; seed: string; index: number; total: number; onNext: () => void; onPrev: () => void; onNewRound: () => void }) {
  const attempt = useStore(practiceStore, (s) => s.attempts[q.id]);
  const [choice, setChoice] = useState<number | null>(null);
  const [order, setOrder] = useState<string[]>(() => (q.items ? shuffled(q.items, q.id + seed) : []));
  // options are shuffled afresh each round (the authored answer is always listed first in the data)
  const shownOptions = useMemo(() => (q.options ? shuffled(q.options.map((o, i) => ({ o, i })), q.id + seed + "o") : []), [q, seed]);
  const rights = useMemo(() => (q.pairs ? shuffled(q.pairs.map((p) => p.right), q.id + seed + "r") : []), [q, seed]);
  const [matches, setMatches] = useState<Record<string, string>>({});
  const [text, setText] = useState(attempt?.reflection ?? "");
  const [result, setResult] = useState<Result | null>(null);

  const check = () => {
    let ok = false;
    if (q.type === "choice") ok = choice === q.answer;
    if (q.type === "order") ok = order.every((x, i) => x === q.items![i]);
    if (q.type === "match") ok = q.pairs!.every((p) => matches[p.left] === p.right);
    setResult({ ok });
    recordAttempt(q.id, ok);
  };
  const canCheck = q.type === "choice" ? choice !== null : q.type === "match" ? q.pairs!.every((p) => matches[p.left]) : true;
  const move = (i: number, d: number) => setOrder((o) => { const n = [...o]; const j = i + d; if (j < 0 || j >= n.length) return o; [n[i], n[j]] = [n[j], n[i]]; return n; });

  return (
    <section className="card pad q-card" aria-labelledby="q-h">
      <div className="row-between"><span className="chip">{q.kind === "Chapter" ? "Chapter recall" : q.kind} · {q.topic}</span><span className="tiny">Question {index + 1} of {total} in this round</span></div>
      <h2 id="q-h" className="q-prompt">{q.prompt}</h2>
      <p className="tiny"><Link to={refToPath(q.ref)}>{formatRef(q.ref)}</Link> · wording keyed to the World English Bible</p>

      {q.type === "choice" && (
        <fieldset className="q-opts" disabled={!!result}>
          <legend className="sr-only">Choose one answer</legend>
          {shownOptions.map(({ o, i }) => {
            const state = result ? (i === q.answer ? "right" : i === choice ? "wrong" : "") : "";
            return <label key={o} className={`q-opt ${choice === i ? "on" : ""} ${state}`}><input type="radio" name={q.id} checked={choice === i} onChange={() => setChoice(i)} /><span>{o}</span>{state === "right" && <Check size={16} />}{state === "wrong" && <X size={16} />}</label>;
          })}
        </fieldset>
      )}
      {q.type === "order" && (
        <ol className="q-order" aria-label="Put in order, top first">
          {order.map((o, i) => (
            <li key={o} className={result ? (o === q.items![i] ? "right" : "wrong") : ""}>
              <span>{i + 1}. {o}</span>
              <span className="q-move">
                <button className="icon-btn sm" aria-label={`Move ${o} up`} disabled={!!result || i === 0} onClick={() => move(i, -1)}><ArrowUp size={14} /></button>
                <button className="icon-btn sm" aria-label={`Move ${o} down`} disabled={!!result || i === order.length - 1} onClick={() => move(i, 1)}><ArrowDown size={14} /></button>
              </span>
            </li>
          ))}
        </ol>
      )}
      {q.type === "match" && (
        <div className="q-match">
          {q.pairs!.map((p) => (
            <div key={p.left} className={result ? (matches[p.left] === p.right ? "right" : "wrong") : ""}>
              <label htmlFor={`m-${p.left}`}>{p.left}</label>
              <Select id={`m-${p.left}`} label={`Match for ${p.left}`} className="block" disabled={!!result} value={matches[p.left] ?? ""} onChange={(v) => setMatches((m) => ({ ...m, [p.left]: v }))}
                options={rights.map((r) => ({ value: r, label: r }))} />
              {result && matches[p.left] !== p.right && <span className="tiny">Answer: {p.right}</span>}
            </div>
          ))}
        </div>
      )}
      {q.type === "reflect" && (
        <div>
          <label className="lbl" htmlFor="q-refl">Your reflection (private; never scored)</label>
          <textarea id="q-refl" className="field" value={text} onChange={(e) => setText(e.target.value)} />
        </div>
      )}

      <div className="session-foot">
        {q.type === "reflect" ? (
          <button className="btn primary" onClick={() => { recordAttempt(q.id, null, text); setResult({ ok: null }); toast("Reflection saved on this device"); }}>Save reflection</button>
        ) : !result ? <button className="btn primary" disabled={!canCheck} onClick={check}>Check answer</button> : (
          <button className="btn" onClick={() => { setResult(null); setChoice(null); setMatches({}); setOrder(shuffled(q.items ?? [], q.id + seed)); }}>Try again</button>
        )}
        <span style={{ flex: 1 }} />
        <button className="btn ghost" onClick={onPrev} disabled={index === 0}>Previous</button>
        {index === total - 1
          ? <button className="btn ghost" onClick={onNewRound}><Shuffle size={15} aria-hidden /> New round</button>
          : <button className="btn ghost" onClick={onNext}>Next</button>}
      </div>

      {result && (
        <div className={`q-feedback ${result.ok === null ? "" : result.ok ? "right" : "wrong"}`} role="status">
          <strong>{result.ok === null ? "Saved privately." : result.ok ? "Correct." : "Not quite."}</strong> {q.explanation}
          <div className="q-support">
            <span className="eyebrow">Supporting verses</span>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "6px 0" }}>{[q.ref, ...(q.support ?? [])].map((r) => <Link key={formatRef(r)} className="btn sm" to={refToPath(r)}>{formatRef(r)}</Link>)}</div>
            <div className="scripture" style={{ fontSize: 16 }}><PassageText refValue={q.ref} max={6} /></div>
          </div>
        </div>
      )}
      {!result && attempt && q.type !== "reflect" && <p className="tiny">Last time: {attempt.correct ? "correct" : "not correct"} · {attempt.tries} attempt{attempt.tries === 1 ? "" : "s"}.</p>}
      {!result && attempt && q.type === "reflect" && attempt.reflection && <p className="tiny">You saved a reflection here earlier.</p>}
    </section>
  );
}

export default function Practice() {
  const attempts = useStore(practiceStore, (s) => s.attempts);
  const [params, setParams] = useSearchParams();
  const tab = (["questions", "review", "games", "huddle"] as const).find((t) => t === params.get("tab")) ?? "questions";
  const setTab = (t: "questions" | "review" | "games" | "huddle") => setParams(t === "questions" ? {} : { tab: t });
  const game = GAME_IDS.find((g) => g === params.get("game"));
  const openGame = (g: GameId | null) => setParams(g ? { tab: "games", game: g } : { tab: "games" });
  // on a phone the tabs scroll sideways: keep the chosen one in view
  const tabsRef = useRef<HTMLDivElement>(null);
  useEffect(() => { tabsRef.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest" }); }, [tab]);
  const [book, setBook] = useState("All");
  const [kind, setKind] = useState("All");
  // "All types" leaves out the reflections, which are private writing, not questions to score
  const fits = (q: Question, k = kind) => (k === "All" ? q.type !== "reflect" : q.kind === k);
  const pool = BANK.filter((q) => (book === "All" || q.ref.book === book) && fits(q));
  // a fresh round of ten each visit, and whenever the book or type changes or you ask for one
  const [round, setRound] = useState(() => ({ list: pickRound(pool, attempts), seed: String(Math.random()) }));
  const [i, setI] = useState(0);
  const newRound = (from = pool) => { setRound({ list: pickRound(from, practiceStore.get().attempts), seed: String(Math.random()) }); setI(0); };
  const inSet = (b: string, k: string) => BANK.filter((q) => (b === "All" || q.ref.book === b) && fits(q, k));
  // a book with none of the chosen type (no Sequence in a one-chapter letter) falls back to all types, never an empty page
  const pick = (b: string, k: string) => { if (!inSet(b, k).length) k = "All"; setBook(b); setKind(k); newRound(inSet(b, k)); };
  const list = round.list;
  const q = list[Math.min(i, list.length - 1)];
  const answered = BANK_GRADED.filter((g) => attempts[g.id]).length;
  const correct = BANK_GRADED.filter((g) => attempts[g.id]?.correct).length;
  const reflections = BANK.length - BANK_GRADED.length;
  return (
    <div className="page">
      <div className="page-title">
        <div><h1>Practice &amp; Review <span className="serif">test what you read</span></h1><p className="muted">{BANK_GRADED.length.toLocaleString()} questions across all 66 books · a fresh round each time · {reflections} private reflections</p></div>
        <div className="pr-score" data-testid="practice-stat" aria-label={`${answered} of ${BANK_GRADED.length} questions answered, ${correct} correct`}>
          <div className="pr-score-row">
            <span><b>{answered}</b> of {BANK_GRADED.length.toLocaleString()} answered</span>
            <span className="pr-score-ok"><Check size={13} aria-hidden /> {correct} correct</span>
          </div>
          <span className="pr-track" aria-hidden><i style={{ width: `${(answered / BANK_GRADED.length) * 100}%` }} /></span>
        </div>
      </div>
      <div ref={tabsRef} className="seg2 big practice-tabs" role="tablist" aria-label="Practice modes">
        <button role="tab" aria-selected={tab === "questions"} aria-pressed={tab === "questions"} onClick={() => setTab("questions")}>Questions</button>
        <button role="tab" aria-selected={tab === "review"} aria-pressed={tab === "review"} onClick={() => setTab("review")}>Review saved verses</button>
        <button role="tab" aria-selected={tab === "games"} aria-pressed={tab === "games"} onClick={() => setTab("games")}>Games</button>
        <button role="tab" aria-selected={tab === "huddle"} aria-pressed={tab === "huddle"} onClick={() => setTab("huddle")}>Huddle <span className="hd-tab-live">Live</span></button>
      </div>
      <div style={{ height: 18 }} />
      {tab === "huddle" ? <HuddleHome quizId={params.get("quiz")} /> : tab === "review" ? <ReviewSaved />
        : tab === "games" ? (game === "board" ? <BoardGame back={() => openGame(null)} /> : game ? <GamePlay key={game} id={game} back={() => openGame(null)} /> : <GamesHub open={openGame} />) : (
        <div className="practice-layout">
          <aside className="card pad q-nav">
            <div className="q-filters">
              <label className="lbl" htmlFor="pf-book">Book</label>
              <Select id="pf-book" label="Book" className="block" value={book} onChange={(v) => pick(v, kind)}
                options={[{ value: "All", label: "All books", hint: String(BANK.filter((x) => fits(x)).length) },
                  ...BOOKS.map((b) => ({ value: b.id, label: b.name, hint: String(BANK.filter((x) => x.ref.book === b.id && fits(x)).length) }))]} />
              <label className="lbl" htmlFor="pf-kind" style={{ marginTop: 6 }}>Question type</label>
              <Select id="pf-kind" label="Question type" className="block" value={kind} onChange={(v) => pick(book, v)}
                options={["All", "Observation", "Chapter", "Sequence", "Matching", "Reflection"].map((k) => ({ value: k, label: k === "All" ? "All types" : k === "Chapter" ? "Chapter recall" : k,
                  hint: String(inSet(book, k).length), disabled: !inSet(book, k).length }))} />
            </div>
            <div className="q-dots-head"><span>This round</span><span className="tiny">{list.filter((x) => attempts[x.id]).length} of {list.length} done</span></div>
            <ScrollArea className="q-dots-scroll" label="question list">
              <ol className="q-dots">{list.map((x, n) => {
                const a = attempts[x.id];
                const st = a ? (a.correct === null ? "ref" : a.correct ? "ok" : "bad") : "";
                return (
                  <li key={x.id}>
                    <button className={`${n === i ? "cur" : ""} ${st}`} title={`${x.topic} · ${x.kind}`} aria-label={`Question ${n + 1}: ${x.topic}, ${x.kind}${a ? (a.correct === null ? ", reflection saved" : a.correct ? ", answered correctly" : ", not yet correct") : ""}`} aria-current={n === i ? "true" : undefined} onClick={() => setI(n)}>
                      {n + 1}
                      {st && <span className={`q-badge ${st}`} aria-hidden>{st === "ok" ? <Check size={10} strokeWidth={3.5} /> : st === "bad" ? <X size={10} strokeWidth={3.5} /> : <PenLine size={9} strokeWidth={3} />}</span>}
                    </button>
                  </li>
                );
              })}</ol>
            </ScrollArea>
            <button className="btn sm q-new" onClick={() => newRound()} disabled={!pool.length}><Shuffle size={14} aria-hidden /> New round</button>
            <p className="tiny q-pool">Ten at a time, drawn from {pool.length.toLocaleString()} {pool.length === 1 ? "question" : "questions"}</p>
            <div className="q-legend tiny"><span><i className="q-badge ok"><Check size={9} strokeWidth={3.5} /></i> correct</span><span><i className="q-badge bad"><X size={9} strokeWidth={3.5} /></i> try again</span><span><i className="q-badge ref"><PenLine size={8} strokeWidth={3} /></i> reflection</span></div>
          </aside>
          {!q && <div className="empty"><h3>No questions match</h3><p>Try another book or question type.</p></div>}
          {q && <QuestionView key={q.id + round.seed} q={q} seed={round.seed} index={Math.min(i, list.length - 1)} total={list.length} onNext={() => setI((n) => Math.min(list.length - 1, n + 1))} onPrev={() => setI((n) => Math.max(0, n - 1))} onNewRound={() => newRound()} />}
        </div>
      )}
    </div>
  );
}
