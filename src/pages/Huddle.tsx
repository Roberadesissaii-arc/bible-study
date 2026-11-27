// Huddle: the live Bible quiz.
//   HuddleHome (Practice & Review → Huddle): pick a quiz and host it, or join a game with its code
//   /play            join a game: the 6-digit code and a nickname (no account needed)
//   /play/:gameId    the game: the host's screen (code, players, questions, reveal, leaderboard, podium) or a
//                    player's (answer tiles, locked in, right or wrong, rank)
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowRight, BookOpen, Check, Crown, Flame, LogOut, Play as PlayIcon, Sparkles, Timer, Trophy, Users, X } from "lucide-react";
import { UiContext } from "@/ui";
import { toast } from "@/components/Toast";
import { cloudEnabled } from "@/lib/supabase";
import { useStore } from "@/lib/store";
import { getAccount } from "@/lib/account";
import { parseRef, refToPath } from "@/lib/refs";
import { QUIZ_TEMPLATES, findQuiz, quizzesStore, type QuizSet } from "@/content/quizzes";
import { advance, answer, endGame, hostGame, huddleError, joinGame, removePlayer, useCountdown, useGame, type Game, type Player } from "@/lib/huddle";

const LETTERS = ["A", "B", "C", "D"];
const spacedPin = (p: string) => `${p.slice(0, 3)} ${p.slice(3)}`;
const lastName = () => { try { return localStorage.getItem("bible-study.huddle.name") ?? ""; } catch { return ""; } };
const keepName = (n: string) => { try { localStorage.setItem("bible-study.huddle.name", n); } catch { /* private mode */ } };
const readPath = (ref: string) => { const r = parseRef(ref); return r.ok ? refToPath(r.ref) : "/read"; };
const hostedSet = (gameId: string) => { try { return sessionStorage.getItem(`bible-study.huddle.set.${gameId}`); } catch { return null; } };

/* ───────── the join form (used on the Huddle home and on /play) ───────── */
function JoinForm({ pin0 = "", compact = false }: { pin0?: string; compact?: boolean }) {
  const nav = useNavigate();
  const [pin, setPin] = useState(pin0.replace(/\D/g, "").slice(0, 6));
  const [name, setName] = useState(lastName() || (getAccount().name ?? ""));
  const [busy, setBusy] = useState(false);
  const go = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.length !== 6) { toast("The code has 6 digits"); return; }
    if (!name.trim()) { toast("Choose a name for the game"); return; }
    setBusy(true);
    try { const id = await joinGame(pin, name.trim()); keepName(name.trim()); nav(`/play/${id}`); }
    catch (err) { toast(huddleError((err as Error).message)); }
    finally { setBusy(false); }
  };
  return (
    <form className={`hd-join-form${compact ? " compact" : ""}`} onSubmit={go}>
      <label className="hd-lbl" htmlFor="hd-pin">Game code</label>
      <input id="hd-pin" className="hd-pin-in" inputMode="numeric" autoComplete="off" placeholder="000 000" maxLength={7} value={pin.length > 3 ? spacedPin(pin) : pin}
        onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))} aria-describedby="hd-pin-hint" />
      <label className="hd-lbl" htmlFor="hd-name">Your name</label>
      <input id="hd-name" className="field hd-name-in" maxLength={24} placeholder="What should we call you?" value={name} onChange={(e) => setName(e.target.value)} autoComplete="nickname" />
      <button className="btn primary hd-join-btn" disabled={busy || !cloudEnabled}>{busy ? "Joining…" : <>Join the game <ArrowRight size={16} /></>}</button>
      <p id="hd-pin-hint" className="tiny">{cloudEnabled ? "No account needed — just the code from the host’s screen." : "Huddle needs the cloud, which isn’t set up on this site."}</p>
    </form>
  );
}

