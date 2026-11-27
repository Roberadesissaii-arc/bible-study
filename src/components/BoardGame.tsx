// Practice & Review → Games → Bible Board (rules and boards in src/lib/board.ts). The dark stage shows the board of
// 25 squares, or the open question; the side panel has the players (1 to 4 on one screen, taking turns), the board in
// play (a fresh ready-made one, a saved one, or a new one from the Study Guide) and Save / Share.
import { useContext, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, BookOpen, Check, Gamepad2, Link2, Plus, RotateCcw, Save, Sparkles, Trash2, Trophy, X } from "lucide-react";
import { UiContext } from "@/ui";
import { Select } from "./Select";
import { toast } from "./Toast";
import { getPassage } from "@/lib/corpus";
import { parseRef, refToPath } from "@/lib/refs";
import { useStore } from "@/lib/store";
import { gamesStore, newSeed, recordGame } from "@/lib/games";
import { BOARD_VALUES, boardsStore, dealBoard, packBoard, removeBoard, saveBoard, unpackBoard, type Board } from "@/lib/board";

const LETTERS = ["A", "B", "C", "D"];
const NEW = "__fresh__", ASK = "__ask__";
interface Player { name: string; score: number }
const key = (c: number, q: number) => `${c}:${q}`;
const turnOf = (name: string) => (name === "You" ? "Your turn" : `${name}’s turn`);
const pathOf = (ref?: string) => { const r = ref ? parseRef(ref) : null; return r?.ok ? refToPath(r.ref) : null; };

