// Practice & Review → Games. A hub of five solo games (rules and scoring in src/lib/games.ts), each played on a dark
// stage with a side panel for the rounds and the score, in the Notes & Saves start-page layout like Review and Huddle.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Check, Gamepad2, Lightbulb, Library, MapPin, RotateCcw, ScrollText, Trophy, UserRound, X } from "lucide-react";
import { CHARACTERS, portrait } from "@/content/characters";
import { KIND_LABEL, type RiddleKind } from "@/content/emoji-riddles";
import { chapterImage } from "@/content/chapter-images";
import { eventPicture, type TLEntry } from "@/content/timelines";
import { getPassage } from "@/lib/corpus";
import { formatRef, parseRef, refToPath } from "@/lib/refs";
import { useStore } from "@/lib/store";
import {
  BOOK_ROUNDS, EMOJI_CLUE_COST, EMOJI_POINTS, EMOJI_ROUNDS, emojiPoints, emojiRounds, emojiTiles, FIRST_POINTS, FIRST_ROUNDS, VERSE_ROUNDS, WHICH_POINTS, WHICH_ROUNDS, WHO_ROUNDS, bookPoints, bookRounds, firstRounds,
  gamesStore, isNextTile, markSeen, newSeed, recordGame, sectionOf, seenOf, tilesFor, verseKey, versePoints, verseRounds, whichRounds, whoPoints, whoRounds, type GameId,
} from "@/lib/games";
import { shuffled } from "@/content/practice";

// `short` is the hub's blurb where the cards are narrow (901–1200 px), so each stays on one line
const GAMES: { id: GameId; title: string; accent: string; blurb: string; short: string; rounds: number; unit?: string; how: string[] }[] = [
  { id: "who", title: "Who am", accent: "I?", blurb: "Clues from a life in Scripture. Name them in as few as you can.", short: "Name the person from clues.", rounds: WHO_ROUNDS,
    how: ["Each round starts with one clue.", "Reveal more if you need them — each costs 100 points.", "Pick the face. A right answer with one clue scores 400."] },
  { id: "verse", title: "Verse", accent: "Builder", blurb: "A well-known verse in pieces. Tap them back into order.", short: "Tap a verse back into order.", rounds: VERSE_ROUNDS,
    how: ["You see the reference; the words are mixed up below.", "Tap the next piece of the verse.", "Each piece is 50 points; a wrong tap costs 40."] },
  { id: "books", title: "Books in", accent: "Order", blurb: "Five books from one part of the Bible. Put them in order.", short: "Put five books in Bible order.", rounds: BOOK_ROUNDS,
    how: ["Five books, mixed up.", "Tap them from first to last, as they stand in the Bible.", "A clean round is 500 points; each slip costs 100."] },
  { id: "which", title: "Which", accent: "Book?", blurb: "A well-known verse. Pick the book it comes from.", short: "Name the book a verse is from.", rounds: WHICH_ROUNDS,
    how: ["Read the verse; its reference is hidden.", "Pick the book it comes from, out of four.", `A right answer is ${WHICH_POINTS} points.`] },
  { id: "first", title: "Which came", accent: "first?", blurb: "Two moments from the Bible's story. Tap the earlier one.", short: "Tap the moment that comes first.", rounds: FIRST_ROUNDS,
    how: ["Two events from one of the timelines.", "Tap the one the Bible tells first.", `Each right answer is ${FIRST_POINTS} points.`] },
  { id: "emoji", title: "Emoji", accent: "Riddles", blurb: "A person, book, place or story told in emoji. Guess it.", short: "Guess the Bible from emoji.", rounds: EMOJI_ROUNDS,
    how: ["People, books, places and stories, mixed.", "Look for the detail that rules out similar answers.", `A right answer is ${EMOJI_POINTS}; a clue costs ${EMOJI_CLUE_COST}.`] },
  // played in BoardGame.tsx (its own screen: a board of squares, players taking turns)
  { id: "board", title: "Bible", accent: "Board", blurb: "Five categories, 100 to 500 points. Play alone or with friends.", short: "Pick a square, win its points.", rounds: 25, unit: "squares",
    how: [] },
];

