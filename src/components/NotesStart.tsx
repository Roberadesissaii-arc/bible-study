// The Notes & Saves starting pages: what a study notebook is for, how to fill it, and an example built from the real
// text (clearly marked as an example). One for each tab: notes, highlights, bookmarks.
import { Link } from "react-router-dom";
import { ArrowRight, Bookmark, Check, BookOpen, Highlighter, MousePointerClick, PenLine, Sparkles } from "lucide-react";
import { PassageText } from "./PassageText";
import { R } from "@/lib/refs";

export function NotesStart() {
  return (
    <section className="nb-start" aria-labelledby="nb-start-h">
      <div className="nb-hero">
        <img className="nb-hero-art" src="/covers/HEB.webp" alt="" aria-hidden />
        <div className="nb-hero-shade" aria-hidden />
        <span className="nb-kicker"><PenLine size={13} /> Your study notebook</span>
        <h2 id="nb-start-h">Write what you <span className="serif">notice</span></h2>
        <p>Every note is tied to the verses it is about, so you can find it again — and see it in the margin when you come back.</p>
        <ol className="nb-steps">
          <li><i><MousePointerClick size={15} /></i><span><b>Select a verse or a range</b> in the Reader</span></li>
          <li><i><Sparkles size={15} /></i><span><b>Add a note</b> — write it, or let the AI draft the title, note and tags</span></li>
          <li><i><PenLine size={15} /></i><span><b>Write it on the page</b> — your note in the margin, in handwriting</span></li>
        </ol>
        <div className="nb-actions">
          <Link className="btn primary" to="/read/hebrews/11">Start in Hebrews 11 <ArrowRight size={16} /></Link>
          <Link className="btn nb-ghost" to="/read"><BookOpen size={16} /> Open the Reader</Link>
        </div>
      </div>

      {/* an example note, built from the real text of Daniel 3:17–18 */}
      <div className="nb-example" aria-label="Example note">
        <span className="nb-example-tag">Example</span>
        <article className="nb-note">
          <div className="nb-note-head"><h3>But if not</h3><span className="chip accent">Daniel 3:17–18</span></div>
          <blockquote className="scripture nb-quote"><PassageText refValue={R("Daniel 3:17-18")} max={2} /></blockquote>
          <p>They trust God can save them — and still won’t bow if he doesn’t. Faith that doesn’t depend on the outcome.</p>
          <div className="nb-note-foot"><span className="tiny">#faith #courage #daniel</span><span className="nb-ai"><Sparkles size={12} /> AI-assisted</span></div>
        </article>
        <div className="nb-margin" aria-hidden>
          <svg viewBox="0 0 90 60"><path d="M84 8 C 60 6, 30 18, 10 46" /><path d="M10 46 l 2 -11 M10 46 l 10 -5" /></svg>
          <span>would I still trust?</span>
        </div>
      </div>
    </section>
  );
}

export function HighlightsStart() {
  return (
    <section className="nb-mini">
      {/* a page of Psalm 23 with verse 1 marked by a highlighter pen (illustration) */}
      <div className="nb-mini-art" aria-hidden>
        <div className="nb-page">
          <span className="nb-page-head">Psalm 23</span>
          <blockquote className="scripture nb-hl">
            <PassageText refValue={R("Psalm 23:1")} className="nb-marked" />
            <PassageText refValue={R("Psalm 23:2-3")} className="nb-rest" />
          </blockquote>
          <span className="nb-page-tag"><Highlighter size={12} /> Highlighted</span>
        </div>
      </div>
      <div className="nb-mini-text">
        <span className="nb-kicker dark"><Highlighter size={13} /> Highlights</span>
        <h3>Mark the verses that <span className="serif">stay with you</span></h3>
        <p>Select verses in the Reader and choose <b>Highlight</b>. They gather here, with their words, ready to open again.</p>
        <ul className="nb-points">
          <li><Check size={14} /> Saved with the words, not just the reference</li>
          <li><Check size={14} /> Marked on the page whenever you come back</li>
          <li><Check size={14} /> Kept on this device, or synced when you sign in</li>
        </ul>
        <Link className="btn primary" to="/read/psalms/23">Open Psalm 23 <ArrowRight size={16} /></Link>
      </div>
    </section>
  );
}

export function BookmarksStart() {
  return (
    <section className="nb-mini">
      <div className="nb-mini-art nb-ribbons" aria-hidden>
        <span className="nb-book"><Bookmark size={34} /></span>
        <span className="nb-ref r1">John 3:16</span><span className="nb-ref r2">Romans 8:28</span><span className="nb-ref r3">Philippians 4:6</span>
      </div>
      <div className="nb-mini-text">
        <span className="nb-kicker dark"><Bookmark size={13} /> Bookmarks</span>
        <h3>Keep the verses you want to <span className="serif">learn</span></h3>
        <p>Select verses in the Reader and choose <b>Bookmark</b>. Bookmarks feed your review queue in Practice &amp; Review.</p>
        <ul className="nb-points">
          <li><Check size={14} /> One click back to the verse in the Reader</li>
          <li><Check size={14} /> Practise them as cards until you know them</li>
          <li><Check size={14} /> Kept on this device, or synced when you sign in</li>
        </ul>
        <Link className="btn primary" to="/read/john/3">Open John 3 <ArrowRight size={16} /></Link>
      </div>
    </section>
  );
}
