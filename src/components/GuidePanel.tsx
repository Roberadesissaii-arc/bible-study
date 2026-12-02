// The Study Guide panel, built like LIMN's Limn AI panel: a frosted panel you can drag anywhere (double-click to dock),
// a living orb, one "Reasoning…" block per answer (thoughts and steps on a timeline, collapsing to "Done reasoning."),
// reply bubbles with a typing caret, suggested next steps, a pen to circle things on screen and a paperclip for files.
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, ArrowUp, ArrowUpRight, BookOpen, Check, ChevronDown, FileText, GitFork, Loader2, Map as MapIcon, PanelRight, Paperclip, PenLine, RotateCcw, Sparkles, Square, TriangleAlert, Users, X } from "lucide-react";
import { AiOrb } from "./AiOrb";
import { BlockView, Prose } from "./GuideBlocks";
import { ink } from "./UserInk";
import { readAttachment, type Attachment } from "./attach";
import { familyName } from "@/content/family";
import { getCharacter } from "@/content/characters";
import { LIMITS, type WireMessage } from "@/lib/guide/spec";
import { RUNNABLE, runTool, type Block } from "@/lib/guide/run";
import { splitTextCalls } from "@/lib/guide/textCalls";
import { NarrateButton } from "./Narrate";
import { track } from "@/lib/usage";
import { apiFetch, canUsePaid, needAccount } from "@/lib/account";
import { interpretLocal, LOCAL_HELP } from "@/lib/guide/local";
import { pageState } from "@/lib/guide/page";
import { introFor } from "@/lib/guide/intro";
import { formatRef } from "@/lib/refs";
import { decide } from "@/lib/guide/policy";
import { activeStudy, studioStore } from "@/lib/studio";

type Step = { type: "step"; text: string; ok: boolean | null };
type ProcPart = { type: "reasoning"; text: string } | Step;
type Item =
  | { id: number; kind: "user"; text: string; circled?: boolean; att?: Attachment }
  | { id: number; kind: "assistant"; text: string; live: boolean }
  | { id: number; kind: "process"; parts: ProcPart[]; running: boolean }
  | { id: number; kind: "block"; block: Block }
  | { id: number; kind: "chips"; title: string; chips: string[] }
  | { id: number; kind: "note" | "error"; text: string }
  | { id: number; kind: "confirm"; text: string; state: "ask" | "yes" | "no" };
type NoId<T> = T extends unknown ? Omit<T, "id"> : never;

// the conversation survives closing and reopening the panel (not saved to disk)
const memory: { items: Item[]; wire: WireMessage[]; ai: "unknown" | "on" | "off" } = { items: [], wire: [], ai: "unknown" };
const TIP_ICONS = [<GitFork key="a" size={17} />, <BookOpen key="b" size={17} />, <Users key="c" size={17} />, <MapIcon key="d" size={17} />, <Sparkles key="e" size={17} />];

/* ── where the panel sits when it has been dragged (as in LIMN) ── */
const POS_KEY = "bible.guide.position";
function clampPos(p: { x: number; y: number; h: number }) {
  const vw = window.innerWidth, vh = window.innerHeight, w = Math.min(430, vw - 16), h = Math.max(320, Math.min(p.h, vh - 16));
  return { x: Math.max(8, Math.min(vw - w - 8, p.x)), y: Math.max(8, Math.min(vh - h - 8, p.y)), h };
}
/** the <suggest>a|b|c</suggest> line at the end of a reply, split off (and any tool call written out as text) */
export function splitSuggest(raw: string): { body: string; suggestions: string[] } {
  const t = splitTextCalls(raw).body;
  // any case: the model sometimes writes <Suggest> or <SUGGEST>
  const m = t.match(/<suggest>([\s\S]*?)(?:<\/suggest>|$)/i);
  return { body: t.replace(/<suggest>[\s\S]*?(?:<\/suggest>|$)/gi, "").trim(), suggestions: m ? m[1].split("|").map((s) => s.trim()).filter(Boolean).slice(0, 3) : [] };
}

