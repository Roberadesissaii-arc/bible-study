// Catches a page that fails to draw (audit F02) so one bad page never blanks the whole app.
// Two kinds of failure:
//   - a page's file couldn't load: usually a new version was published while this tab was open and the old file is
//     gone. The page reloads itself once (guarded in sessionStorage so it can never loop); if that already happened,
//     it offers a Reload button.
//   - anything else: a calm message with "Try again" and "Go to Home". Focus moves to the message so keyboard and
//     screen-reader users know what happened.
import { Component, createRef, type ReactNode } from "react";

const RELOAD_KEY = "bible-study.chunk-reload";

/** true for the errors browsers raise when a lazily loaded file is missing or is not JavaScript */
export function isChunkError(e: unknown): boolean {
  const msg = String((e as Error)?.message ?? e);
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS|Loading chunk .* failed|MIME type/i.test(msg)
    || (e as Error)?.name === "ChunkLoadError";
}

/** reload the page once for a stale file; false when it already tried (so the caller shows the message instead) */
export function reloadOnceForStaleChunk(storage: Pick<Storage, "getItem" | "setItem"> | null = safeSession(), reload: () => void = () => location.reload()): boolean {
  try {
    const last = Number(storage?.getItem(RELOAD_KEY) ?? 0);
    if (Date.now() - last < 60_000) return false; // tried within the last minute: don't loop
    storage?.setItem(RELOAD_KEY, String(Date.now()));
  } catch { return false; }
  reload();
  return true;
}
function safeSession(): Storage | null { try { return window.sessionStorage; } catch { return null; } }

interface Props { children: ReactNode; resetKey?: string }
interface State { error: unknown; stale: boolean }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null, stale: false };
  private box = createRef<HTMLDivElement>();
  static getDerivedStateFromError(error: unknown): State { return { error, stale: isChunkError(error) }; }
  componentDidCatch(error: unknown) {
    if (isChunkError(error) && reloadOnceForStaleChunk()) return;
    console.error("[page error]", error);
  }
  componentDidUpdate(prev: Props, prevState: State) {
    if (this.state.error && !prevState.error) this.box.current?.focus();
    // moving to another page clears the error
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null, stale: false });
  }
  render() {
    if (!this.state.error) return this.props.children;
    const stale = this.state.stale;
    return (
      <div className="page error-page" role="alert" aria-live="assertive" tabIndex={-1} ref={this.box}>
        <div className="error-card">
          <h1>{stale ? "A newer version is ready" : "This page couldn’t open"}</h1>
          <p>{stale ? "The app was updated while this page was open. Reload to get the latest version — your notes and progress are kept on this device." : "Something went wrong while showing this page. Your notes and progress are safe."}</p>
          <div className="error-actions">
            <button className="btn primary" onClick={() => location.reload()}>Reload</button>
            {!stale && <button className="btn" onClick={() => this.setState({ error: null, stale: false })}>Try again</button>}
            <a className="btn" href="/">Go to Home</a>
          </div>
        </div>
      </div>
    );
  }
}
