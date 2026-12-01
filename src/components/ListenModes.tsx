// The Reader's listening experiences, side by side but independent:
//   Scripture Audio — the chapter word for word (a recorded narration, or the device's voice)
//   Bible Cinema    — a dramatized adaptation of the story, when one exists
//   The Big Picture — a short cinematic trailer for the whole book, on every chapter of a book that has one
// The choice is remembered.
import type { ReactNode, RefObject } from "react";
import { BookOpenText, Clapperboard, Film } from "lucide-react";
import { episodeFor, trailerFor } from "@/content/cinema";
import { setListenMode, useListenMode } from "@/lib/listen";
import { CinemaPanel, NotProduced } from "./CinemaPlayer";

export function ListenModes({ book, bookName, ch, root, scripture, next }: { book: string; bookName: string; ch: number; root: RefObject<HTMLElement | null>; scripture: ReactNode; next?: { book: string; ch: number; go: () => void } }) {
  const chosen = useListenMode();
  const ep = episodeFor(book, ch);
  // for "Next chapter" in Bible Cinema: the next chapter's episode, if it has one
  const nextEp = next ? episodeFor(next.book, next.ch) : undefined;
  const trailer = trailerFor(book);
  // a book without a trailer shows Scripture Audio for the trailer choice
  const mode = chosen === "trailer" && !trailer ? "scripture" : chosen;
  return (
    <div className="listen">
      <div className={`listen-switch segmented${trailer ? " three" : ""}`} role="radiogroup" aria-label="Listening mode">
        <button role="radio" aria-checked={mode === "scripture"} aria-label="Scripture Audio" onClick={() => setListenMode("scripture")}><BookOpenText size={15} /> <span className="ls-long">Scripture Audio</span><span className="ls-short" aria-hidden>Scripture</span></button>
        <button role="radio" aria-checked={mode === "cinema"} aria-label="Bible Cinema" onClick={() => setListenMode("cinema")}>
          <Clapperboard size={15} /> <span className="ls-long">Bible Cinema</span><span className="ls-short" aria-hidden>Cinema</span>{ep ? <span className="listen-dot" aria-label="(an episode is in production for this chapter)" /> : null}
        </button>
        {trailer && <button role="radio" aria-checked={mode === "trailer"} aria-label="The Big Picture" title={`${bookName} in brief: what the whole book is about`} onClick={() => setListenMode("trailer")}><Film size={15} /> <span className="ls-long">The Big Picture</span><span className="ls-short" aria-hidden>Big Picture</span></button>}
      </div>
      {mode === "scripture" ? scripture
        : mode === "trailer" && trailer ? <CinemaPanel key={trailer.id} ep={trailer} book={book} ch={0} root={root} />
        : ep ? <CinemaPanel key={ep.id} ep={ep} book={book} ch={ch} root={root} next={nextEp && next ? { id: nextEp.id, go: next.go } : undefined} /> : <NotProduced bookName={bookName} ch={ch} />}
    </div>
  );
}
