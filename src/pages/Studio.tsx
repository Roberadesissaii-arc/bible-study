import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { openImage, safeImageUrl } from "@/lib/safeUrl";
import { createPortal } from "react-dom";
import { useLocation, useOutletContext, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Highlighter, BookOpen, ExternalLink, LocateFixed, Maximize2, RefreshCw, Share2, Users, ChevronDown, Copy, Download, Eraser, ImagePlus, MoreHorizontal, Sparkles, Focus, FolderOpen, Hand, Link2, List, MessageSquareText, Network, NotebookPen, Plus, PlusSquare, LayoutGrid, Pencil, Printer, Redo2, Trash2, Undo2, Wand2, X } from "lucide-react";
import { ContextMenu, type MenuEntry } from "@/components/ContextMenu";
import { Dialog } from "@/components/Dialog";
import { Inspector, Outline } from "@/components/StudioPanels";
import type { StudyInbox } from "@/components/StudyNotifications";
import { StudyProfileTile, StudyTeam } from "@/components/StudyTeam";
import { StudioCanvas, cardTitle, type CanvasApi, type CanvasTarget } from "@/components/StudioCanvas";
import { toast } from "@/components/Toast";
import { DEFAULT_EDITION, formatRef, parseRef, refToPath } from "@/lib/refs";
import { libraryStore, useStore } from "@/lib/store";
import { needAccount, useAccount } from "@/lib/account";
import { cloudEnabled } from "@/lib/supabase";
import { joinStudy, sendFocus, togetherError } from "@/lib/share";
import { CHARACTERS, portrait } from "@/content/characters";
import { TEMPLATES, type StudyTemplate } from "@/content/studio-template";
import { SCENES, sceneImg } from "@/content/scenes";
import { autoConnect } from "@/lib/autoconnect";
import {
  updateLink, removeLink, removeCard, moveCard, duplicateCard, activeStudy, addPersonCard, addLink, addNoteCard, addPassageCard, addPromptCard, addImageCard, canRedo, canUndo, clearStudy, deleteStudy, duplicateStudy, paintImageCard, groupHandout, historyVersion, liveStudies, newStudy, openStudy, purgeStudy, redo, renameStudy, restoreStudy, startFromTemplate, studioStore, studyToMarkdown, subscribeHistory, trashedStudies, undo, type PromptKind, type InkTool, type Study,
} from "@/lib/studio";

const DRAWING_TOOLS = [
  { tool: "highlighter", label: "Highlighter", icon: Highlighter },
  { tool: "pen", label: "Black pencil", icon: Pencil },
  { tool: "eraser", label: "Eraser", icon: Eraser },
] as const;

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/markdown;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "study";

/** “Your studies”: open with a click; right-click (or the ⋯ button, or Shift+F10) for Open, Rename, Duplicate,
 *  Export and Delete. Rename edits the name in place; Delete is recoverable (Undo, or Recently deleted). */