/* ───────── Practice & Review → Huddle ───────── */
export function HuddleHome({ quizId }: { quizId?: string | null }) {
  const nav = useNavigate();
  const ui = useContext(UiContext);
  const mine = useStore(quizzesStore, (s) => s.quizzes);
  const sets = useMemo(() => [...mine, ...QUIZ_TEMPLATES], [mine]);
  const [sel, setSel] = useState<string>(quizId && findQuiz(quizId) ? quizId : sets[0]?.id);
  useEffect(() => { if (quizId && findQuiz(quizId)) setSel(quizId); }, [quizId]);
  const set = sets.find((s) => s.id === sel) ?? sets[0];
  const [busy, setBusy] = useState(false);
  const host = async () => {
    if (!set) return;
    setBusy(true);
    try {
      const g = await hostGame(set);
      try { sessionStorage.setItem(`bible-study.huddle.set.${g.id}`, set.id); } catch { /* fine */ }
      nav(`/play/${g.id}`);
    } catch (e) { toast(huddleError((e as Error).message)); }
    finally { setBusy(false); }
  };
  return (
    <section className="nb-start hd-home" aria-label="Huddle live quiz">
      <div className="nb-hero hd-hero">
        <img className="nb-hero-art" src={`/covers/${set?.cover ?? "MAT"}.webp`} alt="" aria-hidden />
        <div className="nb-hero-shade" aria-hidden />
        <span className="nb-kicker"><Users size={13} /> Huddle · live quiz</span>
        <h2>Play the Bible <span className="serif">together</span></h2>
        <p>One person hosts on a big screen, everyone joins on their phone with a code. Every question comes from a passage, and quick right answers score more.</p>
        <div className="hd-picks" role="listbox" aria-label="Choose a quiz">
          {sets.map((s) => (
            <button key={s.id} role="option" aria-selected={s.id === set?.id} className={`hd-pick${s.id === set?.id ? " on" : ""}`} onClick={() => setSel(s.id)}>
              <b>{s.title}</b><small>{s.questions.length} questions{s.byGuide ? " · Study Guide" : ""}</small>
              {s.byGuide && <Sparkles size={12} className="hd-pick-ai" aria-hidden />}
            </button>
          ))}
          <button className="hd-pick ask" onClick={ui.openAsk}><b><Sparkles size={13} /> Make one with AI</b><small>Ask the Study Guide for any book or topic</small></button>
        </div>
        <div className="nb-actions">
          <button className="btn primary" onClick={() => void host()} disabled={busy || !set || !cloudEnabled}><PlayIcon size={16} /> {busy ? "Starting…" : `Host “${set?.title ?? ""}”`}</button>
          {set && <span className="hd-set-blurb">{set.blurb}</span>}
        </div>
      </div>
      <div className="nb-example hd-join">
        <div className="hd-join-card">
          <span className="nb-kicker dark"><Users size={13} /> Join a game</span>
          <h3>Got a <span className="serif">code?</span></h3>
          <JoinForm />
        </div>
      </div>
    </section>
  );
}

/* ───────── /play and /play/:gameId ───────── */
export default function Play() {
  const { gameId } = useParams();
  const [params] = useSearchParams();
  if (!gameId) {
    return (
      <div className="page hd-page">
        <div className="hd-solo">
          <span className="nb-kicker dark"><Users size={13} /> Huddle · live quiz</span>
          <h1>Join a <span className="serif">game</span></h1>
          <JoinForm pin0={params.get("pin") ?? ""} />
          <Link className="tiny hd-back" to="/practice?tab=huddle">Want to host? Go to Practice &amp; Review → Huddle</Link>
        </div>
      </div>
    );
  }
  return <GameScreen id={gameId} />;
}

function GameScreen({ id }: { id: string }) {
  const { game, players, answered, mine, me, gone } = useGame(id);
  if (gone) return <div className="page hd-page"><div className="hd-solo"><h1>This game has <span className="serif">ended</span></h1><p className="muted">It finished, or the host removed you.</p><Link className="btn primary" to="/play">Join another game</Link></div></div>;
  if (!game || !me) return <div className="page hd-page"><div className="hd-solo"><p className="muted">Joining the game…</p></div></div>;
  return <div className="page hd-page">{game.host_id === me ? <HostView game={game} players={players} answered={answered} /> : <PlayerView game={game} players={players} me={me} mine={mine} />}</div>;
}

