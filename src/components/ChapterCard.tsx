// The listening card at the top of every chapter in the Bible Reader: the book's artwork, the chapter's title and
// summary, and the chapter read aloud with the device's own voice (free). The verse being read lights up in the text
// and can be followed. Chapters with a recorded narration show the DramaPlayer instead (same look).
import { useEffect, useState, type RefObject } from "react";
import { FastForward, Headphones, Pause, Play, Rewind } from "lucide-react";
import { speechSupported, stopSpeaking, toggleSpeak, useSpeech } from "@/lib/speech";
import { chapterImage } from "@/content/chapter-images";

type Titles = Record<string, [string, string][]>;
let titles: Titles | null = null;
const loadTitles = () => import("@/data/chapter-titles.json").then((m) => { titles = m.default as unknown as Titles; return titles; });
/** a chapter's title and one-line summary (written for the app; not Scripture) */
export function useChapterTitle(book: string, ch: number): [string, string] | null {
  const [t, setT] = useState<Titles | null>(titles);
  useEffect(() => { if (!t) void loadTitles().then(setT); }, [t]);
  return t?.[book]?.[ch - 1] ?? null;
}

export function ChapterCard({ book, bookName, ch, verses, speechId, root }: {
  book: string; bookName: string; ch: number; verses: { v: number; text: string }[]; speechId: string; root: RefObject<HTMLElement | null>;
}) {
  const speech = useSpeech();
  const [follow, setFollow] = useState(true);
  const [hover, setHover] = useState<number | null>(null);
  const title = useChapterTitle(book, ch);
  const pic = chapterImage(book, ch);
  const playing = speech.id === speechId;
  const current = playing ? Number(speech.part) : null;
  const ix = current ? verses.findIndex((x) => x.v === current) : -1;
  const ok = speechSupported();

  // keep the verse being read in view
  useEffect(() => {
    if (!playing || !follow || !current) return;
    root.current?.querySelector<HTMLElement>(`[data-v="${current}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [current, playing, follow, root]);
  // stop reading when leaving the chapter
  useEffect(() => () => { if (speechId) stopSpeaking(); }, [speechId]);

  const parts = (from = 0) => verses.slice(from).map((x) => ({ key: String(x.v), text: x.text }));
  const startAt = (i: number) => { stopSpeaking(); toggleSpeak(speechId, parts(Math.max(0, Math.min(verses.length - 1, i)))); };
  const toggle = () => (playing ? stopSpeaking() : startAt(0));
  const name = title?.[0] ?? `${bookName} ${ch}`;
  const [first, ...rest] = name.split(" ");
  const longest = Math.max(1, ...verses.map((x) => x.text.length));

  return (
    <section className={`drama chapter-card${playing ? " is-playing" : ""}`} aria-label={`Listen to ${bookName} ${ch}`}>
      <img className={`drama-art${pic ? " own" : ""}`} src={pic ?? `/covers/${book}.webp`} alt="" aria-hidden />
      <div className="drama-shade" aria-hidden />
      <div className="drama-glow" aria-hidden />
      <div className="drama-head">
        <span className="drama-kicker"><Headphones size={14} /> {bookName} {ch}</span>
        <h2>{rest.length ? <>{first} <span className="serif">{rest.join(" ")}</span></> : <span className="serif">{first}</span>}</h2>
        {title && <p>{title[1]}</p>}
      </div>

      <div className="drama-main">
        <button className="drama-play" onClick={toggle} disabled={!ok} aria-label={playing ? "Stop reading" : `Read ${bookName} ${ch} aloud`}>
          {playing ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" style={{ marginLeft: 3 }} />}
        </button>
        <div className="drama-now" aria-live="polite">
          <b>{playing && current ? `Verse ${current}` : `${verses.length} verses`}</b>
          <span>{!ok ? "Reading aloud isn’t supported in this browser" : playing ? `of ${verses.length} · ${bookName} ${ch}` : "Read aloud with your device’s voice"}</span>
        </div>
        <div className="drama-eq" aria-hidden><i /><i /><i /><i /><i /></div>
        <div className="drama-skip">
          <button onClick={() => startAt(ix - 1)} disabled={!playing} aria-label="Previous verse"><Rewind size={16} /></button>
          <button onClick={() => startAt(ix + 1)} disabled={!playing} aria-label="Next verse"><FastForward size={16} /></button>
        </div>
      </div>

      <div className="dw">
        <div className="dw-wave dw-verses" role="group" aria-label="Verses" onPointerLeave={() => setHover(null)}>
          <div className={`dw-bars${verses.length > 80 ? " dense" : ""}`}>
            {verses.map((x, i) => (
              <i key={x.v} className={ix >= 0 && i <= ix ? "on" : ""} style={{ height: `${Math.max(18, Math.sqrt(x.text.length / longest) * 100)}%` }}
                onPointerEnter={() => setHover(i)} onClick={() => ok && startAt(i)} role="button" aria-label={`Read from verse ${x.v}`} tabIndex={-1} />
            ))}
          </div>
          {hover !== null && <span className="dw-tip" style={{ left: `${((hover + 0.5) / verses.length) * 100}%` }}><b>Verse {verses[hover].v}</b> click to read from here</span>}
        </div>
        <div className="drama-times"><span>{playing && current ? `Verse ${current}` : "Verse 1"}</span><span>{verses.length} verses</span></div>
      </div>

      <div className="drama-foot">
        <span className="drama-cast">Your device’s voice · World English Bible{title ? " · title and summary written for this app" : ""}</span>
        <label className="drama-follow"><input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} /><i aria-hidden /> Follow along</label>
      </div>
    </section>
  );
}
