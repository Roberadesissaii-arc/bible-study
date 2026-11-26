// The Reader's two listening experiences, side by side but independent:
//   Scripture Audio — the chapter word for word (a recorded narration, or the device's voice)
//   Bible Cinema    — a dramatized adaptation of the story, when one exists
// The choice is remembered.
import type { ReactNode, RefObject } from "react";
import { BookOpenText, Clapperboard } from "lucide-react";
import { episodeFor } from "@/content/cinema";
import { setListenMode, useListenMode } from "@/lib/listen";
import { CinemaPanel, NotProduced } from "./CinemaPlayer";

export function ListenModes({ book, bookName, ch, root, scripture }: { book: string; bookName: string; ch: number; root: RefObject<HTMLElement | null>; scripture: ReactNode }) {
  const mode = useListenMode();
  const ep = episodeFor(book, ch);
  return (
    <div className="listen">
      <div className="listen-switch segmented" role="radiogroup" aria-label="Listening mode">
        <button role="radio" aria-checked={mode === "scripture"} onClick={() => setListenMode("scripture")}><BookOpenText size={15} /> Scripture Audio</button>
        <button role="radio" aria-checked={mode === "cinema"} onClick={() => setListenMode("cinema")}>
          <Clapperboard size={15} /> Bible Cinema{ep ? <span className="listen-dot" aria-label="(an episode is in production for this chapter)" /> : null}
        </button>
      </div>
      {mode === "scripture" ? scripture : ep ? <CinemaPanel key={ep.id} ep={ep} book={book} ch={ch} root={root} /> : <NotProduced bookName={bookName} ch={ch} />}
    </div>
  );
}