function Tiles({ options, reveal, pick, chosen, disabled }: { options: string[]; reveal?: Game["reveal"]; pick?: (i: number) => void; chosen?: number; disabled?: boolean }) {
  const most = reveal ? Math.max(1, ...reveal.counts) : 1;
  return (
    <div className={`hd-tiles n${options.length}${reveal ? " revealed" : ""}`}>
      {options.map((o, i) => {
        const right = reveal?.answer === i;
        return (
          <button key={i} className={`hd-tile t${i}${right ? " right" : ""}${reveal && !right ? " wrong" : ""}${chosen === i ? " chosen" : ""}`} onClick={pick ? () => pick(i) : undefined} disabled={disabled || !pick} aria-label={`${LETTERS[i]}: ${o}${right ? " (correct)" : ""}`}>
            <span className="hd-letter">{right ? <Check size={18} strokeWidth={3} /> : LETTERS[i]}</span>
            <span className="hd-tile-tx">{o}</span>
            {reveal && <span className="hd-count"><i style={{ width: `${(reveal.counts[i] / most) * 100}%` }} /><b>{reveal.counts[i]}</b></span>}
          </button>
        );
      })}
    </div>
  );
}

function Ring({ left, total }: { left: number; total: number }) {
  const r = 26, c = 2 * Math.PI * r;
  return (
    <span className={`hd-ring${left <= 5 ? " low" : ""}`} role="timer" aria-label={`${left} seconds left`}>
      <svg viewBox="0 0 64 64"><circle cx="32" cy="32" r={r} className="bg" /><circle cx="32" cy="32" r={r} className="fg" style={{ strokeDasharray: c, strokeDashoffset: c * (1 - left / Math.max(1, total)) }} /></svg>
      <b>{left}</b>
    </span>
  );
}

function Board({ players, top = 5, me }: { players: Player[]; top?: number; me?: string }) {
  return (
    <ol className="hd-board">
      {players.slice(0, top).map((p, i) => (
        <li key={p.user_id} className={p.user_id === me ? "me" : ""}>
          <span className="hd-rank">{i + 1}</span><b>{p.nickname}</b>
          {p.streak >= 2 && <span className="hd-streak"><Flame size={13} /> {p.streak}</span>}
          {p.last_points > 0 && <span className="hd-plus">+{p.last_points}</span>}
          <span className="hd-score">{p.score.toLocaleString()}</span>
        </li>
      ))}
    </ol>
  );
}

function Podium({ players }: { players: Player[] }) {
  const [first, second, third] = players;
  const col = (p: Player | undefined, place: number) => p && (
    <div className={`hd-pod p${place}`}><span className="hd-pod-name">{p.nickname}</span><span className="hd-pod-score">{p.score.toLocaleString()}</span><div className="hd-pod-block">{place === 1 ? <Crown size={22} /> : place}</div></div>
  );
  return <div className="hd-podium">{col(second, 2)}{col(first, 1)}{col(third, 3)}</div>;
}

