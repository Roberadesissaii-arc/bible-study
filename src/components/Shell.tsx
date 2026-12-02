import { ErrorBoundary } from "@/components/ErrorBoundary";
import { usePageTitle } from "@/lib/titles";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, ChevronRight, Clock, Keyboard, Menu, Search, SlidersHorizontal, X } from "lucide-react";
import { BRAND } from "@/brand";
import { NAV, navFor } from "@/nav";
import { UiContext } from "@/ui";
import { readingStore, useStore, useSaveError } from "@/lib/store";
import { formatRef, getBook, refToPath } from "@/lib/refs";
import { PassagePicker } from "./PassagePicker";
import { SearchDialog } from "./SearchDialog";
import { GuidePanel } from "./GuidePanel";
import { HelpDialog, SettingsDialog } from "./SettingsDialogs";
import { useAccount } from "@/lib/account";
import { StudyNotifications, useStudyNotifications } from "./StudyNotifications";
import { Toasts } from "./Toast";
import { AiHand } from "./AiHand";
import { UserInk } from "./UserInk";
import { AiOrb } from "./AiOrb";
import { AccountMenu } from "./AccountMenu";
import { AuthDialog } from "./AuthDialog";
import { trackPage } from "@/lib/usage";
import { Wordmark } from "./Wordmark";
import { stopSpeaking } from "@/lib/speech";

function Rail({ onHelp }: { onHelp: () => void }) {
  const { pathname } = useLocation();
  return (
    <nav className="rail" aria-label="Primary">
      <Link to="/" className="rail-logo" aria-label={`${BRAND.name} home`}><Wordmark size={15} /></Link>
      <div className="rail-nav">
        {NAV.map((n) => {
          const Icon = n.icon;
          const active = n.match(pathname);
          return (
            <NavLink key={n.to} to={n.to} className="rail-btn" aria-label={n.label} aria-current={active ? "page" : undefined}>
              <Icon size={19} strokeWidth={1.9} />
              <span className="tip" aria-hidden>{n.label}</span>
            </NavLink>
          );
        })}
      </div>
      <div className="rail-util">
        <button className="rail-btn" aria-label="Keyboard shortcuts" onClick={onHelp}><Keyboard size={18} strokeWidth={1.9} /><span className="tip" aria-hidden>Keyboard shortcuts</span></button>
        <AccountMenu where="rail" />
      </div>
    </nav>
  );
}

/* phones: a floating menu bar at the bottom instead of the side rail. Profile (the account and Reading settings) opens
   from the settings button at the top; Practice and Huddle are shortcuts on Home. */
const TABS: [string, string][] = [["/", "Home"], ["/read", "Read"], ["/library", "Library"], ["/notes", "Notes"], ["/plans", "Plans"]];
function TabBar() {
  const { pathname } = useLocation();
  return (
    <nav className="tabbar" aria-label="Main">
      {TABS.map(([to, label]) => {
        const n = NAV.find((x) => x.to === to)!;
        const Icon = n.icon;
        return <NavLink key={to} to={to} aria-label={n.label} aria-current={n.match(pathname) ? "page" : undefined}><span className="tb-ic"><Icon size={21} strokeWidth={1.9} /></span><span>{label}</span></NavLink>;
      })}
    </nav>
  );
}