/* ───────── the hub ───────── */
export function GamesHub({ open }: { open: (g: GameId) => void }) {
  const { best, plays } = useStore(gamesStore, (s) => s);
  const total = Object.values(plays).reduce((n, x) => n + (x ?? 0), 0);
  return (
    <section className="nb-start gm-hub" aria-labelledby="gm-h">
      <div className="nb-hero gm-hero">
        <img className="nb-hero-art" src="/covers/1CH.webp" alt="" aria-hidden />
        <div className="nb-hero-shade" aria-hidden />
        <span className="nb-kicker"><Gamepad2 size={13} /> Games · play on your own</span>
        <h2 id="gm-h">Learn it by <span className="serif">playing</span></h2>
        <p>Short games made from the people, verses and books you read. Every answer links back to the passage, and your best scores stay on this device.</p>
        <div className="gm-hero-stats">
          <span><b>{total}</b> games played</span>
          <span><b>{Object.values(best).filter(Boolean).length}</b> of {GAMES.length} with a best score</span>
        </div>
        <div className="nb-actions"><button className="btn primary" onClick={() => open(GAMES[total % GAMES.length].id)}>Play {GAMES[total % GAMES.length].title} {GAMES[total % GAMES.length].accent} <ArrowRight size={16} /></button></div>
      </div>
      <div className="nb-example gm-list">
        {GAMES.map((g) => (
          <button key={g.id} className="gm-card" onClick={() => open(g.id)} aria-label={`Play ${g.title} ${g.accent}`}>
            <GameArt id={g.id} />
            <span className="gm-card-tx">
              <b>{g.title} <span className="serif">{g.accent}</span></b>
              <small><span className="gm-blurb">{g.blurb}</span><span className="gm-blurb-short">{g.short}</span></small>
              <span className="gm-card-meta">{g.rounds} {g.unit ?? "rounds"}{plays[g.id] ? <> · best <b>{(best[g.id] ?? 0).toLocaleString()}</b></> : " · not played yet"}</span>
            </span>
            <span className="gm-card-go" aria-hidden><ArrowRight size={16} /></span>
          </button>
        ))}
      </div>
    </section>
  );
}

function GameArt({ id }: { id: GameId }) {
  if (id === "who") return <span className="gm-art who" aria-hidden>{["ruth", "david", "miriam"].map((p) => <img key={p} src={portrait(p)} alt="" />)}</span>;
  if (id === "verse") return <span className="gm-art verse" aria-hidden><i>In the</i><i className="on">beginning</i><i>God</i><i>created</i></span>;
  if (id === "board") return <span className="gm-art board" aria-hidden>{[100, 200, 300, 100, 200, 300].map((v, i) => <i key={i} className={i === 4 ? "on" : ""}>{v}</i>)}</span>;
  if (id === "emoji") return <span className="gm-art emoji" aria-hidden><i>🦁</i><i className="on">🙏</i><i>🪨</i></span>;
  if (id === "which") return <span className="gm-art which" aria-hidden>{["PSA", "JHN", "ISA"].map((b) => <img key={b} src={`/covers/thumb/${b}.webp`} alt="" />)}<i>?</i></span>;
  if (id === "first") return <span className="gm-art first" aria-hidden>{["creation", "red-sea"].map((p, i) => <span key={p}><img src={eventPicture(p)} alt="" /><i>{i + 1}</i></span>)}</span>;
  return <span className="gm-art books" aria-hidden>{["GEN", "EXO", "LEV", "NUM"].map((b, i) => <i key={b} style={{ height: `${70 + (i % 2) * 16}%` }}>{b}</i>)}</span>;
}

/* ───────── playing a game ───────── */
interface EmojiResponse { clue: boolean; pick: string | null }
interface GameProgress {
  seed: string;
  avoid: string[];
  round: number;
  scores: number[];
  done: { total: number; best: boolean } | null;
  response: EmojiResponse | null;
}
const EMOJI_SESSION = "bible-study.v1.emoji-session";
const freshGame = (id: GameId): GameProgress => ({
  seed: newSeed(), avoid: seenOf(id), round: 0, scores: [], done: null, response: null,
});
function restoreGame(id: GameId): GameProgress {
  if (id === "emoji") {
    try {
      const saved = JSON.parse(sessionStorage.getItem(EMOJI_SESSION) ?? "null") as GameProgress | null;
      if (saved && typeof saved.seed === "string" && Array.isArray(saved.avoid) && Array.isArray(saved.scores)
        && Number.isInteger(saved.round) && saved.round >= 0 && saved.round < EMOJI_ROUNDS) return saved;
    } catch { /* the game can also run with tab storage disabled */ }
  }
  return freshGame(id);
}