function YourStudies({ live, currentId, inbox, onOpen }: { live: Study[]; inbox: StudyInbox; currentId?: string; onOpen: (id: string) => void }) {
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const close = useCallback(() => setMenu(null), []);
  const target = menu ? live.find((s) => s.id === menu.id) : undefined;
  const remove = (s: Study) => { deleteStudy(s.id); toast(`Moved “${s.name}” to Recently deleted`, { label: "Undo", run: () => restoreStudy(s.id) }); };
  const items = (s: Study): MenuEntry[] => [
    { label: "Open", icon: <FolderOpen size={15} />, run: () => onOpen(s.id) },
    { label: "Rename", icon: <Pencil size={15} />, hint: "F2", run: () => setRenaming(s.id) },
    { label: "Duplicate", icon: <Copy size={15} />, run: () => { const c = duplicateStudy(s.id); if (c) toast(`Made a copy: “${c.name}”`); } },
    { label: "Export as Markdown", icon: <Download size={15} />, run: async () => { download(`${slug(s.name)}.md`, await studyToMarkdown(s, { includePrivate: true })); toast("Exported Markdown"); } },
    "sep",
    { label: "Delete", icon: <Trash2 size={15} />, hint: "recoverable", danger: true, run: () => remove(s) },
  ];
  const at = (e: React.MouseEvent | React.KeyboardEvent, id: string, el?: HTMLElement) => {
    if ("clientX" in e && e.clientX) setMenu({ id, x: e.clientX, y: e.clientY });
    else { const r = (el ?? (e.currentTarget as HTMLElement)).getBoundingClientRect(); setMenu({ id, x: r.right - 8, y: r.bottom + 6 }); }
  };
  return (
    <>
      <ul>
        {[...live].sort((a, b) => b.updatedAt - a.updatedAt).map((x) => {
          const faces = x.cards.filter((c) => c.kind === "person" && c.personId).slice(0, 3);
          const meta = `${x.cards.length} cards · ${x.links.length} connections · ${new Date(x.updatedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
          const unread = x.shared && inbox.notices.some((n) => n.study_id === x.id);
          const art = !x.shared && faces.length
            ? <span className="sy-faces">{faces.map((c) => <img key={c.id} src={portrait(c.personId!)} alt="" />)}</span>
            : <StudyProfileTile study={x} unread={!!unread} />;
          return (
            <li key={x.id} className={menu?.id === x.id ? "menu-open" : undefined} onContextMenu={(e) => { e.preventDefault(); setRenaming(null); at(e, x.id); }}>
              {renaming === x.id ? (
                <form className="sy-card renaming" onSubmit={(e) => { e.preventDefault(); const v = new FormData(e.currentTarget).get("name"); renameStudy(x.id, String(v ?? "")); setRenaming(null); toast("Renamed"); }}>
                  {art}
                  <span className="sy-tx"><input name="name" className="sy-rename" defaultValue={x.name} aria-label="Study name" autoFocus maxLength={80}
                    onFocus={(e) => e.currentTarget.select()} onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); setRenaming(null); } }}
                    onBlur={(e) => { renameStudy(x.id, e.currentTarget.value); setRenaming(null); }} /><small>{meta}</small></span>
                  <button className="sy-go" type="submit">Save</button>
                </form>
              ) : (
                <button className={`sy-card${x.id === currentId ? " current" : ""}`} onClick={() => onOpen(x.id)}
                  onKeyDown={(e) => { if (e.key === "F2") { e.preventDefault(); setRenaming(x.id); } else if ((e.shiftKey && e.key === "F10") || e.key === "ContextMenu") { e.preventDefault(); at(e, x.id); } else if (e.key === "Delete") { e.preventDefault(); remove(x); } }}>
                  {art}
                  <span className="sy-tx"><strong>{x.shared && <Share2 className="sy-shared" size={14} aria-label="Shared study" role="img" />}{x.name}</strong><small>{meta}</small></span>
                  <span className="sy-go">Open</span>
                </button>
              )}
              {renaming !== x.id && <button className="sy-more" aria-label={`More actions for “${x.name}”`} aria-haspopup="menu" aria-expanded={menu?.id === x.id} onClick={(e) => at(e, x.id, e.currentTarget)}><MoreHorizontal size={17} /></button>}
            </li>
          );
        })}
      </ul>
      {menu && target && <ContextMenu x={menu.x} y={menu.y} title={target.name} items={items(target)} onClose={close} />}
    </>
  );
}

function useOutside(open: boolean, close: () => void, also?: React.RefObject<HTMLElement | null>) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => { const t = e.target as Node; if (!ref.current?.contains(t) && !also?.current?.contains(t)) close(); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("mousedown", down); document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key); };
  }, [open, close, also]);
  return ref;
}

// phones open a study as its Outline (the cards as a list) and stay there when a card is added; the canvas is one tap away
const isPhone = () => typeof window !== "undefined" && window.matchMedia?.("(max-width: 600px)").matches === true;

export default function Studio() {
  const [params, setParams] = useSearchParams();
  const state = useStore(studioStore);
  const study = activeStudy(state);
  const live = liveStudies(state);
  const trash = trashedStudies(state);
  useSyncExternalStore(subscribeHistory, historyVersion, historyVersion);
  const [selected, setSelected] = useState<string | null>(null);
  const [selLink, setSelLink] = useState<string | null>(null);
  const [mode, setMode] = useState<"canvas" | "outline">(() => (isPhone() ? "outline" : "canvas"));
  const [focus, setFocus] = useState(false);
  const [ink, setInk] = useState<InkTool | null>(null);
  const InkIcon = DRAWING_TOOLS.find((item) => item.tool === ink)?.icon ?? Pencil;
  const [linkMode, setLinkMode] = useState(false);
  const [linkFrom, setLinkFrom] = useState<string | null>(null);
  const [menu, setMenu] = useState<null | "studies" | "export" | "prompt" | "person" | "ink">(null);
  const [dlg, setDlg] = useState<null | "passage" | "new" | "handout" | "picture">(null);
  const [printText, setPrintText] = useState<string | null>(null);
  const [inspOpen, setInspOpen] = useState(false);
  const [ctx, setCtx] = useState<{ t: CanvasTarget; x: number; y: number } | null>(null);
  const closeCtx = useCallback(() => setCtx(null), []);
  const nav = useNavigate();
  const api = useRef<CanvasApi | null>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const [home, setHome] = useState(false);
  const location = useLocation();
  const inbox = useOutletContext<StudyInbox>();
  useEffect(() => { if (location.state?.openShared) setHome(false); }, [location.key, location.state]);
  const [busy, setBusy] = useState(false);
  const [naming, setNaming] = useState(false);
  const toolsRef = useOutside(!!menu, () => setMenu(null), dockRef);

  // Study together: an invite link (/studio?join=<code>) joins the study once there is an account to join with
  const acc = useAccount();
  const joinCode = params.get("join");
  const joining = useRef<string | null>(null);
  useEffect(() => {
    if (!joinCode || !cloudEnabled || acc.status === "loading") return;
    if (acc.status !== "signed-in") { needAccount("together"); return; } // the link stays; this runs again after sign-in
    if (joining.current === joinCode) return;
    joining.current = joinCode;
    void joinStudy(joinCode)
      .then((id) => toast(`You joined “${studioStore.get().studies.find((x) => x.id === id)?.name ?? "the study"}” — changes now save for everyone`))
      .catch((e) => toast(togetherError((e as Error).message)))
      .finally(() => { const p = new URLSearchParams(window.location.search); p.delete("join"); setParams(p, { replace: true }); });
  }, [joinCode, acc.status, setParams]);
  // tell the others which card you're on
  const sharedOpen = study?.shared ? study.id : null;
  useEffect(() => { if (sharedOpen) sendFocus(sharedOpen, selected); }, [sharedOpen, selected]);

  // make sure there is always a valid active study when any exist (never creates or replaces one silently)
  useEffect(() => { if (!study && live.length) openStudy(live[live.length - 1].id); }, [study, live]);
  // switching studies clears transient UI so actions never target the wrong document
  const sid = study?.id;
  useEffect(() => { setSelected(null); setSelLink(null); setLinkFrom(null); setLinkMode(false); }, [sid]);

  // a study that still has the default view (just created from a template, or filled from the Reader) opens fitted
  useEffect(() => {
    if (!study || study.cards.length < 2 || params.get("focus")) return;
    const v = study.view;
    if (v.x === 60 && v.y === 60 && v.k === 1) { const t = setTimeout(() => api.current?.fit(), 140); return () => clearTimeout(t); }
  }, [study?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // a picture that was still being painted when the page closed: ask again (the server never paints one twice)
  useEffect(() => { if (study) for (const c of study.cards) if (c.kind === "image" && c.paint === "painting" && c.scene) void paintImageCard(study.id, c.id); }, [study?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // the Study Guide arranged a study it built: fit it to the screen
  useEffect(() => {
    const on = () => window.setTimeout(() => api.current?.fit(), 160);
    window.addEventListener("bible:studio-fit", on);
    return () => window.removeEventListener("bible:studio-fit", on);
  }, []);

  // arrive from the Reader with ?focus=<card id>
  const focusParam = params.get("focus");
  useEffect(() => {
    if (!focusParam || !study) return;
    if (study.cards.some((c) => c.id === focusParam)) {
      setSelected(focusParam); setInspOpen(true);
      setTimeout(() => api.current?.centerOn(focusParam), 60);
    }
    const next = new URLSearchParams(params); next.delete("focus"); setParams(next, { replace: true });
  }, [focusParam, study?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const cancelLink = useCallback(() => { setLinkMode(false); setLinkFrom(null); }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
      if (e.key === "Escape") setInk(null);
      if (e.key === "Escape" && (linkMode || linkFrom) && !document.querySelector('[role="dialog"]')) { cancelLink(); return; }
      if (typing || !sid) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) redo(sid); else undo(sid); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); redo(sid); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sid, linkMode, linkFrom, cancelLink]);

  // print support
  useEffect(() => {
    if (printText === null) return;
    // print() blocks until the dialog closes in desktop browsers; the sheet is removed right after
    const t = setTimeout(() => { window.print(); setPrintText(null); }, 120);
    return () => clearTimeout(t);
  }, [printText]);

  /* ───── no study yet ───── */
  if (!study || home) {
    return (
      <div className="page">
        <div className="page-title"><div><h1>Study Studio <span className="serif">arrange, connect, reflect</span></h1><p className="muted">Passages, people, notes and cross-references on one canvas.</p></div>{study && <button className="btn primary" onClick={() => setHome(false)}><ArrowLeft size={16} /> Back to “{study.name}”</button>}</div>
        {live.length > 0 && (
          <section className="studio-yours" aria-labelledby="yours-h">
            <div className="sy-head"><h2 id="yours-h">Your studies</h2><span className="tiny">Saved on this device · right-click a study for more</span></div>
            <YourStudies live={live} currentId={study?.id} inbox={inbox} onOpen={(id) => {
              openStudy(id);
              setHome(false);
              const notice = inbox.notices.find((n) => n.study_id === id);
              if (notice) void inbox.act(notice, false);
            }} />
          </section>
        )}
        <div className="sy-head"><h2>Start something new</h2><span className="tiny">A blank canvas or a ready-made example — every example opens as your own copy</span></div>
        <div className="studio-starts">
          <button className="start-card2 blank" onClick={() => { newStudy("My study"); setHome(false); toast("Started a new study"); }}>
            <span className="sc2-art"><PlusSquare size={34} /></span>
            <span className="sc2-tx"><strong>Start a blank study</strong><span>Add passages, people, notes and prompts, then connect them.</span></span>
          </button>
          {TEMPLATES.map((t) => <TemplateCard key={t.id} t={t} onDone={() => setHome(false)} />)}
        </div>
        {trash.length > 0 && <TrashList trash={trash} />}
      </div>
    );
  }

  const card = study.cards.find((c) => c.id === selected) ?? null;
  const select = (id: string | null) => {
    if (id && linkMode && !linkFrom) { setLinkFrom(id); return; }
    setSelected(id); if (id) setInspOpen(true);
  };
  const pickTarget = (id: string) => {
    if (!linkFrom) return;
    const l = addLink(study.id, { from: linkFrom, to: id, type: "personal" });
    cancelLink();
    if (l) { setSelLink(l.id); setSelected(null); setInspOpen(true); toast("Connected — give it a label in the inspector"); }
  };
  const doAuto = async () => { setBusy(true); const n = await autoConnect(study.id); setBusy(false); toast(n ? `Auto-connect added ${n} connection${n > 1 ? "s" : ""}` : "No new connections found", n ? { label: "Undo", run: () => undo(study.id) } : undefined); };
  const doClear = () => { clearStudy(study.id); setSelected(null); setSelLink(null); toast("Canvas cleared", { label: "Undo", run: () => undo(study.id) }, 8000); };
  // right-click menus on the canvas: open the inspector on a field, or act on the card / connection directly
  const editIn = (id: string, field?: string, link = false) => {
    if (link) { setSelLink(id); setSelected(null); } else { setSelected(id); setSelLink(null); }
    setInspOpen(true); setMode("canvas");
    if (field) window.setTimeout(() => document.querySelector<HTMLElement>(field)?.focus(), 90);
  };
  const menuFor = (t: CanvasTarget): { title: string; items: MenuEntry[] } => {
    if (t.kind === "link") {
      const l = t.link;
      return { title: l.label ? `Connection · ${l.label}` : "Connection", items: [
        { label: "Edit label", icon: <Pencil size={15} />, run: () => editIn(l.id, "#il-label", true) },
        { label: "Reverse direction", icon: <RefreshCw size={15} />, run: () => updateLink(study.id, l.id, { from: l.to, to: l.from }) },
        "sep",
        { label: "Delete connection", icon: <Trash2 size={15} />, danger: true, run: () => { removeLink(study.id, l.id); setSelLink(null); toast("Connection deleted", { label: "Undo", run: () => undo(study.id) }); } },
      ] };
    }
    if (t.kind === "canvas") {
      const place = (id: string) => moveCard(study.id, id, t.at.x, t.at.y);
      return { title: "Canvas", items: [
        { label: "Add a passage", icon: <PlusSquare size={15} />, run: () => setDlg("passage") },
        { label: "Add a note card here", icon: <NotebookPen size={15} />, run: () => { const c = addNoteCard(study.id); place(c.id); editIn(c.id, "#in-title"); } },
        { label: "Add a prompt here", icon: <MessageSquareText size={15} />, run: () => { const c = addPromptCard(study.id, "Discuss", ""); place(c.id); editIn(c.id, "#ip-text"); } },
        { label: "Add a picture", icon: <ImagePlus size={15} />, run: () => setDlg("picture") },
        "sep",
        { label: "Fit to screen", icon: <Maximize2 size={15} />, hint: "0", run: () => api.current?.fit() },
        ...(study.cards.length > 1 ? [{ label: "Auto-connect", icon: <Wand2 size={15} />, run: () => void doAuto() }] : []),
      ] };
    }
    const c = t.card;
    const items: MenuEntry[] = [];
    if (c.kind === "note") {
      const mine = libraryStore.get().notes.some((n) => n.id === c.noteId);
      items.push(mine ? { label: "Edit note", icon: <Pencil size={15} />, run: () => editIn(c.id, "#in-body") } : { label: "Read note", icon: <NotebookPen size={15} />, run: () => editIn(c.id) });
      if (mine) items.push({ label: "Open in Notes & Saves", icon: <ExternalLink size={15} />, run: () => nav(`/notes?note=${encodeURIComponent(c.noteId!)}`) });
    } else if (c.kind === "prompt") {
      items.push({ label: "Edit prompt", icon: <Pencil size={15} />, run: () => editIn(c.id, "#ip-text") });
    } else if (c.kind === "image") {
      items.push({ label: "Edit caption", icon: <Pencil size={15} />, run: () => editIn(c.id, "#ip-cap") });
      if (safeImageUrl(c.src)) items.push({ label: "Open picture", icon: <ExternalLink size={15} />, run: () => { openImage(c.src); } });
      if (c.scene && c.paint !== "painting") items.push({ label: c.paint === "failed" ? "Try painting again" : "Paint it again", icon: <RefreshCw size={15} />, run: () => { void paintImageCard(study.id, c.id); toast("Painting a new picture…"); } });
    } else if (c.kind === "passage" && c.ref) {
      items.push({ label: "Open in Reader", icon: <BookOpen size={15} />, run: () => nav(refToPath(c.ref!)) });
      items.push({ label: "Add a note card", icon: <NotebookPen size={15} />, run: () => { const n = addNoteCard(study.id, undefined, c.ref); editIn(n.id, "#in-title"); } });
      items.push({ label: "Show details", icon: <Pencil size={15} />, run: () => editIn(c.id) });
    } else if (c.kind === "person" && c.personId) {
      items.push({ label: "Open profile", icon: <ExternalLink size={15} />, run: () => nav(`/library/people/${c.personId}`) });
      items.push({ label: "Show details", icon: <Pencil size={15} />, run: () => editIn(c.id) });
    }
    items.push("sep",
      { label: "Connect to another card", icon: <Link2 size={15} />, run: () => { setMode("canvas"); setLinkMode(true); setLinkFrom(c.id); toast("Now select the card to connect it to — Esc to cancel"); } },
      ...(c.kind !== "note" ? [{ label: "Duplicate", icon: <Copy size={15} />, run: () => { const d = duplicateCard(study.id, c.id); if (d) editIn(d.id); } }] : []),
      { label: "Center on screen", icon: <LocateFixed size={15} />, run: () => api.current?.centerOn(c.id) },
      "sep",
      { label: "Delete card", icon: <Trash2 size={15} />, hint: "Del", danger: true, run: () => { removeCard(study.id, c.id); setSelected(null); toast(`Deleted “${cardTitle(c)}”`, { label: "Undo", run: () => undo(study.id) }); } });
    return { title: cardTitle(c, c.kind === "note" ? libraryStore.get().notes.find((n) => n.id === c.noteId)?.title : undefined), items };
  };
  const ctxMenu = ctx ? menuFor(ctx.t) : null;
  const doExport = async () => { download(`${slug(study.name)}.md`, await studyToMarkdown(study, { includePrivate: true })); setMenu(null); toast("Exported Markdown"); };
  const doPrint = async () => { setMenu(null); setPrintText(await studyToMarkdown(study, { includePrivate: true })); };

  return (
    <div className="page flush studio" data-testid="studio">
      <div className="studio-bar" role="toolbar" aria-label="Study actions" ref={toolsRef}>
        <div className="sb-name">
          <button className="icon-btn sb-home" aria-label="All studies and examples" title="All studies and examples" onClick={() => setHome(true)}><LayoutGrid size={17} /></button>
          {naming ? (
            <label className="name-wrap editing">
              <span className="sr-only">Study name</span>
              <input id="study-name" className="name-input" value={study.name} autoFocus maxLength={80}
                onChange={(e) => renameStudy(study.id, e.target.value)}
                onBlur={() => setNaming(false)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === "Escape") setNaming(false); }} />
            </label>
          ) : (
            <button className="name-title" onClick={() => setNaming(true)} title="Click to rename this study" aria-label={`Study name: ${study.name}. Click to rename`}>
              <span className="serif">{study.name || "Untitled study"}</span>
              <Pencil size={13} className="name-pencil" aria-hidden />
            </button>
          )}
          <span className="tiny saved" aria-live="polite">{study.shared ? "Shared · saves for everyone" : "Saved on this device"} · {new Date(study.updatedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>
        </div>
        <div className="sb-group">
          <div style={{ position: "relative" }}>
            <button className="btn sm" aria-label="Studies: resume, start from a template, or delete" aria-haspopup="menu" aria-expanded={menu === "studies"} onClick={() => setMenu(menu === "studies" ? null : "studies")}><FolderOpen size={15} /><span className="bt">Studies</span> <ChevronDown size={13} /></button>
            {menu === "studies" && (
              <div className="popover" style={{ left: 0, top: 40, minWidth: 320 }} role="menu">
                <div className="eyebrow menu-title">Resume a study</div>
                {live.map((s) => (
                  <button key={s.id} role="menuitemradio" aria-checked={s.id === study.id} className="menu-item" onClick={() => { openStudy(s.id); setMenu(null); }}>
                    <span style={{ fontWeight: s.id === study.id ? 650 : 500 }}>{s.name}{s.shared && <span className="st-badge"><Share2 size={11} /> Shared</span>}</span><small>{s.cards.length} cards · {new Date(s.updatedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</small>
                  </button>
                ))}
                <hr style={{ border: 0, borderTop: "1px solid var(--line)", margin: "6px 0" }} />
                {TEMPLATES.map((t) => <button key={t.id} role="menuitem" className="menu-item" onClick={() => { setMenu(null); startFromTemplate(t); toast(`Created “${t.name}” as a new study`); }}>Start “{t.name}” <small>example</small></button>)}
                <button role="menuitem" className="menu-item" style={{ color: "var(--danger)" }} onClick={() => { const id = study.id; setMenu(null); deleteStudy(id); toast(`Moved “${study.name}” to Recently deleted`, { label: "Undo", run: () => restoreStudy(id) }); }}>Delete this study <small>recoverable</small></button>
                {trash.length > 0 && <><div className="eyebrow menu-title">Recently deleted</div>{trash.map((s) => <div key={s.id} className="menu-item"><span>{s.name}</span><span style={{ display: "flex", gap: 6 }}><button className="btn sm" onClick={() => { restoreStudy(s.id); setMenu(null); }}>Restore</button><button className="btn sm danger" aria-label={`Delete ${s.name} permanently`} onClick={() => purgeStudy(s.id)}>Delete</button></span></div>)}</>}
              </div>
            )}
          </div>
          <button className="btn sm" aria-label="New study" onClick={() => setDlg("new")}><Plus size={15} /><span className="bt">New study</span></button>
        </div>
        <div className="sb-group">
          <StudyTeam study={study} />
          <button className="icon-btn sm" aria-label="Undo" title="Undo (Ctrl+Z)" disabled={!canUndo(study.id)} onClick={() => undo(study.id)}><Undo2 size={16} /></button>
          <button className="icon-btn sm" aria-label="Redo" title="Redo (Ctrl+Shift+Z)" disabled={!canRedo(study.id)} onClick={() => redo(study.id)}><Redo2 size={16} /></button>
          <div className="seg2 seg-pink" role="group" aria-label="View">
            <button aria-pressed={mode === "canvas"} aria-label="Canvas view" onClick={() => setMode("canvas")}><Network size={14} /><span className="bt">Canvas</span></button>
            <button aria-pressed={mode === "outline"} aria-label="Outline view" onClick={() => setMode("outline")}><List size={14} /><span className="bt">Outline</span></button>
          </div>
          <div style={{ position: "relative" }}>
            <button className="btn sm" aria-label="Export" aria-haspopup="menu" aria-expanded={menu === "export"} onClick={() => setMenu(menu === "export" ? null : "export")}><Download size={15} /><span className="bt">Export</span> <ChevronDown size={13} /></button>
            {menu === "export" && (
              <div className="popover" style={{ right: 0, top: 40, minWidth: 250 }} role="menu">
                <button role="menuitem" className="menu-item" onClick={doExport}>Markdown file <small>.md</small></button>
                <button role="menuitem" className="menu-item" onClick={doPrint}><span><Printer size={14} style={{ verticalAlign: -2 }} /> Printable view</span></button>
                <button role="menuitem" className="menu-item" onClick={() => { setMenu(null); setDlg("handout"); }}><span><MessageSquareText size={14} style={{ verticalAlign: -2 }} /> Small-group handout</span></button>
              </div>
            )}
          </div>
          <button className="icon-btn sm" aria-pressed={focus} aria-label="Focus mode" title="Focus mode: hide the inspector" onClick={() => setFocus((f) => !f)}><Focus size={16} /></button>
        </div>
      </div>

      <div className={`studio-main${focus ? " focus" : ""}`}>
        <div className="studio-stage">
          <div className={`dock${mode === "outline" ? " in-outline" : ""}`} ref={dockRef} role="toolbar" aria-label="Study tools" aria-orientation="vertical">
            <button className="dock-btn" aria-pressed={!linkMode && !ink} aria-label="Select and move" onClick={() => { cancelLink(); setInk(null); setMenu(null); }}><Hand size={18} /><span className="tip" aria-hidden>Select &amp; move</span></button>
            <div className="ink-tool">
              <button className="dock-btn" aria-label="Drawing tools" title="Drawing tools" aria-expanded={menu === "ink"} aria-pressed={!!ink} onClick={() => {
                if (menu === "ink") { setMenu(null); return; }
                cancelLink(); setInk("highlighter"); setMode("canvas"); setMenu("ink");
              }}><InkIcon size={18} /></button>
              {menu === "ink" && <div className="popover ink-menu" role="group" aria-label="Drawing tools">
                {DRAWING_TOOLS.map(({ tool, label, icon: Icon }) => <button key={tool} className="menu-item" aria-pressed={ink === tool} onClick={() => { cancelLink(); setInk(tool); setMode("canvas"); setMenu(null); }}>
                  <Icon size={16} />{label}
                </button>)}
              </div>}
            </div>
            <button className="dock-btn" aria-label="Add a passage" onClick={() => setDlg("passage")}><PlusSquare size={18} /><span className="tip" aria-hidden>Add passage</span></button>
            <button className="dock-btn" aria-label="Add a note card" onClick={() => { const c = addNoteCard(study.id); select(c.id); if (!isPhone()) setMode("canvas"); toast("Note card added — write in the inspector"); }}><NotebookPen size={18} /><span className="tip" aria-hidden>Add note card</span></button>
            <div style={{ position: "relative" }}>
              <button className="dock-btn" aria-label="Add a prompt card" aria-haspopup="menu" aria-expanded={menu === "prompt"} onClick={() => setMenu(menu === "prompt" ? null : "prompt")}><MessageSquareText size={18} /><span className="tip" aria-hidden>Add prompt</span></button>
              {menu === "prompt" && (
                <div className="popover" style={{ left: 54, top: 0, minWidth: 170 }} role="menu">
                  {(["Read", "Observe", "Discuss", "Reflect"] as PromptKind[]).map((k) => <button key={k} role="menuitem" className="menu-item" onClick={() => { const c = addPromptCard(study.id, k, ""); setMenu(null); select(c.id); }}>{k}</button>)}
                </div>
              )}
            </div>
            <div style={{ position: "relative" }}>
              <button className="dock-btn" aria-label="Add a person" aria-haspopup="menu" aria-expanded={menu === "person"} onClick={() => setMenu(menu === "person" ? null : "person")}><Users size={18} /><span className="tip" aria-hidden>Add person</span></button>
              {menu === "person" && (
                <div className="popover person-menu" style={{ left: 54, top: -40, minWidth: 260 }} role="menu">
                  <div className="eyebrow menu-title">People of the Bible</div>
                  {[...CHARACTERS].sort((a, b) => a.order - b.order).map((p) => (
                    <button key={p.id} role="menuitem" className="menu-item" onClick={() => { const c = addPersonCard(study.id, p.id); setMenu(null); select(c.id); if (!isPhone()) setMode("canvas"); }}>
                      <span style={{ display: "flex", alignItems: "center", gap: 10 }}><img src={portrait(p.id)} alt="" style={{ width: 30, height: 30, borderRadius: "50%", objectFit: "cover" }} />{p.name}</span><small>{p.testament}</small>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button className="dock-btn" aria-label="Add a picture" onClick={() => setDlg("picture")}><ImagePlus size={18} /><span className="tip" aria-hidden>Add picture</span></button>
            <button className="dock-btn" aria-pressed={linkMode} aria-label="Connect two cards" onClick={() => { setInk(null); if (linkMode) cancelLink(); else setLinkMode(true); }}><Link2 size={18} /><span className="tip" aria-hidden>Connect cards</span></button>
          </div>
          {mode === "canvas" ? (
            <StudioCanvas study={study} ink={ink} selectedId={selected} selectedLink={selLink} onSelect={select} onSelectLink={(id) => { setSelLink(id); if (id) setInspOpen(true); }} linkFrom={linkFrom} onPickLinkTarget={pickTarget} apiRef={api}
              onMenu={(t, x, y) => setCtx({ t, x, y })}
              corner={<>
                <button className="btn sm auto-btn" aria-label="Auto-connect cards" title="Find and draw the connections between the cards" disabled={busy || study.cards.length < 2} onClick={() => void doAuto()}>
                  <Wand2 size={15} /><span className="bt">{busy ? "Connecting…" : "Auto-connect"}</span>
                </button>
                <button className="btn sm clear-btn" aria-label="Clear the canvas" title="Clear cards, connections and drawings (you can undo)" disabled={!study.cards.length && !study.strokes?.length} onClick={doClear}>
                  <Eraser size={15} /><span className="bt">Clear</span>
                </button>
              </>}
              empty={
              <div className="canvas-empty2" onPointerDown={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
                <span className="ce-art2" aria-hidden>
                  <svg className="ce-links" viewBox="0 0 240 120"><path d="M86 44 C 112 44, 118 70, 146 74" /><path d="M150 40 C 160 30, 176 30, 186 38" /></svg>
                  <span className="ce-card ce-passage"><b>Hebrews 11:1</b><i /><i /><i className="short" /></span>
                  <span className="ce-card ce-person"><img src="/people/thumb/abraham.webp" alt="" /><b>Abraham</b><small>By faith</small></span>
                  <span className="ce-card ce-note"><b>Note</b><i /><i className="short" /></span>
                </span>
                <h3>This study is empty</h3>
                <p>Bring things onto the canvas, then connect them to see how they relate.</p>
                <div className="ce-actions">
                  <button className="btn primary" onClick={() => setDlg("passage")}><PlusSquare size={16} /> Add a passage</button>
                  <button className="btn" onClick={() => setMenu("person")}><Users size={16} /> Add a person</button>
                </div>
              </div>
            } />
          ) : (
            <div className="outline-wrap"><Outline study={study} selectedId={selected} onSelect={(id) => { setSelected(id); setInspOpen(true); }} /></div>
          )}
        </div>
        {!focus && (
          <aside className={`studio-insp${inspOpen ? " open" : ""}`} aria-label="Inspector">
            <button className="icon-btn sm insp-close" aria-label="Close inspector" onClick={() => setInspOpen(false)}><X size={15} /></button>
            <Inspector study={study} card={card} linkId={selLink} onSelect={select} startLink={() => { setLinkMode(true); if (card) setLinkFrom(card.id); setMode("canvas"); if (isPhone()) setInspOpen(false); }} onRemoved={() => setSelLink(null)} />
          </aside>
        )}
      </div>

      {ctx && ctxMenu && <ContextMenu x={ctx.x} y={ctx.y} title={ctxMenu.title} items={ctxMenu.items} onClose={closeCtx} />}
      {dlg === "passage" && <AddPassageDialog study={study} onClose={() => setDlg(null)} onAdded={(id) => { select(id); setTimeout(() => api.current?.centerOn(id), 60); }} />}
      {dlg === "new" && <NewStudyDialog onClose={() => setDlg(null)} />}
      {dlg === "picture" && <AddPictureDialog study={study} onClose={() => setDlg(null)} onAdded={(id) => { select(id); setTimeout(() => api.current?.centerOn(id), 60); }} />}
      {dlg === "handout" && <HandoutDialog study={study} onClose={() => setDlg(null)} />}
      {printText !== null && createPortal(<div className="print-sheet"><h1>{study.name}</h1><pre>{printText.replace(/^# .*\n/, "")}</pre></div>, document.body)}
    </div>
  );
}

function TrashList({ trash }: { trash: Study[] }) {
  return (
    <section className="card pad" style={{ maxWidth: 900, marginTop: 20 }}>
      <h3 className="card-h-sm"><Trash2 size={16} /> Recently deleted</h3>
      {trash.map((s) => <div key={s.id} className="row-between" style={{ padding: "8px 0" }}><span>{s.name}</span><button className="btn sm" onClick={() => restoreStudy(s.id)}>Restore</button></div>)}
    </section>
  );
}

function AddPassageDialog({ study, onClose, onAdded }: { study: Study; onClose: () => void; onAdded: (id: string) => void }) {
  const [t, setT] = useState("");
  const p = t.trim() ? parseRef(t, DEFAULT_EDITION) : null;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!p?.ok) return;
    const { card, existed } = addPassageCard(study.id, p.ref);
    toast(existed ? `${formatRef(p.ref)} is already in this study` : `Added ${formatRef(p.ref)}`);
    onAdded(card.id); onClose();
  };
  return (
    <Dialog title="Add a passage" center onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" form="add-pass" type="submit" disabled={!p?.ok}>Add to “{study.name}”</button></>}>
      <form id="add-pass" onSubmit={submit}>
        <label className="lbl" htmlFor="ap-ref">Reference</label>
        <input id="ap-ref" data-autofocus className="field" value={t} onChange={(e) => setT(e.target.value)} placeholder="Genesis 12:1–4" aria-invalid={p ? !p.ok : undefined} autoComplete="off" />
        <p className="tiny" aria-live="polite" style={{ marginTop: 8, color: p && !p.ok ? "var(--danger)" : undefined }}>{p?.ok ? `Will add ${formatRef(p.ref)} (World English Bible) to this study.` : p?.error ?? "The passage is added to the study you have open; nothing is replaced."}</p>
      </form>
    </Dialog>
  );
}

/** Add a picture: paint a new one from a description (in the app's style), or pick one of the app's scenes. */
function AddPictureDialog({ study, onClose, onAdded }: { study: Study; onClose: () => void; onAdded: (id: string) => void }) {
  const [tab, setTab] = useState<"paint" | "pick">("paint");
  const [scene, setScene] = useState("");
  const [caption, setCaption] = useState("");
  const paint = (e: React.FormEvent) => {
    e.preventDefault();
    if (scene.trim().length < 12) return;
    const card = addImageCard(study.id, { scene: scene.trim(), caption: caption.trim() || scene.trim().split(/[.,;]/)[0].slice(0, 60) });
    void paintImageCard(study.id, card.id).then((ok) => toast(ok ? "Your picture is painted" : "Couldn’t paint the picture — select the card to try again"));
    toast("Painting your picture… it appears on the card in about a minute");
    onAdded(card.id); onClose();
  };
  const pick = (id: string, title: string) => { const card = addImageCard(study.id, { src: sceneImg(id), caption: title }); toast(`Added “${title}”`); onAdded(card.id); onClose(); };
  return (
    <Dialog title="Add a picture" center onClose={onClose} footer={tab === "paint" ? <><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" form="add-pic" type="submit" disabled={scene.trim().length < 12}><Sparkles size={15} /> Paint it</button></> : <button className="btn" onClick={onClose}>Close</button>}>
      <div className="seg3 pic-tabs" role="tablist" aria-label="Picture source">
        <button role="tab" aria-selected={tab === "paint"} onClick={() => setTab("paint")}>Paint a new picture</button>
        <button role="tab" aria-selected={tab === "pick"} onClick={() => setTab("pick")}>From the app</button>
      </div>
      {tab === "paint" ? (
        <form id="add-pic" onSubmit={paint}>
          <label className="lbl" htmlFor="pic-scene">Describe the picture</label>
          <textarea id="pic-scene" data-autofocus className="field" style={{ minHeight: 110 }} value={scene} onChange={(e) => setScene(e.target.value)} placeholder="Joseph running from Potiphar’s house at dusk, his cloak left behind in a stone doorway…" />
          <label className="lbl" htmlFor="pic-cap" style={{ marginTop: 10 }}>Caption (optional)</label>
          <input id="pic-cap" className="field" value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Joseph flees (Genesis 39)" />
          <p className="tiny" style={{ marginTop: 8 }}>Painted in the app’s warm illustration style. It takes about a minute; you can keep working meanwhile.</p>
        </form>
      ) : (
        <ul className="pic-grid">
          {SCENES.map((sc) => <li key={sc.id}><button onClick={() => pick(sc.id, sc.title)}><img src={sceneImg(sc.id, "thumb")} alt="" loading="lazy" /><span>{sc.title}</span></button></li>)}
        </ul>
      )}
    </Dialog>
  );
}

function NewStudyDialog({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState("");
  const go = (e: React.FormEvent) => { e.preventDefault(); newStudy(name.trim() || "Untitled study"); toast("Started a new study. Your other studies are saved under Studies."); onClose(); };
  return (
    <Dialog title="New study" center onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" form="new-study" type="submit">Create study</button></>}>
      <form id="new-study" onSubmit={go}>
        <label className="lbl" htmlFor="ns-name">Name</label>
        <input id="ns-name" data-autofocus className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Romans — week 1" />
        <p className="tiny" style={{ marginTop: 8 }}>A new study never replaces the one you have open. Switch between studies from the Studies menu.</p>
      </form>
    </Dialog>
  );
}

function HandoutDialog({ study, onClose }: { study: Study; onClose: () => void }) {
  const [priv, setPriv] = useState(false);
  const [text, setText] = useState("");
  useEffect(() => { let live = true; groupHandout(study, { includePrivate: priv }).then((t) => live && setText(t)); return () => { live = false; }; }, [study, priv]);
  return (
    <Dialog title="Small-group handout" center wide onClose={onClose}
      footer={<><button className="btn" onClick={() => { void navigator.clipboard?.writeText(text); toast("Copied handout"); }}>Copy</button><button className="btn dark" onClick={() => { download(`${slug(study.name)}-handout.md`, text); toast("Exported handout"); }}>Download .md</button></>}>
      <p className="tiny">Read, Observe, Discuss and Reflect prompts from this study. <strong>Your private notes are left out</strong> unless you include them.</p>
      <label style={{ display: "flex", gap: 10, alignItems: "center", margin: "10px 0" }}><input type="checkbox" checked={priv} onChange={(e) => setPriv(e.target.checked)} style={{ width: 20, height: 20, accentColor: "var(--accent)" }} /> Include my note cards in the handout</label>
      <textarea className="field" readOnly style={{ minHeight: 280, fontFamily: "ui-monospace, Menlo, Consolas, monospace", fontSize: 13 }} value={text} aria-label="Handout preview" />
    </Dialog>
  );
}


function TemplateCard({ t, onDone }: { t: StudyTemplate; onDone: () => void }) {
  const faces = t.cards.filter((c) => c.kind === "person" && c.personId).map((c) => c.personId!);
  const counts = { passages: t.cards.filter((c) => c.kind === "passage").length, people: faces.length, prompts: t.cards.filter((c) => c.kind === "prompt").length };
  return (
    <button className="start-card2" onClick={() => { startFromTemplate(t); onDone(); toast(`Created “${t.name}” as a new study`); }}>
      <span className="sc2-art">
        <img className="sc2-cover" src={t.image} alt="" loading="lazy" />
        <span className="sc2-faces">{faces.slice(0, 4).map((f) => <img key={f} src={portrait(f)} alt="" />)}</span>
        {t.links.length === 0 && <span className="sc2-flag"><Wand2 size={12} /> Try Auto-connect</span>}
      </span>
      <span className="sc2-tx">
        <small className="sc2-kicker">Example study</small>
        <strong>{t.name}</strong>
        <span>{t.blurb}</span>
        <span className="sc2-meta">{counts.people > 0 && <i>{counts.people} people</i>}<i>{counts.passages} passages</i><i>{counts.prompts} prompts</i><i>{t.links.length} links</i></span>
      </span>
    </button>
  );
}