export function GuidePanel({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const pathRef = useRef(pathname);
  useEffect(() => { pathRef.current = pathname; }, [pathname]);
  const [items, setItems] = useState<Item[]>(memory.items);
  const [ai, setAi] = useState(memory.ai);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState("");
  useEffect(() => { memory.items = items; }, [items]);
  useEffect(() => { memory.ai = ai; }, [ai]);

  /* ── the user's pen and attachments ── */
  const [inking, setInking] = useState(false);
  const [att, setAtt] = useState<Attachment | null>(null);
  const [attBusy, setAttBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => { const on = (e: Event) => setInking(!!(e as CustomEvent).detail); window.addEventListener("bible:ink", on); return () => window.removeEventListener("bible:ink", on); }, []);
  const pickFile = async (file: File | undefined) => {
    if (!file) return;
    setAttBusy(true);
    try { setAtt(await readAttachment(file)); } catch (e) { push({ kind: "error", text: (e as Error).message || "I couldn't read that file." }); }
    finally { setAttBusy(false); if (fileRef.current) fileRef.current.value = ""; setTimeout(() => inputRef.current?.focus(), 50); }
  };

  /* ── a panel you can move: drag the header anywhere on a tablet or desktop; double-click it to dock again ── */
  const panelRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number; h: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 640px)"), on = () => setWide(mq.matches);
    on(); mq.addEventListener("change", on);
    try { const v = JSON.parse(localStorage.getItem(POS_KEY) ?? "null"); if (v && typeof v.x === "number" && typeof v.y === "number" && typeof v.h === "number") setPos(clampPos(v)); } catch { /* storage blocked */ }
    const fit = () => setPos((p) => (p ? clampPos(p) : p));
    window.addEventListener("resize", fit);
    return () => { mq.removeEventListener("change", on); window.removeEventListener("resize", fit); };
  }, []);
  const startDrag = (e: React.PointerEvent) => {
    if (!wide || e.button !== 0 || (e.target as Element).closest("button")) return;
    const r = panelRef.current?.getBoundingClientRect(); if (!r) return;
    e.preventDefault(); setDragging(true);
    const grab = { x: e.clientX - r.left, y: e.clientY - r.top }, last = { x: r.left, y: r.top, h: r.height };
    const move = (ev: PointerEvent) => { Object.assign(last, clampPos({ x: ev.clientX - grab.x, y: ev.clientY - grab.y, h: last.h })); setPos({ ...last }); };
    const up = () => {
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); setDragging(false);
      try { localStorage.setItem(POS_KEY, JSON.stringify(last)); } catch { /* storage blocked */ }
    };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  };
  const dock = () => { setPos(null); try { localStorage.removeItem(POS_KEY); } catch { /* storage blocked */ } };
  const floating = wide && pos !== null;

  const abort = useRef<AbortController | null>(null);
  const moved = useRef(false);
  const staleShown = useRef(false);
  const seq = useRef(Math.max(0, ...memory.items.map((x) => x.id)));
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  /** follow the reply only while the reader is at the bottom; jump, don't animate, so long answers don't shake */
  const pinned = useRef(true);
  useEffect(() => {
    const el = listRef.current; if (!el || !pinned.current) return;
    const id = requestAnimationFrame(() => { el.scrollTop = el.scrollHeight; });
    return () => cancelAnimationFrame(id);
  }, [items, busy]);
  useEffect(() => { setTimeout(() => inputRef.current?.focus(), 60); }, []);
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape" && !inking) onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose, inking]);

  const intro = introFor(pathname);
  const push = (it: NoId<Item>) => setItems((xs) => [...xs, { ...it, id: ++seq.current } as Item]);
  /* ── one "process" block per answer: reasoning + steps ── */
  const procId = useRef<number | null>(null);
  const editProc = (f: (parts: ProcPart[]) => ProcPart[]) => {
    if (procId.current === null) { const nid = (procId.current = ++seq.current); setItems((xs) => [...xs, { id: nid, kind: "process", parts: [], running: true }]); }
    const id = procId.current;
    setItems((xs) => xs.map((x) => (x.id === id && x.kind === "process" ? { ...x, parts: f(x.parts) } : x)));
  };
  const addReasoning = (delta: string) => editProc((ps) => { const last = ps.at(-1); return last?.type === "reasoning" ? [...ps.slice(0, -1), { ...last, text: last.text + delta }] : [...ps, { type: "reasoning", text: delta.replace(/^\s+/, "") }]; });
  const endProc = () => { const id = procId.current; procId.current = null; if (id !== null) setItems((xs) => xs.map((x) => (x.id === id && x.kind === "process" ? { ...x, running: false } : x))); };
  /* ── the reply bubble being written ── */
  const liveId = useRef<number | null>(null);
  const addText = (delta: string) => {
    if (liveId.current === null) { const nid = (liveId.current = ++seq.current); setItems((xs) => [...xs, { id: nid, kind: "assistant", text: "", live: true }]); }
    const id = liveId.current;
    setItems((xs) => xs.map((x) => (x.id === id && x.kind === "assistant" ? { ...x, text: x.text + delta } : x)));
  };
  const endText = () => { const id = liveId.current; liveId.current = null; if (id !== null) setItems((xs) => xs.flatMap((x) => (x.id === id && x.kind === "assistant" ? (splitSuggest(x.text).body ? [{ ...x, live: false }] : []) : [x]))); };

  const ctx = { navigate: (to: string) => { navigate(to); moved.current = true; } };
  /** what the person typed this turn: the only text that can ask for something to be saved (policy.ts, F12) */
  const userText = useRef("");
  const answers = useRef(new Map<number, (yes: boolean) => void>());
  /** ask the person before an action they didn't ask for (or one that spends or touches a shared study) */
  const askUser = (text: string) => new Promise<boolean>((resolve) => {
    const id = ++seq.current;
    answers.current.set(id, resolve);
    setItems((xs) => [...xs, { id, kind: "confirm", text, state: "ask" }]);
  });
  const answer = (id: number, yes: boolean) => {
    const r = answers.current.get(id); answers.current.delete(id);
    setItems((xs) => xs.map((x) => (x.id === id && x.kind === "confirm" ? { ...x, state: yes ? "yes" : "no" } : x)));
    r?.(yes);
  };
  const dropQuestions = () => { for (const [id, r] of answers.current) { answers.current.delete(id); r(false); } };
  /** run one action: a step on the timeline, then any picture it produced below the process */
  const act = async (name: string, args: string) => {
    endText();
    // F12: an action policy decides, not the text on the page
    const sharedTarget = location.pathname.startsWith("/studio") && !!activeStudy(studioStore.get())?.shared;
    const d = decide(name, args, { userText: userText.current, sharedTarget });
    if (d.action === "deny") return { ok: false, label: "Not available", result: d.reason, block: undefined };
    if (d.action === "confirm") {
      endProc();
      const yes = await askUser(d.summary);
      if (!yes) return { ok: false, label: "You said no", result: "The user declined this action. Do not try it again or another way; carry on with what they asked.", block: undefined };
    }
    const sid = ++seq.current;
    editProc((ps) => [...ps, { type: "step", text: "Working…", ok: null }]);
    const out = await runTool(name, args, ctx).catch(() => ({ ok: false, label: "That action failed", result: "The action failed.", block: undefined }));
    editProc((ps) => { const i = ps.map((p) => p.type === "step" && p.ok === null).lastIndexOf(true); if (i < 0) return ps; const n = [...ps]; n[i] = { type: "step", text: out.label, ok: out.ok }; return n; });
    if (out.block) push({ kind: "block", block: out.block });
    void sid;
    return out;
  };

  /** what the model should know about where the user is */
  const context = (circled: string | null) => `\n\n<page>${pathRef.current}</page>\n<state>\n${pageState()}\n</state>${circled ? `\n<circled>${circled}</circled>` : ""}`;

  const runLocal = async (q: string) => {
    const { calls, reply } = interpretLocal(q);
    for (const c of calls) await act(c.name, JSON.stringify(c.args));
    endProc();
    if (reply || !calls.length) addText(reply ?? LOCAL_HELP);
    endText();
  };

  const send = async (raw: string) => {
    const q = raw.trim();
    const circled = ink.has() ? ink.describe() : null;
    if ((!q && !att && !circled) || busy) return;
    // the AI guide needs an account (so usage can be tracked); guests are asked to create a free one
    if (!canUsePaid()) { needAccount("guide"); return; }
    void track("guide_question", { page: pathRef.current.split("/")[1] || "home", circled: !!circled, attachment: !!att });
    const question = q || (circled ? "What is this?" : "Please read this.");
    const file = att;
    setText(""); setAtt(null);
    if (inking) ink.set(false, true);
    if (inputRef.current) inputRef.current.style.height = "auto";
    pinned.current = true;
    moved.current = false;
    setItems((xs) => xs.filter((x) => x.kind !== "chips"));
    push({ kind: "user", text: question, circled: !!circled, att: file ?? undefined });
    userText.current = question;
    setBusy(true);
    const ctl = new AbortController(); abort.current = ctl;
    let lastReply = "";
    try {
      if (ai === "off") { await runLocal(question); return; }
      const attached = file ? `\n<attached name="${file.name}">\n${file.text ?? ""}\n</attached>` : "";
      memory.wire = [...memory.wire, { role: "user" as const, content: question + attached + context(circled) }].slice(-LIMITS.messages + 6);
      while (memory.wire[0] && memory.wire[0].role !== "user") memory.wire.shift();
      for (let round = 0; round < LIMITS.rounds; round++) {
        const res = await apiFetch("/api/guide", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: memory.wire, page: pathRef.current, tools: RUNNABLE }), signal: ctl.signal }).catch((e) => { if ((e as Error).name === "AbortError") throw e; return null; });
        if (!res || !res.ok || !res.body) {
          const err = res ? (await res.json().catch(() => ({}))) as { error?: string } : { error: "offline" };
          if (err.error === "account_required" || err.error === "sign_in_required") { needAccount("guide"); push({ kind: "note", text: "Create a free account to keep chatting with the Study Guide." }); return; }
          if (err.error === "too_fast") { push({ kind: "note", text: "That’s a lot of questions in a minute — please wait a moment and ask again." }); return; }
          if (err.error === "not_configured" || err.error === "key_rejected" || !res) {
            setAi("off");
            push({ kind: "note", text: err.error === "key_rejected"
              ? "The AI key was refused by DeepSeek (check DEEPSEEK_API_KEY in .env.local), so the built-in guide is answering."
              : !res ? "Couldn’t reach this site’s server, so the built-in guide is answering."
              : "The AI isn’t set up on this server (DEEPSEEK_API_KEY is missing — add it to .env.local and restart), so the built-in guide is answering." });
          }
          else push({ kind: "note", text: err.error === "daily_limit" ? "You’ve reached today’s limit for the AI guide (it resets tomorrow); the built-in guide is answering." : err.error === "busy" || err.error === "rate_limited" ? "The AI is busy right now; the built-in guide is answering." : "Couldn’t reach the AI just now; the built-in guide is answering." });
          await runLocal(question);
          return;
        }
        setAi("on");
        const reader = res.body.getReader(), dec = new TextDecoder();
        let buf = "", done: WireMessage | null = null, reply = "";
        for (;;) {
          const { value, done: end } = await reader.read();
          if (end) break;
          buf += dec.decode(value, { stream: true });
          let nl: number;
          while ((nl = buf.indexOf("\n")) >= 0) {
            const line = buf.slice(0, nl); buf = buf.slice(nl + 1);
            if (!line.trim()) continue;
            const ev = JSON.parse(line) as { type: string; delta?: string; message?: WireMessage };
            if (ev.type === "reasoning" && ev.delta) addReasoning(ev.delta);
            else if (ev.type === "text" && ev.delta) { reply += ev.delta; addText(ev.delta); }
            else if (ev.type === "done" && ev.message) done = ev.message;
            else if (ev.type === "stale" && !staleShown.current) { staleShown.current = true; push({ kind: "note", text: "The app was updated since this page opened. Reload the page (Ctrl+R) to use the newest Study Guide features." }); }
          }
        }
        endText();
        if (reply.trim()) lastReply = reply;
        if (!done || done.role !== "assistant") { push({ kind: "error", text: "The answer was cut off. Please try again." }); return; }
        // tool calls written out as text: hidden from the reply, kept out of the history, and run once each
        const written = splitTextCalls(done.content ?? "");
        memory.wire.push(written.calls.length ? { ...done, content: written.body || null } : done);
        if (!done.tool_calls?.length) {
          for (const c of written.calls.slice(0, 4)) await act(c.name, JSON.stringify(c.args));
          return;
        }
        for (const c of done.tool_calls) {
          const out = await act(c.function.name, c.function.arguments);
          memory.wire.push({ role: "tool", tool_call_id: c.id, content: (out.ok ? "" : "ERROR: ") + out.result.slice(0, 6000) + (moved.current ? context(null) : "") });
        }
      }
      push({ kind: "note", text: "I stopped after several steps. Ask again to continue." });
    } catch (e) {
      if ((e as Error).name !== "AbortError") push({ kind: "error", text: "Couldn’t reach the guide. Check your connection." });
    } finally {
      endText(); endProc(); setBusy(false); abort.current = null;
      if (circled) window.setTimeout(() => { if (ink.has()) ink.fade(); }, 3500);
      // always end with what to do next: the model's own follow-ups, else ideas for this page
      const own = splitSuggest(lastReply).suggestions;
      const here = introFor(pathRef.current);
      const chips = own.length ? own : here.starters.map(([t]) => t).slice(0, 3);
      if (!ctl.signal.aborted) push({ kind: "chips", title: moved.current ? `Try next on ${here.title}` : "Suggested next", chips });
    }
  };
  const stop = () => { abort.current?.abort(); dropQuestions(); push({ kind: "note", text: "Stopped." }); };
  const reset = () => { abort.current?.abort(); dropQuestions(); memory.wire = []; setItems([]); };

  const avatarFor = (ix: number, busyOrb: boolean, cls = "mt-1") => {
    const lead = ix === 0 || items[ix - 1].kind === "user";
    return lead ? <AiOrb size={24} busy={busyOrb} className={cls} /> : <span aria-hidden className="g-avspace" />;
  };

  return (
    <div ref={panelRef} role="dialog" aria-label="Study Guide" aria-modal="false" className={`ai-panel${floating ? " floating" : ""}`}
      style={floating ? { left: pos.x, top: pos.y, right: "auto", bottom: "auto", height: pos.h } : undefined}>
      <header onPointerDown={startDrag} onDoubleClick={(e) => { if (!(e.target as Element).closest("button")) dock(); }} title={wide ? "Drag to move · double-click to dock" : undefined}
        className={`ai-head${wide ? (dragging ? " grabbing" : " grab") : ""}`}>
        <span aria-hidden className={`ai-grip${dragging ? " on" : ""}`} />
        <AiOrb size={34} busy={busy} />
        <div className="ai-name">Study Guide {ai === "on" && <span className="ai-live">LIVE</span>}</div>
        {items.length > 0 && <button onClick={reset} aria-label="New conversation" title="New conversation" className="ai-hbtn"><RotateCcw size={16} /></button>}
        {floating && <button onClick={dock} aria-label="Dock to the right" title="Dock to the right" className="ai-hbtn"><PanelRight size={16} /></button>}
        <button onClick={onClose} aria-label="Close the Study Guide" className="ai-hbtn"><X size={17} /></button>
      </header>

      <div ref={listRef} className="ai-list" aria-live="polite" onScroll={(e) => { const el = e.currentTarget; pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; }}>
        {!items.length && (
          <div className="ai-empty">
            <div className="ai-intro">
              <div className="ai-intro-top"><AiOrb size={42} /><div><div className="ai-eyebrow">{intro.title}</div><h2>What shall we explore?</h2></div></div>
              <p>{intro.about} Ask me anything, or let me do it for you.</p>
            </div>
            <div className="ai-label">Start with</div>
            <div className="ai-starters">
              {intro.starters.map(([t, hint], i) => (
                <button key={t} onClick={() => void send(t)} className="ai-starter">
                  <span className="ai-starter-ic">{TIP_ICONS[i % TIP_ICONS.length]}</span>
                  <span className="ai-starter-tx"><span>{t}</span><small>{hint}</small></span>
                  <ArrowRight size={15} className="ai-starter-go" />
                </button>
              ))}
            </div>
          </div>
        )}
        {items.map((it, ix) => it.kind === "user" ? (
          <div key={it.id} className="ai-row-user">
            {it.att && (it.att.kind === "image" && it.att.url ? <img src={it.att.url} alt={it.att.name} className="ai-att-img" /> : <span className="ai-att-file"><FileText size={15} /><span>{it.att.name}</span></span>)}
            {it.circled && <span className="ai-circled"><PenLine size={12} /> Circled on screen</span>}
            <div className="ai-user">{it.text}</div>
          </div>
        ) : it.kind === "assistant" ? (
          <div key={it.id} className="ai-row">{avatarFor(ix, it.live)}<div className={`ai-bubble${ix === 0 || items[ix - 1].kind === "user" ? " lead" : ""}`}><Prose text={splitSuggest(it.text).body} />{it.live && <span aria-hidden className="ai-caret" />}{!it.live && splitSuggest(it.text).body.length > 80 && <NarrateButton variant="icon" role="guide" id={`guide-${it.id}`} label="Listen to this answer" className="ai-listen" script={() => splitSuggest(it.text).body} />}</div></div>
        ) : it.kind === "process" ? (
          <div key={it.id} className="ai-row">{avatarFor(ix, it.running, "mt-2")}<div className={`ai-work${ix === 0 || items[ix - 1].kind === "user" ? " lead" : ""}`}><Reasoning parts={it.parts} running={it.running} /></div></div>
        ) : it.kind === "block" ? (
          <div key={it.id} className="ai-indent"><BlockView b={it.block} onNavigate={(to) => navigate(to)} /></div>
        ) : it.kind === "chips" ? (
          <div key={it.id} className="ai-indent ai-chips">
            <div className="ai-label">{it.title}</div>
            <div className="ai-chip-list">{it.chips.map((c) => <button key={c} onClick={() => void send(c)} disabled={busy} className="ai-suggest"><span>{c}</span><ArrowUpRight size={14} /></button>)}</div>
          </div>
        ) : it.kind === "confirm" ? (
          <div key={it.id} className="ai-indent ai-confirm" role="group" aria-label="The Study Guide asks before acting">
            <p><strong>The Study Guide wants to:</strong> {it.text}</p>
            {it.state === "ask" ? (
              <div className="ai-confirm-actions">
                <button className="btn primary" onClick={() => answer(it.id, true)}>Allow</button>
                <button className="btn" onClick={() => answer(it.id, false)}>Don’t allow</button>
              </div>
            ) : <p className="ai-confirm-done">{it.state === "yes" ? "You allowed this." : "You said no — nothing was changed."}</p>}
          </div>
        ) : (
          <p key={it.id} className={`ai-${it.kind}`}>{it.text}</p>
        ))}
        {busy && !items.some((x) => x.kind === "process" && x.running) && !(items.at(-1)?.kind === "assistant" && (items.at(-1) as { live?: boolean }).live) && (
          <div className="ai-row ai-waiting">{items.at(-1)?.kind === "user" ? <AiOrb size={24} busy /> : <span aria-hidden className="g-avspace" />}<span className="ai-dots"><i /><i /><i /></span></div>
        )}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); void send(text); }} className="ai-compose">
        {(att || attBusy) && (
          <div className="ai-attach">
            {att?.kind === "image" && att.url ? <img src={att.url} alt="" /> : <span className="ai-attach-ic">{attBusy ? <Loader2 size={17} className="spin" /> : <FileText size={18} />}</span>}
            <span className="ai-attach-tx"><span>{attBusy ? "Reading the file…" : att?.name}</span><small>{attBusy ? "" : `${att?.kind === "image" ? "Picture" : "Text"}${att?.note ? ` · ${att.note}` : ""} · ask about it below`}</small></span>
            {att && <button type="button" onClick={() => setAtt(null)} aria-label="Remove attachment" className="ai-hbtn"><X size={15} /></button>}
          </div>
        )}
        <input ref={fileRef} type="file" hidden accept="image/*,application/pdf,.pdf,.txt,.md,.csv,.json" onChange={(e) => void pickFile(e.target.files?.[0])} />
        <div className="ai-input">
          <textarea ref={inputRef} value={text} rows={1} aria-label="Message the Study Guide" spellCheck={false} autoComplete="off"
            placeholder={intro.placeholder}
            onChange={(e) => { setText(e.target.value.slice(0, 2000)); const t = e.target; t.style.height = "auto"; t.style.height = `${Math.min(112, t.scrollHeight)}px`; }}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(text); } }} />
          <button type="button" onClick={() => ink.set(!inking)} aria-label={inking ? "Stop drawing" : "Draw on the screen"} aria-pressed={inking} title={inking ? "Stop drawing and clear it" : "Draw on the screen: circle something, then ask about it"} className={`ai-tool${inking ? " on" : ""}`}><PenLine size={17} strokeWidth={inking ? 2.4 : 2} /></button>
          <button type="button" onClick={() => fileRef.current?.click()} disabled={attBusy} aria-label="Attach a picture or file" title="Attach a picture, PDF or text file" className="ai-tool"><Paperclip size={17} /></button>
          {busy
            ? <button type="button" onClick={stop} aria-label="Stop" className="ai-stop"><Square size={13} fill="currentColor" /></button>
            : <button type="submit" disabled={!text.trim() && !att && !inking} aria-label="Send" className="ai-send"><ArrowUp size={18} /></button>}
        </div>
      </form>
    </div>
  );
}