export function GamePlay({ id, back }: { id: GameId; back: () => void }) {
  const g = GAMES.find((x) => x.id === id)!;
  const [progress, setProgress] = useState(() => restoreGame(id));
  const { seed, avoid, round, scores, done, response } = progress;
  const stageRef = useRef<HTMLElement>(null);
  const resumedAnswer = useRef(id === "emoji" && !!response?.pick && !done);
  // Save the revealed answer and its score together before the player can follow its passage link.
  useLayoutEffect(() => {
    if (id === "emoji") try { sessionStorage.setItem(EMOJI_SESSION, JSON.stringify(progress)); } catch { /* optional storage */ }
  }, [id, progress]);
  useEffect(() => {
    if (!resumedAnswer.current) return;
    const frame = requestAnimationFrame(() => {
      stageRef.current?.querySelector(".gm-next")?.scrollIntoView({ block: "nearest", behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const best = useStore(gamesStore, (s) => s.best[id] ?? 0);
  const total = scores.reduce((a, b) => a + b, 0);
  const scored = (pts: number, answer?: EmojiResponse) => setProgress((run) => (
    run.round !== round || run.scores.length > round ? run : { ...run, scores: [...run.scores, pts], response: answer ?? null }
  ));
  const showClue = () => setProgress((run) => (
    run.round !== round || run.response?.pick ? run : { ...run, response: { clue: true, pick: null } }
  ));
  const next = () => {
    if (round + 1 >= g.rounds) {
      const result = { total, best: recordGame(id, total) };
      setProgress((run) => ({ ...run, done: result }));
    } else {
      setProgress((run) => ({ ...run, round: round + 1, response: null }));
    }
  };
  const again = () => setProgress(freshGame(id));
  const quit = () => {
    if (id === "emoji") try { sessionStorage.removeItem(EMOJI_SESSION); } catch { /* optional storage */ }
    back();
  };

  return (
    <section ref={stageRef} className={`nb-start gm-play gm-play-${id}`} aria-label={`${g.title} ${g.accent}`}>
      <div className="nb-hero gm-stage">
        <div className="nb-hero-shade" aria-hidden />
        {done ? (
          <div className="gm-end">
            <span className="gm-end-ic"><Trophy size={30} /></span>
            <span className="nb-kicker">{g.title} {g.accent} · finished</span>
            <h2>{done.total.toLocaleString()} <span className="serif">points</span></h2>
            <p>{done.best ? "A new best score on this device." : `Your best is ${best.toLocaleString()}.`}</p>
            <div className="nb-actions gm-end-acts">
              <button className="btn primary" onClick={again}><RotateCcw size={16} /> Play again</button>
              <button className="btn nb-ghost" onClick={quit}>All games</button>
            </div>
          </div>
        ) : id === "who" ? <WhoGame key={seed} seed={seed} avoid={avoid} round={round} onScore={scored} onNext={next} />
          : id === "verse" ? <VerseGame key={seed} seed={seed} avoid={avoid} round={round} onScore={scored} onNext={next} />
          : id === "which" ? <WhichGame key={seed} seed={seed} avoid={avoid} round={round} onScore={scored} onNext={next} />
          : id === "emoji" ? <EmojiGame key={seed} seed={seed} avoid={avoid} round={round} response={response} onClue={showClue} onScore={scored} onNext={next} />
          : id === "first" ? <FirstGame key={seed} seed={seed} avoid={avoid} round={round} onScore={scored} onNext={next} />
          : <BooksGame key={seed} seed={seed} avoid={avoid} round={round} onScore={scored} onNext={next} />}
      </div>
      <aside className="nb-example gm-side">
        <div className="gm-side-head">
          <span className="rv-eyebrow"><Gamepad2 size={13} /> Game</span>
          <h3>{g.title} <span className="serif">{g.accent}</span></h3>
        </div>
        <div className="gm-score">
          <span><b>{total.toLocaleString()}</b> points</span>
          <span><b>{best ? best.toLocaleString() : "—"}</b> best</span>
        </div>
        <ol className="gm-rounds" aria-label="Rounds">
          {Array.from({ length: g.rounds }, (_, i) => (
            <li key={i} className={i < scores.length ? (scores[i] > 0 ? "ok" : "miss") : i === round && !done ? "now" : ""} title={i < scores.length ? `${scores[i]} points` : `Round ${i + 1}`}>
              {i < scores.length ? (scores[i] > 0 ? <Check size={12} strokeWidth={3} /> : <X size={12} strokeWidth={3} />) : i + 1}
            </li>
          ))}
        </ol>
        <div className="gm-how">
          <b><Lightbulb size={14} /> How to play</b>
          <ul>{g.how.map((h) => <li key={h}>{h}</li>)}</ul>
        </div>
        <button className="rv-more gm-quit" onClick={quit}><ArrowRight size={14} className="flip" /> All games</button>
      </aside>
    </section>
  );
}

interface PlayProps { seed: string; avoid: string[]; round: number; onScore: (p: number) => void; onNext: () => void }
/** remembers what a game dealt, once, so the next game starts with something else */
function useDealt(id: GameId, keys: string[]) {
  const k = keys.join("|");
  useEffect(() => { markSeen(id, k ? k.split("|") : []); }, [id, k]);
}

/** the bar over every round: what round it is and what it's worth */
function RoundTop({ label, worth }: { label: string; worth?: ReactNode }) {
  return <div className="gm-top"><span className="nb-kicker">{label}</span>{worth && <span className="gm-worth">{worth}</span>}</div>;
}
function NextBar({ last, onNext, children }: { last: boolean; onNext: () => void; children?: ReactNode }) {
  return <div className="gm-next">{children}<button className="btn primary" onClick={onNext}>{last ? <>See your score <Trophy size={16} /></> : <>Next round <ArrowRight size={16} /></>}</button></div>;
}

/* ── Who am I? ── */
function WhoGame({ seed, avoid, round, onScore, onNext }: PlayProps) {
  const rounds = useMemo(() => whoRounds(seed, undefined, avoid), [seed, avoid]);
  useDealt("who", rounds.map((x) => x.person.id));
  const r = rounds[Math.min(round, rounds.length - 1)];
  const [seen, setSeen] = useState(1);
  const [pick, setPick] = useState<string | null>(null);
  const [scoredRound, setScoredRound] = useState(-1);
  useEffect(() => { setSeen(1); setPick(null); }, [round]);
  if (!r) return null;
  const answered = pick !== null && scoredRound === round;
  const right = pick === r.person.id;
  const choose = (id: string) => { if (answered) return; setPick(id); setScoredRound(round); onScore(id === r.person.id ? whoPoints(seen) : 0); };
  return (
    <div className="gm-body">
      <RoundTop label={`Who am I? · round ${round + 1} of ${rounds.length}`} worth={answered ? (right ? `+${whoPoints(seen)}` : "+0") : `Worth ${whoPoints(seen)}`} />
      <ol className="gm-clues">
        {r.clues.map((c, i) => (
          <li key={i} className={i < seen || answered ? "on" : ""}>
            <span className="gm-clue-n">{i + 1}</span>
            {i < seen || answered ? <span>{c}</span> : <span className="gm-locked">Clue {i + 1} — reveal it for 100 fewer points</span>}
          </li>
        ))}
      </ol>
      {!answered && seen < r.clues.length && <button className="btn sm nb-ghost gm-more" onClick={() => setSeen((n) => n + 1)}><Lightbulb size={14} /> Another clue</button>}
      <div className="gm-faces" role="group" aria-label="Who is it?">
        {r.options.map((o) => (
          <button key={o.id} disabled={answered} onClick={() => choose(o.id)}
            className={answered ? (o.id === r.person.id ? "right" : o.id === pick ? "wrong" : "dim") : ""}>
            <span className="gm-face"><img src={portrait(o.id)} alt="" />{answered && o.id === r.person.id && <Check size={14} strokeWidth={3} className="gm-mark" />}</span>
            <span>{o.name}</span>
          </button>
        ))}
      </div>
      {answered && (
        <NextBar last={round + 1 >= rounds.length} onNext={onNext}>
          <p className="gm-say">{right ? "Right — " : "It was "}<b>{r.person.name}</b>, {r.person.title.charAt(0).toLowerCase() + r.person.title.slice(1)}. <Link to={`/library/people/${r.person.id}`} className="gm-link"><UserRound size={13} /> Profile</Link></p>
        </NextBar>
      )}
    </div>
  );
}

/* ── Verse Builder ── */
// the loose pieces lie a little crooked, like scattered cards
const TILT = [-2.5, 1.5, -1, 2.5, 0.5, -2, 1, -1.5, 2, -0.5];
function VerseGame({ seed, avoid, round, onScore, onNext }: PlayProps) {
  const refs = useMemo(() => verseRounds(seed, undefined, avoid), [seed, avoid]);
  useDealt("verse", refs.map(verseKey));
  const ref = refs[Math.min(round, refs.length - 1)];
  const [tiles, setTiles] = useState<string[] | null>(null);
  const [placed, setPlaced] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [shake, setShake] = useState<number | null>(null);
  const [scoredRound, setScoredRound] = useState(-1);
  useEffect(() => {
    let live = true;
    setTiles(null); setPlaced(0); setMistakes(0);
    void getPassage(ref).then((vs) => { if (live) setTiles(tilesFor(vs.map((v) => v.text).join(" "))); });
    return () => { live = false; };
  }, [ref]);
  // the pool keeps each tile's position; a placed tile leaves a gap so nothing jumps
  const pool = useMemo(() => (tiles ? shuffled(tiles.map((t, i) => ({ t, i })), `${seed}:${round}`) : []), [tiles, seed, round]);
  const [used, setUsed] = useState<Set<number>>(new Set());
  useEffect(() => { setUsed(new Set()); }, [tiles]);
  const finished = !!tiles && placed >= tiles.length;
  useEffect(() => { if (finished && scoredRound !== round) { setScoredRound(round); onScore(versePoints(tiles!.length, mistakes)); } }, [finished]); // eslint-disable-line react-hooks/exhaustive-deps
  // long passages (Romans 8:38–39 and the like) get smaller words, so the stage keeps its height
  const long = !!tiles && tiles.join(" ").length > 170;
  const tap = (k: number, t: string) => {
    if (!tiles || finished || used.has(k)) return;
    if (isNextTile(tiles, placed, t)) { setUsed((u) => new Set(u).add(k)); setPlaced((n) => n + 1); }
    else { setMistakes((m) => m + 1); setShake(k); window.setTimeout(() => setShake(null), 420); }
  };
  const hint = () => { if (!tiles || finished) return; const k = pool.find((p) => !used.has(p.i) && p.t === tiles[placed])?.i; if (k !== undefined) { setMistakes((m) => m + 1); tap(k, tiles[placed]); } };
  return (
    <div className="gm-body">
      <RoundTop label={`Verse Builder · verse ${round + 1} of ${refs.length}`} worth={tiles ? (finished ? `+${versePoints(tiles.length, mistakes)}` : `${mistakes} ${mistakes === 1 ? "slip" : "slips"}`) : undefined} />
      <h2 className="gm-ref">{formatRef(ref)}</h2>
      {/* the verse is built from chips, like the game's picture on the hub: the newest piece is pink and tilted */}
      <div className={`gm-built gm-chips${finished ? " done" : ""}${long ? " long" : ""}`} aria-live="polite" aria-label={tiles ? tiles.slice(0, placed).join(" ") : undefined}>
        {!tiles ? <span className="gm-wait">Opening the verse…</span> : (<>
          {tiles.slice(0, placed).map((t, i) => <i key={i} className={i === placed - 1 ? "on" : ""}>{t}</i>)}
          {!finished && <span className="gm-caret" aria-hidden />}
          {!placed && !finished && <span className="gm-ph">Tap the first words of the verse</span>}
        </>)}
      </div>
      {tiles && !finished && (
        <div className={`gm-tiles${long ? " long" : ""}`} role="group" aria-label="Pieces of the verse">
          {pool.map(({ t, i }, k) => <button key={i} style={{ "--r": `${TILT[k % TILT.length]}deg` } as React.CSSProperties} className={`${used.has(i) ? "used" : ""}${shake === i ? " gm-shaking" : ""}`} disabled={used.has(i)} onClick={() => tap(i, t)}>{t}</button>)}
        </div>
      )}
      {tiles && !finished && <button className="btn sm nb-ghost gm-more" onClick={hint}><Lightbulb size={14} /> Show the next piece</button>}
      {finished && (
        <NextBar last={round + 1 >= refs.length} onNext={onNext}>
          <p className="gm-say">{mistakes ? `Built with ${mistakes} ${mistakes === 1 ? "slip" : "slips"}.` : "Perfect — not one slip."} <Link to={refToPath(ref)} className="gm-link"><BookOpen size={13} /> Read it in context</Link></p>
        </NextBar>
      )}
    </div>
  );
}

/* ── Books in Order ── */
const SPINE = [88, 100, 80, 94, 86];
function BooksGame({ seed, avoid, round, onScore, onNext }: PlayProps) {
  const rounds = useMemo(() => bookRounds(seed, undefined, avoid), [seed, avoid]);
  useDealt("books", rounds.map((x) => x.span));
  const r = rounds[Math.min(round, rounds.length - 1)];
  const [placed, setPlaced] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [shake, setShake] = useState<string | null>(null);
  const [scoredRound, setScoredRound] = useState(-1);
  useEffect(() => { setPlaced(0); setMistakes(0); }, [round]);
  const finished = placed >= r.books.length;
  useEffect(() => { if (finished && scoredRound !== round) { setScoredRound(round); onScore(bookPoints(mistakes)); } }, [finished]); // eslint-disable-line react-hooks/exhaustive-deps
  const done = new Set(r.books.slice(0, placed).map((b) => b.id));
  const tap = (id: string) => {
    if (finished || done.has(id)) return;
    if (r.books[placed].id === id) setPlaced((n) => n + 1);
    else { setMistakes((m) => m + 1); setShake(id); window.setTimeout(() => setShake(null), 420); }
  };
  return (
    <div className="gm-body">
      <RoundTop label={`Books in Order · round ${round + 1} of ${rounds.length}`} worth={finished ? `+${bookPoints(mistakes)}` : `${mistakes} ${mistakes === 1 ? "slip" : "slips"}`} />
      {/* named by where the five books really come from: "From History to Major Prophets", not just the section it started from */}
      <h2 className="gm-ref gm-ref-sm">{r.parts.length === 1
        ? <>From <span className="serif">{r.parts[0]}</span></>
        : <>From <span className="serif">{r.parts[0]}</span> to <span className="serif">{r.parts[r.parts.length - 1]}</span></>}</h2>
      {/* the order is a shelf of spines, like the game's picture: the book just placed is pink, the next gap is marked */}
      <ol className="gm-shelf" aria-label="Your order">
        {r.books.map((b, i) => (
          <li key={b.id} style={{ "--h": `${SPINE[i]}%` } as React.CSSProperties} title={i < placed ? `${b.name} · ${sectionOf(b)}` : undefined}
            className={i < placed ? (i === placed - 1 && !finished ? "on new" : "on") : i === placed && !finished ? "next" : ""}
            aria-label={i < placed ? `${i + 1}. ${b.name}` : `${i + 1}. empty`}>
            {i < placed ? <b>{b.name}</b> : i === placed && !finished ? <em>?</em> : null}
            <span className="gm-spine-n">{i + 1}</span>
          </li>
        ))}
      </ol>
      {!finished && (
        <div className="gm-books" role="group" aria-label="Books to place">
          {r.shown.map((b) => (
            <button key={b.id} disabled={done.has(b.id)} className={`${done.has(b.id) ? "used" : ""}${shake === b.id ? " gm-shaking" : ""}`} onClick={() => tap(b.id)}>
              <img src={`/covers/thumb/${b.id}.webp`} alt="" />
              <span>{b.name}</span>
            </button>
          ))}
        </div>
      )}
      {finished && (
        <NextBar last={round + 1 >= rounds.length} onNext={onNext}>
          <p className="gm-say">{mistakes ? `In order, with ${mistakes} ${mistakes === 1 ? "slip" : "slips"}.` : "Spot on — first time."} <Link to="/library" className="gm-link"><Library size={13} /> All the books</Link></p>
        </NextBar>
      )}
    </div>
  );
}

/* ── Which Book? ── */
function WhichGame({ seed, avoid, round, onScore, onNext }: PlayProps) {
  const rounds = useMemo(() => whichRounds(seed, undefined, avoid), [seed, avoid]);
  useDealt("which", rounds.map((x) => verseKey(x.ref)));
  const r = rounds[Math.min(round, rounds.length - 1)];
  const [text, setText] = useState<string | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    setText(null); setPick(null);
    void getPassage(r.ref).then((vs) => { if (live) setText(vs.map((v) => v.text).join(" ")); });
    return () => { live = false; };
  }, [r.ref]);
  const answered = pick !== null;
  const right = pick === r.book.id;
  const choose = (id: string) => { if (answered) return; setPick(id); onScore(id === r.book.id ? WHICH_POINTS : 0); };
  const long = !!text && text.length > 170;
  return (
    <div className="gm-body">
      <RoundTop label={`Which Book? · verse ${round + 1} of ${rounds.length}`} worth={answered ? (right ? `+${WHICH_POINTS}` : "+0") : `Worth ${WHICH_POINTS}`} />
      <div className={`gm-built gm-quote${long ? " long" : ""}${answered ? " done" : ""}`} aria-live="polite">
        {text ? <p className="scripture">“{text.replace(/^[“‘"\s]+|[”’"\s]+$/g, "")}”</p> : <span className="gm-wait">Opening the verse…</span>}
        <span className="gm-quote-ref"><i aria-hidden>{answered ? <Check size={12} strokeWidth={3} /> : "?"}</i>{answered ? formatRef(r.ref) : "Where is this written?"}</span>
      </div>
      <div className="gm-books gm-pick" role="group" aria-label="Which book?">
        {r.options.map((b) => (
          <button key={b.id} disabled={answered || !text} onClick={() => choose(b.id)}
            className={answered ? (b.id === r.book.id ? "right" : b.id === pick ? "wrong" : "dim") : ""}>
            <img src={`/covers/thumb/${b.id}.webp`} alt="" />
            <span>{b.name}</span>
            {answered && b.id === r.book.id && <Check size={16} strokeWidth={3} className="gm-mark" />}
          </button>
        ))}
      </div>
      {answered && (
        <NextBar last={round + 1 >= rounds.length} onNext={onNext}>
          <p className="gm-say">{right ? "Right — " : "It's "}<b>{formatRef(r.ref)}</b>, in {sectionOf(r.book)}. <Link to={refToPath(r.ref)} className="gm-link"><BookOpen size={13} /> Read it in context</Link></p>
        </NextBar>
      )}
    </div>
  );
}

/* ── Which came first? ── */
/** an event's picture: its painted event, its chapter's picture, a person in it, or its book's cover */
function eventArt(e: TLEntry): string {
  if (e.image) return eventPicture(e.image);
  const ch = chapterImage(e.ref.book, e.ref.ch);
  if (ch) return ch;
  return e.people?.[0] ? portrait(e.people[0]) : `/covers/thumb/${e.ref.book}.webp`;
}
function FirstGame({ seed, avoid, round, onScore, onNext }: PlayProps) {
  const rounds = useMemo(() => firstRounds(seed, undefined, avoid), [seed, avoid]);
  useDealt("first", rounds.flatMap((x) => x.shown.map((e) => e.who)));
  const r = rounds[Math.min(round, rounds.length - 1)];
  const [pick, setPick] = useState<string | null>(null);
  useEffect(() => { setPick(null); }, [round]);
  if (!r) return null;
  const answered = pick !== null;
  const right = pick === r.first.id;
  const choose = (id: string) => { if (answered) return; setPick(id); onScore(id === r.first.id ? FIRST_POINTS : 0); };
  return (
    <div className="gm-body">
      <RoundTop label={`Which came first? · round ${round + 1} of ${rounds.length}`} worth={answered ? (right ? `+${FIRST_POINTS}` : "+0") : `Worth ${FIRST_POINTS}`} />
      <h2 className="gm-ref gm-ref-sm">From <span className="serif">{r.timeline}</span></h2>
      <div className="gm-pair" role="group" aria-label="Which comes first?">
        {r.shown.map((e) => {
          const isFirst = e.id === r.first.id;
          return (
            <button key={e.id} disabled={answered} onClick={() => choose(e.id)}
              className={answered ? (isFirst ? "right" : e.id === pick ? "wrong" : "dim") : ""}>
              <span className="gm-pair-art"><img src={eventArt(e)} alt="" /><i className="gm-pair-n" aria-label={answered ? (isFirst ? "First" : "Later") : undefined}>{answered ? (isFirst ? 1 : 2) : "?"}</i></span>
              <span className="gm-pair-tx">
                <b>{e.who}</b>
                <small>{e.what}</small>
                {answered && <span className="gm-pair-ref">{formatRef(e.ref)}</span>}
              </span>
            </button>
          );
        })}
      </div>
      {answered && (
        <NextBar last={round + 1 >= rounds.length} onNext={onNext}>
          <p className="gm-say">{right ? "Right — " : "Not this time: "}<b>{r.first.who}</b> comes first. <Link to={refToPath(r.first.ref)} className="gm-link"><BookOpen size={13} /> Read it</Link></p>
        </NextBar>
      )}
    </div>
  );
}

/* ── Emoji Riddles ── */
const KIND_ICON: Record<RiddleKind, ReactNode> = { person: <UserRound size={13} />, book: <BookOpen size={13} />, place: <MapPin size={13} />, story: <ScrollText size={13} /> };
const HAS_PAGE = new Set(CHARACTERS.map((c) => c.id));
const LETTERS = ["A", "B", "C", "D"];
type EmojiPlayProps = Omit<PlayProps, "onScore"> & {
  response: EmojiResponse | null;
  onClue: () => void;
  onScore: (points: number, response: EmojiResponse) => void;
};
function EmojiGame({ seed, avoid, round, response, onClue, onScore, onNext }: EmojiPlayProps) {
  const rounds = useMemo(() => emojiRounds(seed, undefined, avoid), [seed, avoid]);
  useDealt("emoji", rounds.map((x) => x.riddle.id));
  const r = rounds[Math.min(round, rounds.length - 1)];
  if (!r) return null;
  const clue = response?.clue ?? false;
  const pick = response?.pick ?? null;
  const { riddle } = r;
  const answered = pick !== null, right = pick === r.answer, pts = emojiPoints(clue);
  const choose = (o: string) => { if (answered) return; onScore(o === r.answer ? pts : 0, { clue, pick: o }); };
  const parsed = parseRef(riddle.ref);
  const pic = riddle.book ? `/covers/thumb/${riddle.book}.webp` : riddle.person && HAS_PAGE.has(riddle.person) ? portrait(riddle.person) : null;
  const tiles = emojiTiles(riddle.emoji);
  return (
    <div className="gm-body">
      <RoundTop label={`Emoji Riddles · round ${round + 1} of ${rounds.length}`} worth={answered ? (right ? `+${pts}` : "+0") : `Worth ${pts}`} />
      <span className="gm-em-kind">{KIND_ICON[riddle.kind]} {KIND_LABEL[riddle.kind]}</span>
      {/* the emoji as the game's picture shows them: soft tiles, one pink and tipped */}
      <div className="gm-em" role="img" aria-label={`Emoji: ${riddle.emoji}`}>
        {tiles.map((g, i) => <i key={i} className={i === Math.min(1, tiles.length - 1) ? "on" : undefined}>{g}</i>)}
      </div>
      <div className="gm-em-hint" aria-live="polite">
        {clue || answered
          ? <p className="gm-em-clue"><Lightbulb size={14} aria-hidden /> {riddle.clue}</p>
          : <button className="btn sm nb-ghost gm-more" onClick={onClue}><Lightbulb size={14} aria-hidden /> Show a clue (−{EMOJI_CLUE_COST})</button>}
      </div>
      <div className="gm-bd-opts gm-em-opts" role="group" aria-label="Answers">
        {r.options.map((o, i) => (
          <button key={o} disabled={answered} onClick={() => choose(o)} className={answered ? (o === r.answer ? "right" : o === pick ? "wrong" : "dim") : ""}>
            <span className="gm-bd-letter">{answered && o === r.answer ? <Check size={15} strokeWidth={3} /> : LETTERS[i]}</span>
            <span className="gm-em-answer">{o}</span>
          </button>
        ))}
      </div>
      {answered && (
        <NextBar last={round + 1 >= rounds.length} onNext={onNext}>
          <p className="gm-say gm-em-say">
            {pic && <img src={pic} alt="" className={riddle.book ? "cover" : "face"} />}
            <span><span role="status">{right ? "Correct. " : "The answer is "}<b>{r.answer}</b>.</span>{" "}
              {parsed.ok && <Link to={refToPath(parsed.ref)} className="gm-link"><BookOpen size={13} /> {formatRef(parsed.ref)}</Link>}
              {riddle.person && HAS_PAGE.has(riddle.person) && <Link to={`/library/people/${riddle.person}`} className="gm-link"><UserRound size={13} /> Profile</Link>}
            </span>
          </p>
        </NextBar>
      )}
    </div>
  );
}