export function BoardGame({ back }: { back: () => void }) {
  const ui = useContext(UiContext);
  const [params, setParams] = useSearchParams();
  const saved = useStore(boardsStore, (s) => s.boards);
  const best = useStore(gamesStore, (s) => s.best.board ?? 0);
  const [board, setBoard] = useState<Board>(() => boardsStore.get().boards.find((b) => b.id === params.get("board")) ?? dealBoard(newSeed()));
  const [players, setPlayers] = useState<Player[]>([{ name: "You", score: 0 }]);
  const [turn, setTurn] = useState(0);
  const [used, setUsed] = useState<Record<string, boolean>>({});
  const [open, setOpen] = useState<{ c: number; q: number } | null>(null);
  const [pick, setPick] = useState<number | null>(null);
  const [quote, setQuote] = useState<string | null>(null);
  const [incoming, setIncoming] = useState<Board | null>(null);
  const [recorded, setRecorded] = useState<{ best: boolean } | null>(null);

  const start = (b: Board) => { setBoard(b); setPlayers((p) => p.map((x) => ({ ...x, score: 0 }))); setTurn(0); setUsed({}); setOpen(null); setPick(null); setRecorded(null); };
  // a board the Study Guide just made arrives as ?board=<id>
  const wanted = params.get("board");
  useEffect(() => { const b = wanted ? boardsStore.get().boards.find((x) => x.id === wanted) : undefined; if (b && b.id !== board.id) start(b); }, [wanted]); // eslint-disable-line react-hooks/exhaustive-deps
  // a shared board arrives in the address after #b=; it is read here and taken out of the address
  useEffect(() => {
    const m = window.location.hash.match(/^#b=([A-Za-z0-9_-]+)/);
    if (!m) return;
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    void unpackBoard(m[1]).then((b) => { if (b) setIncoming(b); else toast("This board link is broken or was cut short"); });
  }, []);

  const total = board.cats.length * 5, done = Object.keys(used).length;
  const finished = done >= total && !open;
  const isSaved = saved.some((b) => b.id === board.id);
  // one player: the score counts towards the best score on this device (once per board played)
  useEffect(() => { if (finished && !recorded && players.length === 1) setRecorded({ best: recordGame("board", players[0].score) }); }, [finished]); // eslint-disable-line react-hooks/exhaustive-deps

  const q = open ? board.cats[open.c].qs[open.q] : null;
  const value = open ? BOARD_VALUES[open.q] : 0;
  useEffect(() => {
    setQuote(null);
    const r = q?.quote ? parseRef(q.quote) : null;
    if (!r?.ok) return;
    let live = true;
    void getPassage(r.ref).then((vs) => { if (live) setQuote(vs.map((v) => v.text).join(" ")); });
    return () => { live = false; };
  }, [q]);

  const choose = (i: number) => {
    if (!open || !q || pick !== null) return;
    setPick(i);
    const right = i === q.answer;
    setUsed((u) => ({ ...u, [key(open.c, open.q)]: right }));
    if (right) setPlayers((p) => p.map((x, k) => (k === turn ? { ...x, score: x.score + value } : x)));
  };
  const backToBoard = () => { setOpen(null); setPick(null); setTurn((t) => (t + 1) % players.length); };
  const pickBoard = (v: string) => {
    if (v === ASK) { ui.openAsk(); toast("Ask the Study Guide: “Make a Bible Board on …”"); return; }
    if (v === NEW) { start(dealBoard(newSeed())); setParams({ tab: "games", game: "board" }); return; }
    const b = saved.find((x) => x.id === v);
    if (b) { start(b); setParams({ tab: "games", game: "board", board: b.id }); }
  };
  const save = () => { const k = saveBoard(board); setBoard(k); setParams({ tab: "games", game: "board", board: k.id }); toast("Saved to your boards on this device"); };
  const share = async () => {
    const url = `${window.location.origin}/practice?tab=games&game=board#b=${await packBoard(board)}`;
    try { await navigator.clipboard.writeText(url); toast("Link copied. Whoever opens it can play this board and add it to theirs."); }
    catch { window.prompt("Copy this link to share the board", url); }
  };
  const winners = useMemo(() => { const top = Math.max(...players.map((p) => p.score)); return players.filter((p) => p.score === top); }, [players]);

  const options = [
    { value: NEW, label: "A fresh ready-made board", hint: "Dealt new each time" },
    ...saved.map((b) => ({ value: b.id, label: b.title, hint: b.byGuide ? "By the Study Guide" : b.shared ? "Shared with you" : "Saved", group: "Your boards" })),
    { value: ASK, label: "✦ Make one with AI…" },
  ];

  return (
    <section className="nb-start gm-play gm-play-board" aria-label="Bible Board">
      <div className="nb-hero gm-stage">
        <div className="nb-hero-shade" aria-hidden />
        {incoming ? (
          <div className="gm-end gm-bd-incoming">
            <span className="gm-end-ic"><Link2 size={28} /></span>
            <span className="nb-kicker">A board shared with you</span>
            <h2>{incoming.title}</h2>
            <p>{incoming.cats.map((c) => c.name).join(" · ")}</p>
            <div className="nb-actions gm-end-acts">
              <button className="btn primary" onClick={() => { start(saveBoard(incoming)); setIncoming(null); toast("Added to your boards"); }}><Plus size={16} /> Add to my boards and play</button>
              <button className="btn nb-ghost" onClick={() => { start(incoming); setIncoming(null); }}>Just play it</button>
            </div>
          </div>
        ) : finished ? (
          <div className="gm-end">
            <span className="gm-end-ic"><Trophy size={30} /></span>
            <span className="nb-kicker">{board.title} · finished</span>
            {players.length === 1
              ? <><h2>{players[0].score.toLocaleString()} <span className="serif">points</span></h2><p>{recorded?.best ? "A new best score on this device." : `Your best is ${best.toLocaleString()}.`}</p></>
              : <><h2>{winners.map((w) => w.name).join(" & ")} <span className="serif">{winners.length > 1 ? "tie" : winners[0].name === "You" ? "win" : "wins"}</span></h2><p>{players.map((p) => `${p.name} ${p.score.toLocaleString()}`).join(" · ")}</p></>}
            <div className="nb-actions gm-end-acts">
              <button className="btn primary" onClick={() => start(board)}><RotateCcw size={16} /> Play this board again</button>
              <button className="btn nb-ghost" onClick={() => pickBoard(NEW)}>A fresh board</button>
            </div>
          </div>
        ) : open && q ? (
          <div className="gm-body">
            <div className="gm-top">
              <span className="nb-kicker">{board.cats[open.c].name} · {value}</span>
              <span className="gm-worth">{pick === null ? (players.length > 1 ? `${players[turn].name} · for ${value}` : `For ${value}`) : pick === q.answer ? `+${value}` : "+0"}</span>
            </div>
            {q.quote && <div className="gm-built gm-quote gm-bd-quote">{quote ? <p className="scripture">“{quote}”</p> : <span className="gm-wait">Opening the verse…</span>}</div>}
            <h2 className="gm-bd-q">{q.q}</h2>
            <div className={`gm-bd-opts n${q.options.length}`} role="group" aria-label="Answers">
              {q.options.map((o, i) => (
                <button key={i} disabled={pick !== null} onClick={() => choose(i)} className={pick === null ? "" : i === q.answer ? "right" : i === pick ? "wrong" : "dim"}>
                  <span className="gm-bd-letter">{pick !== null && i === q.answer ? <Check size={15} strokeWidth={3} /> : LETTERS[i]}</span>
                  <span>{o}</span>
                </button>
              ))}
            </div>
            {pick !== null && (
              <div className="gm-next">
                <p className="gm-say">{pick === q.answer ? `Right${players.length > 1 ? ` — ${value} to ${players[turn].name}` : ""}.` : <>It’s <b>{q.options[q.answer]}</b>.</>}{pathOf(q.ref ?? q.quote) && <> <Link to={pathOf(q.ref ?? q.quote)!} className="gm-link"><BookOpen size={13} /> {q.ref ?? q.quote}</Link></>}</p>
                <button className="btn primary" onClick={backToBoard}>Back to the board <ArrowRight size={16} /></button>
              </div>
            )}
          </div>
        ) : (
          <div className="gm-body">
            <div className="gm-top">
              <span className="nb-kicker">Bible Board · {board.title}</span>
              <span className="gm-worth">{players.length > 1 ? turnOf(players[turn].name) : `${total - done} squares left`}</span>
            </div>
            <div className="gm-bd-grid" role="grid" aria-label="The board">
              {board.cats.map((c, ci) => <div key={`h${ci}`} className="gm-bd-cat" role="columnheader">{c.name}</div>)}
              {BOARD_VALUES.map((v, qi) => board.cats.map((c, ci) => {
                const k = key(ci, qi), state = used[k];
                return (
                  <button key={k} role="gridcell" className={`gm-bd-sq${state === undefined ? "" : state ? " won" : " lost"}`} disabled={state !== undefined}
                    onClick={() => { setOpen({ c: ci, q: qi }); setPick(null); }} aria-label={`${c.name} for ${v}${state === undefined ? "" : state ? ", answered right" : ", missed"}`}>
                    {state === undefined ? v : state ? <Check size={16} strokeWidth={3} /> : <X size={16} strokeWidth={3} />}
                  </button>
                );
              }))}
            </div>
          </div>
        )}
      </div>
      <aside className="nb-example gm-side gm-bd-side">
        <div className="gm-side-head">
          <span className="rv-eyebrow"><Gamepad2 size={13} /> Game</span>
          <h3>Bible <span className="serif">Board</span></h3>
        </div>
        <div className="gm-bd-players" aria-label="Players">
          {players.map((p, i) => (
            <div key={i} className={`gm-bd-player${i === turn && players.length > 1 && !finished ? " now" : ""}`}>
              <input aria-label={`Player ${i + 1} name`} value={p.name} maxLength={16} onChange={(e) => setPlayers((ps) => ps.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)))} onBlur={(e) => { if (!e.target.value.trim()) setPlayers((ps) => ps.map((x, k) => (k === i ? { ...x, name: `Player ${i + 1}` } : x))); }} />
              <b>{p.score.toLocaleString()}</b>
              {players.length > 1 && <button className="gm-bd-x" onClick={() => { setPlayers((ps) => ps.filter((_, k) => k !== i)); setTurn((t) => (t >= players.length - 1 ? 0 : t)); }} aria-label={`Remove ${p.name}`}><X size={13} /></button>}
            </div>
          ))}
          {players.length < 4 && <button className="gm-bd-add" onClick={() => setPlayers((ps) => [...ps, { name: `Player ${ps.length + 1}`, score: 0 }])}><Plus size={14} /> Add a player</button>}
        </div>
        <div className="gm-bd-boards">
          <Select label="Board" value={isSaved ? board.id : NEW} onChange={pickBoard} options={options} popClassName="nf-pop" />
          <div className="gm-bd-acts">
            {!isSaved && <button className="btn sm" onClick={save}><Save size={14} /> Save</button>}
            <button className="btn sm" onClick={() => void share()}><Link2 size={14} /> Share link</button>
            {isSaved && <button className="btn sm" onClick={() => { removeBoard(board.id); toast("Removed from your boards"); }}><Trash2 size={14} /> Remove</button>}
            <button className="btn sm" onClick={() => ui.openAsk()}><Sparkles size={14} /> Make one with AI</button>
          </div>
        </div>
        <p className="tiny gm-bd-how">Pick a square, answer, and win its points. With more than one player, you take turns.</p>
        <button className="rv-more gm-quit" onClick={back}><ArrowRight size={14} className="flip" /> All games</button>
      </aside>
    </section>
  );
}