function RecentsMenu() {
  const recents = useStore(readingStore, (s) => s.recents);
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    document.addEventListener("mousedown", down); document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key); };
  }, [open]);
  return (
    <div ref={wrap} style={{ position: "relative" }} className="recent-btn">
      <button ref={btn} className="top-round" aria-label="Recently opened" aria-haspopup="true" aria-expanded={open} onClick={() => setOpen((o) => !o)}><Clock size={18} /></button>
      {open && (
        <div className="popover" style={{ right: 0, top: 50 }} role="menu" aria-label="Recently opened passages">
          <div className="eyebrow menu-title">Recently opened</div>
          {recents.length === 0 && <p className="tiny" style={{ padding: "6px 12px 10px" }}>Nothing yet. Open a chapter in the Reader and it will appear here.</p>}
          {recents.map((r) => (
            <Link key={`${r.ref.book}.${r.ref.ch}`} role="menuitem" className="menu-item" to={refToPath(r.ref)} onClick={() => setOpen(false)}>
              <span>{formatRef(r.ref)}</span><small>{new Date(r.at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</small>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

/** while a page's own file loads (App.tsx lazy routes): a quiet page-shaped placeholder */
function PageLoading() {
  return <div className="page" aria-busy="true" aria-label="Loading"><div className="skeleton">{Array.from({ length: 6 }, (_, i) => <i key={i} style={{ width: `${60 + ((i * 37) % 35)}%` }} />)}</div></div>;
}

export default function Shell() {
  const account = useAccount();
  const inbox = useStudyNotifications(account.status === "signed-in" ? account.uid : null);
  const { pathname } = useLocation();
  usePageTitle(pathname);
  const nav = useNavigate();
  const last = useStore(readingStore, (s) => s.last);
  const saveErr = useSaveError();
  const [dlg, setDlg] = useState<null | "search" | "picker" | "ask" | "settings" | "help">(null);
  const [searchSeed, setSearchSeed] = useState("");
  const [drawer, setDrawer] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const drawerWasOpen = useRef(false);
  const first = useRef(true);

  const ui = useMemo(() => ({
    openSearch: (q = "") => { setSearchSeed(q); setDlg("search"); },
    openPicker: () => setDlg("picker"), openAsk: () => setDlg((d) => (d === "ask" ? null : "ask")), openSettings: () => setDlg("settings"), openHelp: () => setDlg("help"),
  }), []);
  const close = useCallback(() => setDlg(null), []);

  // closing the drawer returns focus to the button that opened it
  useEffect(() => {
    if (drawer) { drawerWasOpen.current = true; requestAnimationFrame(() => document.querySelector<HTMLElement>(".drawer a")?.focus()); }
    else if (drawerWasOpen.current) { drawerWasOpen.current = false; menuBtn.current?.focus(); }
  }, [drawer]);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setDrawer(false);
    stopSpeaking();
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); ui.openSearch(); return; }
      if (typing || e.ctrlKey || e.metaKey) return;
      if (e.altKey && /^[1-8]$/.test(e.key)) { e.preventDefault(); nav(NAV[Number(e.key) - 1].to); return; }
      if (e.key === "?") { e.preventDefault(); setDlg("help"); }
      if (e.key === "/" ) { e.preventDefault(); ui.openSearch(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [nav, ui]);

  const here = navFor(pathname);
  const tabs = !pathname.startsWith("/play/"); // a Huddle game keeps the whole phone screen
  useEffect(() => { trackPage(pathname, here.label); }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  const ctxLabel = last ? formatRef({ ...last, v1: undefined, v2: undefined, ch2: undefined }) : BRAND.context;
  const mac = typeof navigator !== "undefined" && /Mac/i.test(navigator.platform);

  return (
    <UiContext.Provider value={ui}>
      <a href="#main" className="sr-only" onClick={(e) => { e.preventDefault(); mainRef.current?.focus(); }}>Skip to content</a>
      <div className={`app${tabs ? " has-tabs" : ""}`}>
        <Rail onHelp={ui.openHelp} />
        <div className="workspace">
          <header className="topbar">
            <button ref={menuBtn} className="top-round menu-btn" aria-label="Open navigation" aria-expanded={drawer} onClick={() => setDrawer(true)}><Menu size={19} /></button>
            <button className="pill" onClick={ui.openPicker} aria-label={`Choose passage. Current: ${ctxLabel}`} aria-haspopup="dialog">
              {/* the open book's cover in the circle (its first letters show if the picture can't load) */}
              <span className={`badge${last ? " has-cover" : ""}`} aria-hidden>
                {last ? (getBook(last.book)?.name ?? "Bi").replace(/\s/g, "").slice(0, 2) : "Bi"}
                {last && <img key={last.book} src={`/covers/thumb/${last.book}.webp`} alt="" decoding="async" onError={(e) => { e.currentTarget.style.display = "none"; }} />}
              </span>
              <span className="ctx-label">{ctxLabel}</span>
              <ChevronDown size={16} aria-hidden />
            </button>
            <div className="crumb crumb-wrap" aria-label="Breadcrumb"><ChevronRight size={16} aria-hidden /><span aria-current="page">{pathname.startsWith("/check") ? "System check" : pathname.startsWith("/me") ? "Profile" : pathname.startsWith("/admin") ? "Usage dashboard" : here.label}</span></div>
            <div className="spacer" />
            <RecentsMenu />
            <button className="top-round" aria-label="Reading settings" title="Reading settings" aria-haspopup="dialog" aria-expanded={dlg === "settings"} onClick={ui.openSettings}><SlidersHorizontal size={18} /></button>
            {/* phones: the same icon opens Profile, where Reading settings and the account are */}
            <Link className="top-round me-link" to="/me" aria-label="Settings and profile" title="Settings and profile" aria-current={pathname === "/me" ? "page" : undefined}><SlidersHorizontal size={18} /></Link>
            <button className="search-pill" onClick={() => ui.openSearch()} aria-label="Search passages, guides and plans">
              <Search size={18} aria-hidden /><span className="t">Search passages, guides…</span>
              <span className="keys" aria-hidden><span className="kbd">{mac ? "⌘" : "Ctrl"}</span><span className="kbd">K</span></span>
            </button>
            <button className={`ask-pill${dlg === "ask" ? " open" : ""}`} onClick={ui.openAsk} aria-haspopup="dialog" aria-expanded={dlg === "ask"}><AiOrb size={32} /><span className="t">Study Guide</span></button>
          </header>
          <main id="main" ref={mainRef} tabIndex={-1} style={{ outline: "none", flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "clip" }}>
            {saveErr && <div role="alert" className="tiny" style={{ margin: "0 var(--pad) 8px", color: "var(--danger)" }}>This device could not save your latest changes ({saveErr}). Export your data from Notes &amp; Saves to keep a copy.</div>}
            <ErrorBoundary resetKey={pathname}><Suspense fallback={<PageLoading />}><Outlet context={inbox} /></Suspense></ErrorBoundary>
          </main>
        </div>
      </div>

      {tabs && <TabBar />}
      {drawer && (
        <>
          <div className="drawer-scrim" onClick={() => setDrawer(false)} />
          <nav className="drawer" aria-label="Primary" onKeyDown={(e) => e.key === "Escape" && setDrawer(false)}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 6px 10px" }}>
              <span className="rail-logo" style={{ width: 42, height: 42 }}><Wordmark size={13} /></span>
              <button className="icon-btn sm" style={{ background: "#262626", borderColor: "transparent", color: "#fff" }} aria-label="Close navigation" onClick={() => setDrawer(false)}><X size={16} /></button>
            </div>
            {NAV.map((n) => { const I = n.icon; return <NavLink key={n.to} to={n.to} aria-current={n.match(pathname) ? "page" : undefined} onClick={() => setDrawer(false)}><I size={20} />{n.label}</NavLink>; })}
            <div className="grow" /><hr />
            <button className="nav" onClick={() => { setDrawer(false); ui.openHelp(); }}><Keyboard size={20} />Keyboard help</button>
            <AccountMenu where="drawer" onDone={() => setDrawer(false)} />
          </nav>
        </>
      )}

      {dlg === "search" && <SearchDialog onClose={close} seed={searchSeed} />}
      {dlg === "picker" && <PassagePicker onClose={close} />}
      {dlg === "ask" && <GuidePanel onClose={close} />}
      {dlg === "settings" && <SettingsDialog onClose={close} />}
      {dlg === "help" && <HelpDialog onClose={close} />}
      <StudyNotifications key={account.uid} inbox={inbox} />
      <Toasts />
      <AiHand />
      <UserInk />
      <AuthDialog />
    </UiContext.Provider>
  );
}