/** The reasoning block: open while the guide works ("Reasoning..."), collapsed when it is done ("Done reasoning."). */
function Reasoning({ parts, running }: { parts: ProcPart[]; running: boolean }) {
  const [open, setOpen] = useState(running);
  useEffect(() => { setOpen(running); }, [running]);
  return (
    <div className="ai-reasoning">
      <button type="button" className="ai-reason-trigger" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <span>{running ? "Reasoning..." : "Done reasoning."}</span>
        <ChevronDown size={16} className={open ? "up" : ""} />
      </button>
      {open && (
        <div className="ai-reason-body">
          {parts.map((p, i) => (
            <div key={i} className="ai-tl">
              <div className="ai-tl-rail"><i className="ai-tl-dot" /><i className={`ai-tl-line${i === parts.length - 1 ? " last" : ""}`} /></div>
              <div className="ai-tl-body">
                {p.type === "reasoning" ? <p className="ai-thought">{p.text}</p> : (
                  <div className="ai-step">
                    <div className="ai-step-head">
                      {p.ok === null ? <Loader2 size={14} className="spin acc" /> : p.ok ? <Check size={14} strokeWidth={3} className="ok" /> : <TriangleAlert size={13} className="bad" />}
                      <span className={p.ok === false ? "bad" : p.ok === null ? "now" : "done"}>{p.text}</span>
                    </div>
                    {p.ok === null && <div className="ai-step-bar"><i className="ai-indeterminate" /></div>}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** follow-ups the reply suggested, or ideas from what it showed (used by tests) */
export function blockSuggestions(blocks: Block[]): string[] {
  const out: string[] = [];
  for (const b of blocks) {
    if (b.kind === "passage") out.push(`Put ${formatRef(b.ref)} in my study`);
    if (b.kind === "person") { const c = getCharacter(b.id); if (c) out.push(`Draw ${c.name}’s family`); }
    if (b.kind === "family") out.push(`How is ${familyName(b.id)} related to David?`);
  }
  return [...new Set(out)].slice(0, 3);
}
