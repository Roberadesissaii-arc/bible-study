// Huddle: the live Bible quiz.
//   HuddleHome (Practice & Review → Huddle): pick a quiz and host it, or join a game with its code
//   /play            join a game: the 6-digit code and a nickname (no account needed)
//   /play/:gameId    the game: the host's screen (code, players, questions, reveal, leaderboard, podium) or a
//                    player's (answer tiles, locked in, right or wrong, rank)
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowRight, BookOpen, Cast, Check, Copy, Crown, Flame, ListChecks, LogOut, Maximize2, Minimize2, MonitorOff, Play as PlayIcon, Radio, Shuffle, SkipForward, Sparkles, Timer, Trophy, Tv, Users, Volume2, VolumeX, X } from "lucide-react";
import { UiContext } from "@/ui";
import { Select } from "@/components/Select";
import { Dialog } from "@/components/Dialog";
import { toast, Toasts } from "@/components/Toast";
import { cloudEnabled } from "@/lib/supabase";
import { useStore } from "@/lib/store";
import { getAccount } from "@/lib/account";
import { parseRef, refToPath } from "@/lib/refs";
import { QUIZ_TEMPLATES, bookOf, findQuiz, quizCover, quizzesStore } from "@/content/quizzes";
import { bedTo, setMuted, sfx, soundsReady, useMuted } from "@/lib/huddleSound";
import { castNeedsHttps, googleCastPossible, isGoogleCastReceiver, isIos, loadCastSender, startCastReceiver, startGoogleCast, stopGoogleCast } from "@/lib/cast";
import { advance, answer, endGame, followScreens, hostGame, huddleError, joinGame, myHostedGames, pairScreen, removePlayer, unpairScreens, useCountdown, useGame, useGameScreens, useMyScreen, type Game, type Hosting, type Player } from "@/lib/huddle";

const LETTERS = ["A", "B", "C", "D"];
const ASK = "__ask_the_guide__";
// every player gets an illustrated face from the People portraits: the one they picked when joining, else their own
// if their name is one ("Ruth"), otherwise one picked from their id, so it is the same on every screen
const FACES = ["ruth", "david", "miriam", "esther", "peter", "mary", "deborah", "joseph", "moses", "hannah", "john", "andrew", "boaz", "abigail", "daniel", "rebekah", "jacob", "sarah", "elijah", "martha", "naomi", "noah", "samuel", "rahab", "gideon", "paul", "james", "thomas", "philip", "leah", "rachel", "joshua", "jonah", "isaac", "abraham", "solomon", "matthew", "nathanael", "zipporah", "elisha", "isaiah", "lazarus"];
function faceOf(p: Pick<Player, "user_id" | "nickname" | "avatar">): string {
  if (p.avatar && FACES.includes(p.avatar)) return p.avatar;
  const own = p.nickname.trim().split(/\s+/)[0]?.toLowerCase();
  if (own && FACES.includes(own)) return own;
  let h = 0;
  for (const c of p.user_id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return FACES[h % FACES.length];
}
function Face({ p, size = 32 }: { p: Pick<Player, "user_id" | "nickname" | "avatar">; size?: number }) {
  return <span className="hd-face" style={{ width: size, height: size }} aria-hidden><img src={`/people/thumb/${faceOf(p)}.webp`} alt="" loading="lazy" /></span>;
}
function MuteButton() {
  const muted = useMuted();
  if (!soundsReady()) return null;
  return <button className="btn sm nb-ghost hd-mute" aria-pressed={muted} onClick={() => setMuted(!muted)}>{muted ? <><VolumeX size={14} /> Sound off</> : <><Volume2 size={14} /> Sound on</>}</button>;
}
const spacedPin = (p: string) => `${p.slice(0, 3)} ${p.slice(3)}`;
/** the host's screen fills the whole display (the browser's own full screen); Esc or the button leaves it */
function FullScreenButton({ tv = false }: { tv?: boolean }) {
  const [on, setOn] = useState(() => !!document.fullscreenElement);
  useEffect(() => { const f = () => setOn(!!document.fullscreenElement); document.addEventListener("fullscreenchange", f); return () => document.removeEventListener("fullscreenchange", f); }, []);
  if (!document.fullscreenEnabled) return null;
  // the TV page is the whole document; the host's screen is the game area inside the app
  const toggle = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void (tv ? document.documentElement : document.querySelector(".hd-page"))?.requestFullscreen().catch(() => toast("Full screen isn’t available here")); };
  return <button className="btn sm nb-ghost hd-fs" aria-pressed={on} onClick={toggle} title={on ? "Leave full screen (Esc)" : "Full screen"}>{on ? <><Minimize2 size={14} /> Exit full screen</> : <><Maximize2 size={14} /> Full screen</>}</button>;
}
/** ends the game for everyone; once it has started, a second tap confirms */
function EndGameButton({ game, confirm }: { game: Game; confirm: boolean }) {
  const nav = useNavigate();
  const [asking, setAsking] = useState(false);
  useEffect(() => { if (!asking) return; const t = window.setTimeout(() => setAsking(false), 4000); return () => window.clearTimeout(t); }, [asking]);
  const end = () => {
    if (confirm && !asking) { setAsking(true); return; }
    if (document.fullscreenElement) void document.exitFullscreen();
    void endGame(game.id).then(() => nav("/practice?tab=huddle")).catch((e) => toast(huddleError((e as Error).message)));
  };
  return <button className={`btn sm nb-ghost hd-end${asking ? " asking" : ""}`} onClick={end}><X size={14} /> {asking ? "End for everyone?" : "End game"}</button>;
}
/** on the Huddle home: games you're still hosting (left by going to another page), to resume or end */
function HostingNow() {
  const nav = useNavigate();
  const [games, setGames] = useState<Hosting[]>([]);
  const load = () => { if (cloudEnabled) void myHostedGames().then(setGames).catch(() => setGames([])); };
  useEffect(load, []);
  if (!games.length) return null;
  const where = (g: Hosting) => g.state === "lobby" ? "In the lobby" : g.state === "leaderboard" ? `Leaderboard after question ${g.q_index + 1}` : `Question ${g.q_index + 1} of ${g.q_count}`;
  return (
    <div className="hd-hosting" role="region" aria-label="Games you're hosting">
      <span className="hd-hosting-cap"><Radio size={14} /> {games.length === 1 ? "You’re hosting a game" : `You’re hosting ${games.length} games`}</span>
      {games.map((g) => (
        <div key={g.id} className="hd-hosting-row">
          <span className="hd-hosting-tx"><b>{g.title}</b><small>{where(g)} · code {spacedPin(g.pin)}</small></span>
          <button className="btn sm primary" onClick={() => nav(`/play/${g.id}`)}><PlayIcon size={14} /> Resume</button>
          <button className="btn sm nb-ghost hd-hosting-end" onClick={() => void endGame(g.id).then(load).catch((e) => toast(huddleError((e as Error).message)))}><X size={14} /> End</button>
        </div>
      ))}
    </div>
  );
}
const lastName = () => { try { return localStorage.getItem("bible-study.huddle.name") ?? ""; } catch { return ""; } };
const keepName = (n: string) => { try { localStorage.setItem("bible-study.huddle.name", n); } catch { /* private mode */ } };
const lastFace = () => { try { const f = localStorage.getItem("bible-study.huddle.face"); return f && FACES.includes(f) ? f : null; } catch { return null; } };
const keepFace = (f: string | null) => { try { if (f) localStorage.setItem("bible-study.huddle.face", f); else localStorage.removeItem("bible-study.huddle.face"); } catch { /* private mode */ } };
const faceName = (f: string) => f.charAt(0).toUpperCase() + f.slice(1);
/** how many faces show before "+N": Auto, 12 faces and the "+N" tile make two rows of seven */
const FEW = 12;
const readPath = (ref: string) => { const r = parseRef(ref); return r.ok ? refToPath(r.ref) : "/read"; };
const hostedSet = (gameId: string) => { try { return sessionStorage.getItem(`bible-study.huddle.set.${gameId}`); } catch { return null; } };

