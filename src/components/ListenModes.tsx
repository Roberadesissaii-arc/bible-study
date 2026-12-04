// The Reader's listening experiences, side by side but independent:
//   Scripture Audio — the chapter word for word (a recorded narration, or the device's voice)
//   Bible Cinema    — a dramatized adaptation of the story, when one exists
//   The Big Picture — a short cinematic trailer for the whole book, on every chapter of a book that has one
// The choice is remembered. So is the player's size: a compact strip above the text (the default, so Scripture is on
// screen as soon as the chapter opens) or the full card. Both are the same player, so switching never stops the sound.
import { useId, type ReactNode, type RefObject } from "react";
import { BookOpenText, ChevronDown, ChevronUp, Clapperboard, Film, Headphones } from "lucide-react";
import type { ListenData } from "@/lib/listenData";
import { withThumb } from "@/content/chapter-images";
import { setListenExpanded, setListenMode, useListenExpanded, useListenMode } from "@/lib/listen";
import { CinemaPanel, NotProduced } from "./CinemaPlayer";
import { SkeletonControls } from "./DramaPlayer";

/** while the listen data loads (lib/listenData.ts): the switch and a player-shaped placeholder, so nothing jumps */
/** art: the chapter's picture, drawn at once (it is the page's largest image, F15) */
export function ListenSkeleton({ art }: { art?: string } = {}) {
  const expanded = useListenExpanded();
  return (
    <div className={`listen${expanded ? "" : " is-compact"}`} aria-busy="true" aria-label="Loading the listening options">
      <div className="listen-top" aria-hidden>
        <div className="listen-switch segmented">
          <button disabled><BookOpenText size={15} /> <span className="ls-long">Scripture Audio</span><span className="ls-short">Scripture</span></button>
          <button disabled><Clapperboard size={15} /> <span className="ls-long">Bible Cinema</span><span className="ls-short">Cinema</span></button>
        </div>
        <SizeToggle expanded={expanded} disabled />
      </div>
      <section className="drama is-loading" aria-hidden>
        {art && <img className="drama-art own" {...withThumb(art)} alt="" fetchPriority="high" />}
        <div className="drama-shade" />
        <div className="drama-head">
          <span className="drama-kicker"><Headphones size={14} /> Loading…</span>
          <h2><span className="sk-text">Loading the chapter</span></h2>
          <p><span className="sk-text">The narrated chapter and the dramatized episode are on their way.</span></p>
        </div>
        <SkeletonControls />
      </section>
    </div>
  );
}

export function ListenModes({ data, book, bookName, ch, root, scripture, next }: { data: ListenData; book: string; bookName: string; ch: number; root: RefObject<HTMLElement | null>; scripture: ReactNode; next?: { book: string; ch: number; go: () => void } }) {
  const { episodeFor, trailerFor } = data;
  const chosen = useListenMode();
  const ep = episodeFor(book, ch);
  // for "Next chapter" in Bible Cinema: the next chapter's episode, if it has one
  const nextEp = next ? episodeFor(next.book, next.ch) : undefined;
  const trailer = trailerFor(book);
  // a book without a trailer shows Scripture Audio for the trailer choice
  const mode = chosen === "trailer" && !trailer ? "scripture" : chosen;
  const expanded = useListenExpanded();
  const body = useId();
  return (
    <div className={`listen${expanded ? "" : " is-compact"}`}>
      <div className="listen-top">
        <div className={`listen-switch segmented${trailer ? " three" : ""}`} role="radiogroup" aria-label="Listening mode">
          <button role="radio" aria-checked={mode === "scripture"} aria-label="Scripture Audio" onClick={() => setListenMode("scripture")}><BookOpenText size={15} /> <span className="ls-long">Scripture Audio</span><span className="ls-short" aria-hidden>Scripture</span></button>
          <button role="radio" aria-checked={mode === "cinema"} aria-label="Bible Cinema" onClick={() => setListenMode("cinema")}>
            <Clapperboard size={15} /> <span className="ls-long">Bible Cinema</span><span className="ls-short" aria-hidden>Cinema</span>{ep ? <span className="listen-dot" aria-label="(an episode is in production for this chapter)" /> : null}
          </button>
          {trailer && <button role="radio" aria-checked={mode === "trailer"} aria-label="The Big Picture" title={`${bookName} in brief: what the whole book is about`} onClick={() => setListenMode("trailer")}><Film size={15} /> <span className="ls-long">The Big Picture</span><span className="ls-short" aria-hidden>Big Picture</span></button>}
        </div>
        <SizeToggle expanded={expanded} controls={body} />
      </div>
      <div id={body} className="listen-body">
        {mode === "scripture" ? scripture
          : mode === "trailer" && trailer ? <CinemaPanel key={trailer.id} ep={trailer} book={book} ch={0} root={root} />
          : ep ? <CinemaPanel key={ep.id} ep={ep} book={book} ch={ch} root={root} next={nextEp && next ? { id: nextEp.id, go: next.go } : undefined} /> : <NotProduced bookName={bookName} ch={ch} />}
      </div>
    </div>
  );
}

/** Full player ⇄ compact strip: a disclosure button. Its name stays "Full player"; aria-expanded says whether it is open
 *  (on phones the words are visually hidden, not removed, so the name is the same everywhere). */
function SizeToggle({ expanded, controls, disabled }: { expanded: boolean; controls?: string; disabled?: boolean }) {
  return (
    <button type="button" className="listen-size" aria-expanded={expanded} aria-controls={controls} disabled={disabled}
      title={expanded ? "Back to the compact player" : "Open the full player"} onClick={() => setListenExpanded(!expanded)}>
      <span className="ls-size-in">{expanded ? <ChevronUp size={16} aria-hidden /> : <ChevronDown size={16} aria-hidden />}
      <span className="ls-size-label">Full player</span></span>
    </button>
  );
}
