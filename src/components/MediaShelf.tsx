// The Teachings and Podcasts views on the Study Plans page. Nothing has been recorded yet, so each shows an honest
// "coming soon" start page in the Notes & Saves style: what it will be, and a layout preview made only of placeholders
// (no made-up titles or speakers). The data shape lives in src/content/teachings.ts; both lists are empty until the
// owner approves real recordings.
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Clock, GraduationCap, Headphones, Link2, MessagesSquare, Play, Podcast, ScrollText } from "lucide-react";
import { PODCAST_EPISODES, TEACHINGS } from "@/content/teachings";
import { PodcastList, TeachingList } from "./Teachings";
import { ShelfFilters } from "./ShelfFilters";

const COPY = {
  teaching: {
    art: "/covers/1JN.webp",
    icon: <GraduationCap size={13} />,
    h: <>Hear a passage <span className="serif">opened up</span></>,
    p: "Short talks on one passage or one theme, to listen to on a walk or before you read. None are published yet; they will appear here when they are ready.",
    steps: [
      [<BookOpen size={15} />, <><b>One passage or theme</b> at a time, a few minutes each</>],
      [<ScrollText size={15} />, <><b>Scripture read as written</b>, the teaching clearly labelled as teaching</>],
      [<Link2 size={15} />, <><b>Linked to the plans</b>, so a session can point to its talk</>],
    ],
  },
  podcast: {
    art: "/covers/COL.webp",
    icon: <Podcast size={13} />,
    h: <>Talk it <span className="serif">through</span></>,
    p: "Longer conversations about the Bible, in episodes. None are published yet; they will appear here when they are ready.",
    steps: [
      [<MessagesSquare size={15} />, <><b>Conversations</b> that take a book or a question slowly</>],
      [<ScrollText size={15} />, <><b>Every quotation checked</b> against the World English Bible</>],
      [<Headphones size={15} />, <><b>Episodes in order</b>, with the passages to read alongside</>],
    ],
  },
} as const;

export function MediaShelf({ kind }: { kind: "teaching" | "podcast" }) {
  // real teachings exist: show them; podcasts (none yet) keep the coming-soon page
  if (kind === "teaching" && TEACHINGS.length) return <TeachingList />;
  if (kind === "podcast" && PODCAST_EPISODES.length) return <PodcastList />;
  const c = COPY[kind];
  return (
    <>
    {/* the same filter bar as Plans and Teachings; nothing to filter until episodes exist */}
    <ShelfFilters noun={kind === "podcast" ? ["episode", "episodes"] : ["teaching", "teachings"]} books={[]} testament="all" setTestament={() => {}} book="all" setBook={() => {}} shown={0} />
    <section className="nb-start ms-start" aria-labelledby="ms-h">
      <div className="nb-hero">
        <img className="nb-hero-art" src={c.art} alt="" aria-hidden />
        <div className="nb-hero-shade" aria-hidden />
        <span className="nb-kicker">{c.icon} Coming soon</span>
        <h2 id="ms-h">{c.h}</h2>
        <p>{c.p}</p>
        <ol className="nb-steps">
          {c.steps.map(([icon, text], i) => <li key={i}><i>{icon}</i><span>{text}</span></li>)}
        </ol>
        <div className="nb-actions">
          <Link className="btn primary" to="/plans">Browse study plans <ArrowRight size={16} /></Link>
          <Link className="btn nb-ghost" to="/read"><Headphones size={16} /> Listen in the Reader</Link>
        </div>
      </div>

      {/* a layout preview made only of placeholders: no title, speaker or episode is made up */}
      <div className="nb-example ms-example" aria-label={`Preview of how a ${kind} will look`}>
        <span className="nb-example-tag">Layout preview</span>
        <article className={`ms-card ${kind}`} aria-hidden>
          <div className="ms-art">
            <span className="ms-kind">{kind === "teaching" ? <><GraduationCap size={12} /> Teaching</> : <><Podcast size={12} /> Episode</>}</span>
          </div>
          <div className="ms-body">
            <i className="ms-line w80" /><i className="ms-line w55" />
            <div className="ms-chips"><span className="ms-chip"><BookOpen size={12} /> Passage</span><span className="ms-chip"><Clock size={12} /> Length</span></div>
            <div className="ms-player">
              <span className="ms-play"><Play size={16} fill="currentColor" /></span>
              <span className="ms-wave">{WAVE.map((h, i) => <i key={i} style={{ height: `${h}%` }} className={i < 14 ? "on" : ""} />)}</span>
            </div>
          </div>
        </article>
        <p className="ms-caption">{kind === "teaching" ? "Each teaching: its passage, its length, a player and the questions to take away." : "Each episode: its number, the passages, its length and a player."}</p>
      </div>
    </section>
    </>
  );
}

const WAVE = [30, 55, 40, 70, 50, 85, 60, 45, 75, 35, 65, 90, 55, 40, 70, 50, 30, 60, 80, 45, 35, 65, 50, 40, 25, 55, 70, 45, 30, 50];