/* ───────── the join form (used on the Huddle home and on /play) ───────── */
function JoinForm({ pin0 = "", compact = false }: { pin0?: string; compact?: boolean }) {
  const nav = useNavigate();
  const [pin, setPin] = useState(pin0.replace(/\D/g, "").slice(0, 6));
  const [name, setName] = useState(lastName() || (getAccount().name ?? ""));
  const [busy, setBusy] = useState(false);
  // the face is optional: Auto leaves it to the app (the name if it is a portrait, otherwise one from the player's id)
  const [face, setFace] = useState<string | null>(lastFace);
  const [allFaces, setAllFaces] = useState(false);
  // the picked face stays visible in the short list even when it's one of the later ones
  const few = face && FACES.indexOf(face) >= FEW ? [...FACES.slice(0, FEW - 1), face] : FACES.slice(0, FEW);
  const go = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.length !== 6) { toast("The code has 6 digits"); return; }
    if (!name.trim()) { toast("Choose a name for the game"); return; }
    setBusy(true);
    try {
      const { id, faceSaved } = await joinGame(pin, name.trim(), face);
      keepName(name.trim()); keepFace(face);
      if (face && !faceSaved) toast("You're in. Picking a face isn't switched on yet, so one was picked for you.");
      nav(`/play/${id}`);
    }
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
      <span className="hd-lbl" id="hd-face-l">Your face <small>{face ? faceName(face) : "Auto · picked for you"}</small></span>
      <div className={`hd-face-pick${allFaces ? " all" : ""}`} role="radiogroup" aria-labelledby="hd-face-l">
        <button type="button" role="radio" aria-checked={!face} className={`hd-face-auto${!face ? " on" : ""}`} onClick={() => setFace(null)} title="Pick one for me"><Shuffle size={16} /><small>Auto</small></button>
        {(allFaces ? FACES : few).map((f) => (
          <button key={f} type="button" role="radio" aria-checked={face === f} aria-label={faceName(f)} title={faceName(f)} className={face === f ? "on" : ""} onClick={() => setFace(f)}>
            <img src={`/people/thumb/${f}.webp`} alt="" loading="lazy" />
          </button>
        ))}
        {!allFaces && <button type="button" className="hd-face-more" onClick={() => setAllFaces(true)} aria-label={`Show all ${FACES.length} faces`}>+{FACES.length - FEW}</button>}
      </div>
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
    <>
    <HostingNow />
    <section className="nb-start hd-home" aria-label="Huddle live quiz">
      <div className="nb-hero hd-hero">
        <img className="nb-hero-art" src={`/covers/${set ? quizCover(set) : "MAT"}.webp`} alt="" aria-hidden />
        <div className="nb-hero-shade" aria-hidden />
        <span className="nb-kicker"><Users size={13} /> Huddle · live quiz</span>
        <h2>Play the Bible <span className="serif">together</span></h2>
        <p>One person hosts on a big screen, everyone joins on their phone with a code. Every question comes from a passage, and quick right answers score more.</p>
        {set && (
          <div className="hd-feature" aria-live="polite">
            <span className="hd-feature-tag">{set.byGuide ? <><Sparkles size={12} /> Made by the Study Guide</> : "Quiz"}</span>
            <h3>{set.title}</h3>
            <p>{set.blurb}</p>
            <div className="hd-feature-meta"><span><ListChecks size={14} /> {set.questions.length} questions</span><span><Timer size={14} /> {set.questions[0]?.time ?? 20}s each</span><span><BookOpen size={14} /> {new Set(set.questions.map((q) => q.ref.split(" ").slice(0, -1).join(" "))).size} {new Set(set.questions.map((q) => q.ref.split(" ").slice(0, -1).join(" "))).size === 1 ? "book" : "books"}</span></div>
            {set.questions[0] && <div className="hd-feature-q"><small>First question</small><span>{set.questions[0].text}</span></div>}
          </div>
        )}
        <div className="hd-home-foot">
          <button className="btn primary hd-host-btn" onClick={() => void host()} disabled={busy || !set || !cloudEnabled}><PlayIcon size={16} /> {busy ? "Starting…" : "Host this quiz"}</button>
          <div className="hd-choose">
            <Select label="Choose a quiz" value={set?.id ?? ""} align="end" gap={10} popClassName="nf-pop hd-choose-pop" className="hd-choose-btn" icon={<ListChecks size={16} aria-hidden />}
              onChange={(v) => { if (v === ASK) ui.openAsk(); else setSel(v); }}
              options={[
                ...mine.map((q) => ({ value: q.id, label: q.title, hint: `${q.questions.length} questions`, group: "Made by the Study Guide" })),
                ...QUIZ_TEMPLATES.map((q) => ({ value: q.id, label: q.title, hint: `${q.questions.length} questions`, group: "Ready-made" })),
                { value: ASK, label: "✦ Make one with AI…" },
              ]} />
          </div>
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
    </>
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
  return (
    <div className={`hd-tiles n${options.length}${reveal ? " revealed" : ""}`}>
      {options.map((o, i) => {
        const right = reveal?.answer === i;
        return (
          <button key={i} className={`hd-tile t${i}${right ? " right" : ""}${reveal && !right ? " wrong" : ""}${chosen === i ? " chosen" : ""}`} onClick={pick ? () => pick(i) : undefined} disabled={disabled || !pick} aria-label={`${LETTERS[i]}: ${o}${right ? " (correct)" : ""}`}>
            <span className="hd-letter">{right ? <Check size={18} strokeWidth={3} /> : LETTERS[i]}</span>
            <span className="hd-tile-tx">{o}</span>
          </button>
        );
      })}
    </div>
  );
}