/* the host's screen */
function HostView({ game, players, answered }: { game: Game; players: Player[]; answered: number }) {
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const qKey = game.state === "question" ? `${game.id}:${game.q_index}` : null;
  const left = useCountdown(qKey, game.current?.time ?? 20);
  const step = async () => { if (busy) return; setBusy(true); try { await advance(game.id); } catch (e) { toast(huddleError((e as Error).message)); } finally { setBusy(false); } };
  // close the question when time is up or everyone has answered (once per question)
  const closed = useRef<string | null>(null);
  useEffect(() => {
    if (game.state !== "question" || !qKey || closed.current === qKey) return;
    if (left === 0 || (players.length > 0 && answered >= players.length)) { closed.current = qKey; void step(); }
  }, [left, answered, players.length, game.state, qKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const joinAt = `${window.location.host}/play`;
  const again = hostedSet(game.id);

  if (game.state === "lobby") {
    return (
      <section className="hd-stage hd-s-lobby">
        <div className="hd-stage-top"><span className="nb-kicker"><Users size={13} /> Huddle · {game.title}</span><button className="btn sm nb-ghost" onClick={() => void endGame(game.id).then(() => nav("/practice?tab=huddle"))}><X size={14} /> End</button></div>
        <div className="hd-code">
          <span className="hd-code-lbl">Join at <b>{joinAt}</b> with the code</span>
          <span className="hd-code-pin" aria-label={`Game code ${game.pin.split("").join(" ")}`}>{spacedPin(game.pin)}</span>
        </div>
        <div className="hd-lobby-foot">
          <span className="hd-count-big"><Users size={16} /> {players.length} {players.length === 1 ? "player" : "players"}</span>
          <button className="btn primary hd-start" disabled={!players.length || busy} onClick={() => void step()}><PlayIcon size={16} /> Start the quiz</button>
        </div>
        <ul className="hd-chips" aria-label="Players who have joined">
          {players.map((p) => <li key={p.user_id}><span>{p.nickname}</span><button aria-label={`Remove ${p.nickname}`} onClick={() => void removePlayer(game.id, p.user_id).catch((e) => toast(huddleError(e.message)))}><X size={12} /></button></li>)}
          {!players.length && <li className="hd-wait">Waiting for players to join…</li>}
        </ul>
      </section>
    );
  }
  if (game.state === "ended") {
    return (
      <section className="hd-stage hd-s-ended">
        <div className="hd-stage-top"><span className="nb-kicker"><Trophy size={13} /> Final results · {game.title}</span></div>
        <Podium players={players} />
        {players.length > 3 && <Board players={players.slice(3)} top={20} />}
        <div className="nb-actions hd-end-actions">
          {again && findQuiz(again) && <button className="btn primary" onClick={() => void hostGame(findQuiz(again) as QuizSet).then((g) => { try { sessionStorage.setItem(`bible-study.huddle.set.${g.id}`, again); } catch { /* fine */ } nav(`/play/${g.id}`); }).catch((e) => toast(huddleError(e.message)))}><PlayIcon size={16} /> Play again</button>}
          <Link className="btn nb-ghost" to="/practice?tab=huddle">Back to Huddle</Link>
        </div>
      </section>
    );
  }
  const q = game.current;
  return (
    <section className={`hd-stage hd-s-${game.state}`}>
      <div className="hd-stage-top">
        <span className="nb-kicker">Question {game.q_index + 1} of {game.q_count}{q?.ref ? ` · ${q.ref}` : ""}</span>
        <span className="hd-code-mini">Code <b>{spacedPin(game.pin)}</b></span>
      </div>
      {game.state === "leaderboard" ? (
        <>
          <h2 className="hd-q">Leaderboard</h2>
          <Board players={players} />
          <div className="hd-next"><button className="btn primary" disabled={busy} onClick={() => void step()}>Next question <ArrowRight size={16} /></button></div>
        </>
      ) : (
        <>
          <div className="hd-qrow">
            <h2 className="hd-q">{q?.text}</h2>
            {game.state === "question" && <Ring left={left} total={q?.time ?? 20} />}
          </div>
          {q && <Tiles options={q.options} reveal={game.state === "reveal" ? game.reveal : null} />}
          <div className="hd-next">
            {game.state === "question"
              ? <><span className="hd-answered"><b>{answered}</b> of {players.length} answered</span><button className="btn nb-ghost" disabled={busy} onClick={() => { closed.current = qKey; void step(); }}>Show the answer</button></>
              : <><span className="hd-answered">{game.reveal?.answered ?? 0} of {players.length} answered{q?.ref ? <> · <Link to={readPath(q.ref)} target="_blank" className="hd-ref"><BookOpen size={13} /> Read {q.ref}</Link></> : null}</span>
                <button className="btn primary" disabled={busy} onClick={() => void step()}>{game.q_index + 1 >= game.q_count ? <>Final results <Trophy size={16} /></> : <>Leaderboard <ArrowRight size={16} /></>}</button></>}
          </div>
        </>
      )}
    </section>
  );
}

/* a player's screen */
function PlayerView({ game, players, me, mine }: { game: Game; players: Player[]; me: string; mine: { idx: number; choice: number; correct: boolean; points: number }[] }) {
  const nav = useNavigate();
  const self = players.find((p) => p.user_id === me);
  const rank = players.findIndex((p) => p.user_id === me) + 1;
  const mineNow = mine.find((a) => a.idx === game.q_index);
  const [picked, setPicked] = useState<{ idx: number; choice: number } | null>(null);
  const chosen = mineNow?.choice ?? (picked?.idx === game.q_index ? picked.choice : undefined);
  const qKey = game.state === "question" ? `${game.id}:${game.q_index}` : null;
  const left = useCountdown(qKey, game.current?.time ?? 20);
  const send = async (i: number) => {
    setPicked({ idx: game.q_index, choice: i });
    try { await answer(game.id, game.q_index, i); } catch (e) { setPicked(null); toast(huddleError((e as Error).message)); }
  };
  const head = (
    <div className="hd-me-top">
      <span className="hd-me-name">{self?.nickname ?? "You"}</span>
      <span className="hd-me-score">{(self?.score ?? 0).toLocaleString()} pts{rank ? ` · #${rank}` : ""}</span>
      <button className="icon-btn sm hd-leave" aria-label="Leave the game" title="Leave" onClick={() => nav("/play")}><LogOut size={15} /></button>
    </div>
  );
  if (game.state === "lobby") return <section className="hd-me">{head}<div className="hd-me-msg"><span className="hd-big-check"><Check size={34} strokeWidth={3} /></span><h2>You’re <span className="serif">in!</span></h2><p>Waiting for the host to start “{game.title}”. {players.length} {players.length === 1 ? "player" : "players"} so far.</p></div></section>;
  if (game.state === "ended") return <section className="hd-me">{head}<div className="hd-me-msg"><span className="hd-big-check"><Trophy size={32} /></span><h2>You came <span className="serif">#{rank || "–"}</span></h2><p>{(self?.score ?? 0).toLocaleString()} points in “{game.title}”.</p><Podium players={players} /><Link className="btn primary" to="/play">Join another game</Link></div></section>;
  if (game.state === "leaderboard") return <section className="hd-me">{head}<div className="hd-me-msg"><h2>You’re <span className="serif">#{rank}</span></h2><p>{self?.last_points ? `+${self.last_points} last question` : "Next question coming up…"}</p><Board players={players} me={me} /></div></section>;
  const q = game.current;
  if (game.state === "reveal") {
    const right = mineNow?.correct;
    return (
      <section className="hd-me">{head}
        <div className={`hd-result ${mineNow ? (right ? "right" : "wrong") : "none"}`}>
          <span className="hd-big-check">{right ? <Check size={34} strokeWidth={3} /> : <X size={34} strokeWidth={3} />}</span>
          <h2>{mineNow ? (right ? "Correct!" : "Not this time") : "No answer"}</h2>
          <p>{right ? `+${mineNow?.points ?? 0} points${(self?.streak ?? 0) >= 2 ? ` · streak ${self?.streak}` : ""}` : `The answer was ${LETTERS[game.reveal?.answer ?? 0]}: ${q?.options[game.reveal?.answer ?? 0] ?? ""}`}</p>
          {q?.ref && <span className="hd-ref-chip"><BookOpen size={13} /> {q.ref}</span>}
        </div>
      </section>
    );
  }
  return (
    <section className="hd-me">{head}
      <div className="hd-me-q">
        <div className="hd-me-qtop"><span className="tiny">Question {game.q_index + 1} of {game.q_count}</span><span className="hd-me-timer"><Timer size={14} /> {left}s</span></div>
        <h2>{q?.text}</h2>
      </div>
      {chosen !== undefined ? (
        <div className="hd-locked"><span className={`hd-letter big t${chosen}`}>{LETTERS[chosen]}</span><h3>Locked in</h3><p>Waiting for the others…</p></div>
      ) : q && <Tiles options={q.options} pick={(i) => void send(i)} disabled={left === 0} />}
    </section>
  );
}