/** how many picked each answer: one bar per option in its tile's colour, the right one marked */
function Chart({ options, reveal }: { options: string[]; reveal: NonNullable<Game["reveal"]> }) {
  const most = Math.max(1, ...reveal.counts);
  return (
    <div className="hd-chart" role="img" aria-label={options.map((o, i) => `${LETTERS[i]} ${o}: ${reveal.counts[i] ?? 0}`).join(", ")}>
      {options.map((_, i) => {
        const n = reveal.counts[i] ?? 0, right = reveal.answer === i;
        return (
          <div key={i} className={`hd-bar t${i}${right ? " right" : ""}`}>
            <span className="hd-bar-col"><b className="hd-bar-n">{n}</b><i style={{ "--h": n / most } as React.CSSProperties} /></span>
            <span className="hd-bar-key">{right ? <Check size={16} strokeWidth={3} /> : LETTERS[i]}</span>
          </div>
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
          <span className="hd-rank">{i + 1}</span><Face p={p} size={34} /><b>{p.nickname}</b>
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
    <div className={`hd-pod p${place}`}><Face p={p} size={place === 1 ? 76 : 60} /><span className="hd-pod-name">{p.nickname}</span><span className="hd-pod-score">{p.score.toLocaleString()}</span><div className="hd-pod-block">{place === 1 ? <Crown size={22} /> : place}</div></div>
  );
  return <div className="hd-podium">{col(second, 2)}{col(first, 1)}{col(third, 3)}</div>;
}

/** sounds come from the big screen: music in the lobby, a countdown bed under each question with ticks in the last
 *  five seconds. Off on a phone acting as the remote (the TV plays them). */
function useStageSounds(game: Game, left: number, on: boolean) {
  const qKey = game.state === "question" ? `${game.id}:${game.q_index}` : null;
  const rang = useRef<string | null>(null);
  useEffect(() => {
    if (!on) { bedTo(null); return; }
    bedTo(game.state === "lobby" ? "lobby" : game.state === "question" ? "countdown" : null);
    if (game.state === "reveal") sfx("reveal");
    if (game.state === "leaderboard") sfx("board");
    if (game.state === "ended") sfx("podium");
  }, [game.state, game.q_index, on]);
  useEffect(() => {
    if (!on || game.state !== "question") return;
    if (left > 0 && left <= 5) sfx("tick");
    if (left === 0 && qKey && rang.current !== qKey) { rang.current = qKey; sfx("timeup"); }
  }, [left, game.state, qKey, on]);
  useEffect(() => () => bedTo(null), []);
}
/** keeps a phone's screen awake while it is the remote (where the browser allows it) */
function useWakeLock(on: boolean) {
  useEffect(() => {
    const wl = (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock;
    if (!on || !wl) return;
    let lock: { release: () => Promise<void> } | null = null, live = true;
    const get = () => { if (document.visibilityState === "visible") void wl.request("screen").then((l) => { if (live) lock = l; else void l.release(); }).catch(() => {}); };
    get();
    document.addEventListener("visibilitychange", get);
    return () => { live = false; document.removeEventListener("visibilitychange", get); void lock?.release().catch(() => {}); };
  }, [on]);
}

/** what only the host's own screen has: the buttons that run the game */
interface Controls { busy: boolean; step: () => void; skip: () => void; playAgain?: () => void; onTv: () => void }

/** the big screen: on the host's computer (with the controls) or on a paired TV (`ctl` left out: it only shows) */
function Stage({ game, players, answered, left, ctl, cover, secs }: { game: Game; players: Player[]; answered: number; left: number; ctl?: Controls; cover?: string | null; secs?: number }) {
  const tv = !ctl;
  // a TV can't be scrolled: when someone joins, its list of players shows the newest
  const faces = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const el = faces.current;
    if (!tv || !el) return;
    el.scrollTop = el.scrollHeight;
    el.classList.toggle("hd-scrolled", el.scrollHeight > el.clientHeight + 1); // fades the top edge when names are hidden above
  }, [tv, players.length]);
  if (game.state === "lobby") {
    const copyCode = async () => { try { await navigator.clipboard.writeText(game.pin); toast("Code copied"); } catch { toast(`The code is ${spacedPin(game.pin)}`); } };
    return (
      <section className="hd-stage hd-s-lobby">
        <div className="hd-stage-top"><span className="nb-kicker"><Users size={13} /> Huddle · lobby</span><span className="hd-top-acts"><MuteButton />{ctl && <TvButton game={game} cover={cover} onDone={ctl.onTv} />}<FullScreenButton tv={tv} />{ctl && <EndGameButton game={game} confirm={players.length > 0} />}</span></div>
        <div className="hd-lobby">
          <div className="hd-lobby-quiz">
            <img src={`/covers/${cover ?? "MAT"}.webp`} alt="" aria-hidden />
            <div className="hd-lobby-quiz-tx">
              <span className="hd-feature-tag">Tonight’s quiz</span>
              <h2>{game.title}</h2>
              <p>{game.q_count} {game.q_count === 1 ? "question" : "questions"}{secs ? ` · ${secs} seconds each` : ""}</p>
            </div>
          </div>
          <div className="hd-lobby-main">
            <div className="hd-code-card">
              <span className="hd-code-cap">Game code</span>
              <div className="hd-digits" aria-label={`Game code ${game.pin.split("").join(" ")}`}>
                {game.pin.split("").map((d, i) => <span key={i} className={i === 3 ? "gap" : undefined}>{d}</span>)}
              </div>
              {ctl ? <button className="hd-copy" onClick={() => void copyCode()}><Copy size={14} /> Copy code</button>
                : <span className="hd-tv-join">Join on your phone: Practice &amp; Review → Huddle, or <b>{window.location.host}/play</b></span>}
            </div>
            <div className="hd-roster">
              <div className="hd-roster-head"><b>Players</b><span className="hd-roster-n">{players.length}</span></div>
              {players.length ? (
                <ul ref={faces} className="hd-faces" aria-label="Players who have joined">
                  {players.map((p) => (
                    <li key={p.user_id}>
                      <Face p={p} size={36} />
                      <span className="hd-face-name">{p.nickname}</span>
                      {ctl && <button className="hd-face-x" aria-label={`Remove ${p.nickname}`} onClick={() => void removePlayer(game.id, p.user_id).catch((e) => toast(huddleError(e.message)))}><X size={12} /></button>}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="hd-waiting"><span className="hd-dots" aria-hidden><i /><i /><i /></span>Waiting for players — they join from Practice &amp; Review → Huddle with the code</div>
              )}
            </div>
            {ctl ? <button className="btn primary hd-start" disabled={!players.length || ctl.busy} onClick={ctl.step}><PlayIcon size={17} /> {players.length ? `Start with ${players.length} ${players.length === 1 ? "player" : "players"}` : "Start the quiz"}</button>
              : <div className="hd-tv-wait"><Radio size={16} /> The host starts the quiz from their phone</div>}
          </div>
        </div>
      </section>
    );
  }
  if (game.state === "ended") {
    return (
      <section className="hd-stage hd-s-ended">
        <div className="hd-stage-top"><span className="nb-kicker"><Trophy size={13} /> Final results · {game.title}</span><span className="hd-top-acts"><FullScreenButton tv={tv} /></span></div>
        <Podium players={players} />
        {players.length > 3 && <Board players={players.slice(3)} top={tv ? 4 : 20} />}
        {ctl ? (
          <div className="nb-actions hd-end-actions">
            {ctl.playAgain && <button className="btn primary" onClick={ctl.playAgain}><PlayIcon size={16} /> Play again</button>}
            <Link className="btn nb-ghost" to="/practice?tab=huddle">Back to Huddle</Link>
          </div>
        ) : <div className="hd-tv-wait hd-end-actions"><Radio size={16} /> When the host plays again, the next game shows here</div>}
      </section>
    );
  }
  const q = game.current;
  const all = players.length > 0 && answered >= players.length;
  const book = q?.ref ? bookOf(q.ref) : null;
  return (
    <section className={`hd-stage hd-s-${game.state}`}>
      <div className="hd-stage-top">
        <span className="nb-kicker">Question {game.q_index + 1} of {game.q_count}{q?.ref ? ` · ${q.ref}` : ""}</span>
        <span className="hd-top-acts"><span className="hd-code-mini">Code <b>{spacedPin(game.pin)}</b></span><MuteButton />{ctl && <TvButton game={game} cover={cover} onDone={ctl.onTv} />}<FullScreenButton tv={tv} />{ctl && <EndGameButton game={game} confirm />}</span>
      </div>
      {game.state === "leaderboard" ? (
        <>
          <h2 className="hd-q">Leaderboard</h2>
          <Board players={players} />
          {ctl && <div className="hd-next"><button className="btn primary" disabled={ctl.busy} onClick={ctl.step}>Next question <ArrowRight size={16} /></button></div>}
        </>
      ) : (
        <>
          <h2 className="hd-q hd-q-main">{q?.text}</h2>
          <div className="hd-mid">
            {game.state === "question" ? (
              <>
                <div className="hd-mid-side"><Ring left={left} total={q?.time ?? 20} /><small>seconds</small></div>
                <div className="hd-mid-card">
                  {book && <img src={`/covers/${book}.webp`} alt="" aria-hidden />}
                  <span className="hd-mid-ref"><BookOpen size={14} /> {q?.ref}</span>
                </div>
                <div className={`hd-mid-side hd-mid-count${all ? " all" : ""}`}><b>{answered}</b><small>{all ? "everyone’s in" : `of ${players.length} answered`}</small></div>
              </>
            ) : game.reveal && q ? <Chart options={q.options} reveal={game.reveal} /> : null}
          </div>
          {q && <Tiles options={q.options} reveal={game.state === "reveal" ? game.reveal : null} />}
          {ctl ? (
            <div className="hd-next">
              {game.state === "question"
                ? <><span className="hd-answered">{all ? "Everyone has answered — the timer runs to the end" : "Answers stay open until the timer runs out"}</span><button className="btn nb-ghost" disabled={ctl.busy} onClick={ctl.skip}><SkipForward size={15} /> Show the answer</button></>
                : <><span className="hd-answered">{game.reveal?.answered ?? 0} of {players.length} answered{q?.ref ? <> · <Link to={readPath(q.ref)} target="_blank" className="hd-ref"><BookOpen size={13} /> Read {q.ref}</Link></> : null}</span>
                  <button className="btn primary" disabled={ctl.busy} onClick={ctl.step}>{game.q_index + 1 >= game.q_count ? <>Final results <Trophy size={16} /></> : <>Leaderboard <ArrowRight size={16} /></>}</button></>}
            </div>
          ) : game.state === "reveal" && (
            <div className="hd-next"><span className="hd-answered">{game.reveal?.answered ?? 0} of {players.length} answered{q?.ref ? ` · ${q.ref}` : ""}</span></div>
          )}
        </>
      )}
    </section>
  );
}

/* the host's screen: the stage with its controls, or, once a TV shows the game, the remote */
function HostView({ game, players, answered }: { game: Game; players: Player[]; answered: number }) {
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const screens = useGameScreens(game.id);
  const remote = screens.count > 0;
  const qKey = game.state === "question" ? `${game.id}:${game.q_index}` : null;
  const left = useCountdown(qKey, game.current?.time ?? 20);
  const step = async () => { if (busy) return; setBusy(true); try { await advance(game.id); } catch (e) { toast(huddleError((e as Error).message)); } finally { setBusy(false); } };
  // the question runs to the end of its time, even when everyone has answered (the host can still skip)
  const closed = useRef<string | null>(null);
  useEffect(() => {
    if (game.state !== "question" || !qKey || closed.current === qKey) return;
    if (left === 0) { closed.current = qKey; void step(); }
  }, [left, game.state, qKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useStageSounds(game, left, !remote);
  useWakeLock(remote);
  const again = hostedSet(game.id);
  const set = again ? findQuiz(again) : undefined;
  const playAgain = set ? () => void hostGame(set).then(async (g) => {
    try { sessionStorage.setItem(`bible-study.huddle.set.${g.id}`, set.id); } catch { /* fine */ }
    if (remote) await followScreens(game.id, g.id).catch(() => {}); // the TV moves to the new game
    nav(`/play/${g.id}`);
  }).catch((e) => toast(huddleError(e.message))) : undefined;
  const ctl: Controls = { busy, step: () => void step(), skip: () => { closed.current = qKey; void step(); }, playAgain, onTv: screens.reload };
  if (remote) return <Remote game={game} players={players} answered={answered} left={left} ctl={ctl} onStop={() => void unpairScreens(game.id).then(() => { stopCast(); screens.reload(); }).catch((e) => toast(huddleError((e as Error).message)))} />;
  return <Stage game={game} players={players} answered={answered} left={left} ctl={ctl} cover={set ? quizCover(set) : null} secs={set?.questions[0]?.time} />;
}

/* Casting (Chromecast and TVs with Google Cast built in): Chrome and Edge on a computer can show a page on a Cast device
   with the Presentation API. The browser draws /tv?cast=1 itself and sends the picture to the TV, so the TV needs no
   browser. That page (the receiver) sends its 4-letter code back over the connection and this device pairs it, so
   nobody types anything. Browsers allow this only on a secure page (https, or localhost on the computer itself). */
interface PConn { state: string; send: (s: string) => void; terminate: () => void; addEventListener: (t: "message", f: (e: { data: unknown }) => void) => void }
type PReceiver = { connectionList: Promise<{ connections: PConn[]; onconnectionavailable: ((e: { connection: PConn }) => void) | null }> };
let castConn: PConn | null = null;
let castPaired = "";
const canCast = () => window.isSecureContext && "PresentationRequest" in window;
const castReceiver = (): PReceiver | null => (navigator as Navigator & { presentation?: { receiver?: PReceiver | null } }).presentation?.receiver ?? null;
async function startCast(onCode: (code: string) => void) {
  const Req = (window as unknown as { PresentationRequest: new (urls: string[]) => { start: () => Promise<PConn> } }).PresentationRequest;
  const conn = await new Req([`${window.location.origin}/tv?cast=1`]).start(); // the browser asks which TV
  try { castConn?.terminate(); } catch { /* already gone */ }
  castConn = conn; castPaired = "";
  conn.addEventListener("message", (e) => {
    try {
      const m = JSON.parse(String(e.data)) as { code?: unknown };
      if (typeof m.code === "string" && /^[A-Z]{4}$/.test(m.code)) onCode(m.code); // onCode pairs each code once
    } catch { /* not ours */ }
  });
}
/** stops casting (Show it here instead), whichever way it was cast */
function stopCast() { try { castConn?.terminate(); } catch { /* already gone */ } castConn = null; castPaired = ""; stopGoogleCast(); }

/** "Show on TV": cast it, or type the 4 letters a TV's browser shows at /tv */
function TvButton({ game, cover, onDone }: { game: Game; cover?: string | null; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(:|$)/.test(window.location.host);
  // on the https dev server (for phones that cast), a TV's browser uses the plain dev server, which has no certificate warning
  const tvHost = import.meta.env.MODE === "https" ? `${window.location.hostname}:5173` : window.location.host;
  // Google Cast (our receiver app runs on the Chromecast itself) where it's set up, else the browser's own casting
  const google = googleCastPossible();
  const cast = google || canCast();
  useEffect(() => { if (open && google) void loadCastSender(); }, [open, google]); // ready before the tap
  const pair = async (c: string) => {
    setBusy(true);
    try { await pairScreen(game.id, c, cover); setOpen(false); setCode(""); toast("The game is on the TV — this screen is now the remote"); onDone(); }
    catch (err) { castPaired = ""; toast(huddleError((err as Error).message)); }
    finally { setBusy(false); }
  };
  const go = (e: React.FormEvent) => { e.preventDefault(); if (code.length !== 4) { toast("The TV shows 4 letters"); return; } void pair(code); };
  const onCode = (c: string) => { if (c !== castPaired) { castPaired = c; void pair(c); } };
  const castNow = async () => {
    if (google && await loadCastSender()) {
      try { await startGoogleCast(onCode); return; }
      catch (e) { if (/cancel/i.test(String((e as Error)?.message ?? e))) return; if (!canCast()) { toast("Couldn’t start Huddle on the Chromecast. Is it on the same Wi-Fi?"); return; } }
    }
    await startCast(onCode).catch((e: Error) => { if (e?.name !== "AbortError" && e?.name !== "NotAllowedError") toast("Couldn’t reach a TV to cast to. Is it on the same Wi-Fi?"); });
  };
  return (
    <>
      <button className="btn sm nb-ghost hd-tv-btn" onClick={() => setOpen(true)}><Tv size={14} /> Show on TV</button>
      {open && (
        <Dialog title="Show the game on a TV" center onClose={() => setOpen(false)}>
          <form className="hd-pair" onSubmit={go}>
            {cast && (
              <div className="hd-pair-way cast">
                <b><Cast size={15} /> Chromecast, or a TV with Google Cast</b>
                <button type="button" className="btn primary hd-join-btn hd-cast-btn" onClick={() => void castNow()} disabled={busy}><Cast size={16} /> Cast to a TV</button>
                <small>Pick the TV; it connects by itself. Keep this tab open while you play.</small>
              </div>
            )}
            <div className="hd-pair-way">
              <b><Tv size={15} /> A TV with a web browser</b>
              <span>Open <b className="hd-pair-url">{tvHost}/tv</b> in the TV’s browser{local && <small> (use this computer’s network address instead of “localhost”, so the TV can reach it)</small>}.</span>
            </div>
            {!cast && (
              <div className="hd-pair-way">
                <b><Cast size={15} /> Chromecast, or a TV without a browser</b>
                {castNeedsHttps() && <span className="hd-pair-tip">To cast straight from this phone, host the game from <b className="hd-pair-url">https://{window.location.hostname}:5443</b> (the secure address) in Chrome.</span>}
                {isIos() && <span className="hd-pair-tip">An iPhone can’t cast to a Chromecast from a web page; use a computer, or AirPlay to an Apple TV or AirPlay TV.</span>}
                <span>On a computer, open <b className="hd-pair-url">{tvHost}/tv</b> in Chrome or Edge and cast the tab to the TV (Chrome: ⋮ → Cast…; Edge: ⋯ → More tools → Cast media to device). Or open it on a spare phone or tablet and mirror its screen (Google Home → Cast my screen, or AirPlay Screen Mirroring).</span>
              </div>
            )}
            <label className="hd-lbl" htmlFor="hd-tv-code">Then type the 4 letters the TV shows</label>
            <input id="hd-tv-code" className="hd-pin-in hd-pair-in" autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="ABCD" maxLength={4} value={code} data-autofocus={cast ? undefined : true}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4))} />
            <button className="btn hd-join-btn hd-pair-go" disabled={busy || code.length !== 4}>{busy ? "Connecting…" : <><Tv size={16} /> Show on the TV</>}</button>
            <p className="tiny">The TV shows the questions, the timer and the results; this screen becomes the remote. The TV never sees the answers before they are revealed.</p>
          </form>
        </Dialog>
      )}
    </>
  );
}

/* the host's phone while a TV shows the game: big buttons to run it */
function Remote({ game, players, answered, left, ctl, onStop }: { game: Game; players: Player[]; answered: number; left: number; ctl: Controls; onStop: () => void }) {
  const q = game.current;
  const all = players.length > 0 && answered >= players.length;
  const last = game.q_index + 1 >= game.q_count;
  let body: React.ReactNode, action: React.ReactNode;
  if (game.state === "lobby") {
    body = (
      <>
        <span className="hd-rm-cap">Players join with the code</span>
        <span className="hd-rm-pin">{spacedPin(game.pin)}</span>
        <div className="hd-roster hd-rm-roster">
          <div className="hd-roster-head"><b>Players</b><span className="hd-roster-n">{players.length}</span></div>
          {players.length ? (
            <ul className="hd-faces" aria-label="Players who have joined">
              {players.map((p) => (
                <li key={p.user_id}><Face p={p} size={32} /><span className="hd-face-name">{p.nickname}</span>
                  <button className="hd-face-x" aria-label={`Remove ${p.nickname}`} onClick={() => void removePlayer(game.id, p.user_id).catch((e) => toast(huddleError(e.message)))}><X size={12} /></button></li>
              ))}
            </ul>
          ) : <div className="hd-waiting"><span className="hd-dots" aria-hidden><i /><i /><i /></span>Waiting for players</div>}
        </div>
      </>
    );
    action = <button className="btn primary hd-rm-go" disabled={!players.length || ctl.busy} onClick={ctl.step}><PlayIcon size={18} /> {players.length ? `Start with ${players.length} ${players.length === 1 ? "player" : "players"}` : "Start the quiz"}</button>;
  } else if (game.state === "question") {
    body = (
      <>
        <span className="hd-rm-cap">Question {game.q_index + 1} of {game.q_count}{q?.ref ? ` · ${q.ref}` : ""}</span>
        <h2 className="hd-rm-q">{q?.text}</h2>
        <div className="hd-rm-stats">
          <div><Ring left={left} total={q?.time ?? 20} /><small>seconds</small></div>
          <div className={`hd-mid-count${all ? " all" : ""}`}><b>{answered}</b><small>{all ? "everyone’s in" : `of ${players.length} answered`}</small></div>
        </div>
      </>
    );
    action = <button className="btn primary hd-rm-go" disabled={ctl.busy} onClick={ctl.skip}><SkipForward size={18} /> Show the answer</button>;
  } else if (game.state === "reveal") {
    const a = game.reveal?.answer ?? 0;
    body = (
      <>
        <span className="hd-rm-cap">Question {game.q_index + 1} of {game.q_count} · the answer</span>
        <h2 className="hd-rm-q">{q?.text}</h2>
        {q && <div className={`hd-rm-answer t${a}`}><span className="hd-letter"><Check size={18} strokeWidth={3} /></span><span>{LETTERS[a]}: {q.options[a]}</span></div>}
        <p className="hd-rm-note">{game.reveal?.answered ?? 0} of {players.length} answered · {game.reveal?.counts[a] ?? 0} got it right</p>
      </>
    );
    action = <button className="btn primary hd-rm-go" disabled={ctl.busy} onClick={ctl.step}>{last ? <>Final results <Trophy size={18} /></> : <>Leaderboard <ArrowRight size={18} /></>}</button>;
  } else if (game.state === "leaderboard") {
    body = <><span className="hd-rm-cap">Leaderboard after question {game.q_index + 1}</span><Board players={players} top={3} /></>;
    action = <button className="btn primary hd-rm-go" disabled={ctl.busy} onClick={ctl.step}>Next question <ArrowRight size={18} /></button>;
  } else {
    body = <><span className="hd-rm-cap">Final results are on the TV</span><Board players={players} top={3} /></>;
    action = (
      <div className="hd-rm-end">
        {ctl.playAgain && <button className="btn primary hd-rm-go" onClick={ctl.playAgain}><PlayIcon size={18} /> Play again on the TV</button>}
        <Link className="btn nb-ghost" to="/practice?tab=huddle">Back to Huddle</Link>
      </div>
    );
  }
  return (
    <section className={`hd-remote hd-s-${game.state}`}>
      <div className="hd-rm-top">
        <span className="nb-kicker"><Radio size={13} /> Remote · {game.title}</span>
        <span className="hd-rm-live"><i aria-hidden /> On the TV</span>
      </div>
      <div className="hd-rm-body">{body}</div>
      <div className="hd-rm-foot">
        {action}
        <div className="hd-rm-tools">
          <button className="btn sm nb-ghost" onClick={onStop}><MonitorOff size={14} /> Show it here instead</button>
          {game.state !== "ended" && <EndGameButton game={game} confirm={game.state !== "lobby" || players.length > 0} />}
        </div>
      </div>
    </section>
  );
}

/* ───────── /tv: the TV's own page (outside the app's frame) ───────── */
export function TvPage() {
  const { screen, error, renew } = useMyScreen();
  const [sound, setSound] = useState(false);
  const turnOn = () => { setMuted(false); setSound(true); };
  // cast from a computer (the Presentation API): send the code to the computer that cast this page, until it pairs
  // (sent again every 2 s, so it doesn't matter who is ready first). Nobody can press anything on a cast TV.
  const receiver = castReceiver();
  const googleRx = isGoogleCastReceiver(); // our Cast receiver app, running on the Chromecast itself
  const code = screen && !screen.game_id ? screen.code : null;
  useEffect(() => { if (googleRx) void startCastReceiver(); }, [googleRx]); // the Chromecast keeps the page open once started
  useEffect(() => {
    if (!googleRx || !code) return;
    let live = true;
    const send = () => void startCastReceiver().then((tell) => { if (live) tell?.({ code }); });
    send();
    const t = window.setInterval(send, 2000);
    return () => { live = false; window.clearInterval(t); };
  }, [googleRx, code]);
  useEffect(() => {
    if (!receiver || !code) return;
    let conns: PConn[] = [];
    const send = () => conns.forEach((c) => { try { if (c.state === "connected") c.send(JSON.stringify({ code })); } catch { /* closed */ } });
    void receiver.connectionList.then((list) => {
      conns = [...list.connections];
      list.onconnectionavailable = (e) => { conns.push(e.connection); send(); };
      send();
    });
    const t = window.setInterval(send, 2000);
    return () => window.clearInterval(t);
  }, [receiver, code]);
  return (
    <div className="hd-tv">
      {screen?.game_id ? <TvGame key={screen.game_id} gameId={screen.game_id} cover={screen.cover} onGone={renew} />
        : (
          <section className="hd-tv-pair">
            <span className="nb-kicker"><Tv size={16} /> Huddle on the TV</span>
            {error ? (
              <><h1>Can’t show a game <span className="serif">yet</span></h1><p>{huddleError(error)}</p><button className="btn primary hd-tv-ok" onClick={renew} autoFocus>Try again</button></>
            ) : (
              <>
                <h1>Show Huddle <span className="serif">on this TV</span></h1>
                <div className="hd-tv-code" aria-label={screen ? `Code ${screen.code.split("").join(" ")}` : "Getting a code"}>
                  {(screen?.code ?? "····").split("").map((ch, i) => <span key={i}>{ch}</span>)}
                </div>
                {receiver || googleRx ? <p className="hd-tv-cast">Connecting to the {googleRx ? "phone or computer" : "computer"} that cast this…</p> : (
                  <>
                    <ol className="hd-tv-steps">
                      <li><b>1</b> On your phone, host a quiz: Practice &amp; Review → Huddle</li>
                      <li><b>2</b> Tap <em><Tv size={18} /> Show on TV</em> and type these 4 letters</li>
                    </ol>
                    <div className="hd-tv-acts">
                      {soundsReady() && <button className={`btn hd-tv-ok${sound ? "" : " primary"}`} onClick={turnOn} autoFocus aria-pressed={sound}>{sound ? <><Volume2 size={18} /> Sound is on</> : <><Volume2 size={18} /> Press OK to turn the sound on</>}</button>}
                      <FullScreenButton tv />
                    </div>
                  </>
                )}
              </>
            )}
          </section>
        )}
      <Toasts />
    </div>
  );
}
function TvGame({ gameId, cover, onGone }: { gameId: string; cover: string | null; onGone: () => void }) {
  const { game, players, answered, gone } = useGame(gameId, true);
  const qKey = game?.state === "question" ? `${game.id}:${game.q_index}` : null;
  const left = useCountdown(qKey, game?.current?.time ?? 20);
  if (gone) return <section className="hd-tv-pair"><p>This game isn’t on the TV any more.</p><button className="btn primary hd-tv-ok" onClick={onGone} autoFocus>Show another game</button></section>;
  if (!game) return <section className="hd-tv-pair"><p>Loading the game…</p></section>;
  return <TvStage game={game} players={players} answered={answered} left={left} cover={cover} />;
}
function TvStage({ game, players, answered, left, cover }: { game: Game; players: Player[]; answered: number; left: number; cover: string | null }) {
  useStageSounds(game, left, true);
  return <Stage game={game} players={players} answered={answered} left={left} cover={cover} />;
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
  const result = game.state === "reveal" && mineNow ? (mineNow.correct ? "correct" : "wrong") : null;
  useEffect(() => { if (result) sfx(result); }, [result, game.q_index]);
  const head = (
    <div className="hd-me-top">
      {self && <Face p={self} size={30} />}<span className="hd-me-name">{self?.nickname ?? "You"}</span>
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
