import { AArrowDown, AArrowUp, BookOpenText, Focus, Hash, Keyboard as KeyboardIcon, Users } from "lucide-react";
import { Dialog } from "./Dialog";
import { TEXT_SIZES, prefsStore, useStore, type Prefs } from "@/lib/store";
import { EDITIONS, getEdition } from "@/lib/corpus";

const WIDTHS: { v: Prefs["width"]; label: string; px: string }[] = [
  { v: "narrow", label: "Narrow", px: "560px" }, { v: "medium", label: "Comfortable", px: "680px" }, { v: "wide", label: "Wide", px: "820px" },
];

function Row({ icon, title, hint, children }: { icon: React.ReactNode; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="set-row">
      <span className="set-ic" aria-hidden>{icon}</span>
      <span className="set-tx"><strong>{title}</strong>{hint && <span>{hint}</span>}</span>
      <span className="set-ctl">{children}</span>
    </div>
  );
}

export function SettingsDialog({ onClose }: { onClose: () => void }) {
  const p = useStore(prefsStore);
  const set = (patch: Partial<Prefs>) => prefsStore.set((s) => ({ ...s, ...patch }));
  const ed = getEdition(p.edition);
  const px = TEXT_SIZES[p.textSize];
  const widthPx = WIDTHS.find((w) => w.v === p.width)?.px ?? "680px";
  return (
    <Dialog title="Reading settings" onClose={onClose} footer={<><span className="tiny" style={{ marginRight: "auto", alignSelf: "center" }}>Saved on this device</span><button className="btn dark" onClick={onClose}>Done</button></>}>
      <div className="settings">
        <div className="set-preview" style={{ ["--pv-w" as string]: widthPx }}>
          <span className="eyebrow">Preview · Hebrews 11:1</span>
          <p className="scripture" style={{ fontSize: px }}>{p.verseNumbers && <sup className="vn">1</sup>}Now faith is assurance of things hoped for, proof of things not seen.</p>
        </div>

        <section className="set-group" aria-labelledby="set-text">
          <h3 id="set-text">Text</h3>
          <div className="set-size">
            <button className="icon-btn sm" aria-label="Smaller text" disabled={p.textSize === 0} onClick={() => set({ textSize: p.textSize - 1 })}><AArrowDown size={16} /></button>
            <input className="range" type="range" min={0} max={TEXT_SIZES.length - 1} value={p.textSize} aria-label="Text size" aria-valuetext={`${px} pixels`} onChange={(e) => set({ textSize: Number(e.target.value) })} />
            <button className="icon-btn sm" aria-label="Larger text" disabled={p.textSize === TEXT_SIZES.length - 1} onClick={() => set({ textSize: p.textSize + 1 })}><AArrowUp size={16} /></button>
            <span className="set-px">{px}px</span>
          </div>
          <div className="set-line">
            <span className="lbl" id="lw-l">Line length</span>
            <div className="segmented" role="radiogroup" aria-labelledby="lw-l">
              {WIDTHS.map((w) => <button key={w.v} role="radio" aria-checked={p.width === w.v} onClick={() => set({ width: w.v })}>{w.label}</button>)}
            </div>
          </div>
        </section>

        <section className="set-group" aria-labelledby="set-view">
          <h3 id="set-view">Reading view</h3>
          <Row icon={<Hash size={17} />} title="Verse numbers" hint="Small numbers before each verse">
            <input className="switch" type="checkbox" role="switch" aria-label="Show verse numbers" checked={p.verseNumbers} onChange={(e) => set({ verseNumbers: e.target.checked })} />
          </Row>
          <Row icon={<Users size={17} />} title="People profiles" hint="Underline names in the text; hover to see who they are">
            <input className="switch" type="checkbox" role="switch" aria-label="Link names to people profiles" checked={p.nameLinks !== false} onChange={(e) => set({ nameLinks: e.target.checked })} />
          </Row>
          <Row icon={<Focus size={17} />} title="Focus mode" hint="Hides the study panel beside the text">
            <input className="switch" type="checkbox" role="switch" aria-label="Focus reading mode" checked={p.focusMode} onChange={(e) => set({ focusMode: e.target.checked })} />
          </Row>
        </section>

        <section className="set-group" aria-labelledby="set-ed">
          <h3 id="set-ed">Edition</h3>
          <Row icon={<BookOpenText size={17} />} title={`${ed.name} (${ed.abbreviation})`} hint={EDITIONS.length === 1 ? `${ed.variant}. A comparison control appears when a second edition is installed.` : ed.variant}>
            <span className="chip accent">Installed</span>
          </Row>
        </section>
      </div>
    </Dialog>
  );
}

export function HelpDialog({ onClose }: { onClose: () => void }) {
  const groups: [string, [string, string][]][] = [
    ["Everywhere", [["Ctrl / ⌘ + K  or  /", "Search"], ["?", "Show this help"], ["Alt + 1 … 8", "Go to a destination in the rail"], ["Esc", "Close dialogs and menus"]]],
    ["Reader", [["Enter / Space on a verse", "Select a verse"], ["Shift + Enter or Shift-click", "Extend the selection to a range"], ["Esc", "Clear the selection"]]],
    ["Study Studio", [["Arrow keys", "Move the focused card (Shift for larger steps)"], ["Delete", "Remove the selected card (undoable)"], ["Ctrl / ⌘ + Z", "Undo"], ["Ctrl / ⌘ + Shift + Z", "Redo"], ["+ / − / 0", "Zoom in / out / Fit"]]],
  ];
  return (
    <Dialog title="Keyboard shortcuts" onClose={onClose}>
      <div className="settings">
        {groups.map(([g, rows]) => (
          <section key={g} className="set-group">
            <h3><KeyboardIcon size={14} aria-hidden /> {g}</h3>
            {rows.map(([k, d]) => <div key={g + k} className="kb-row"><span>{d}</span><span className="kbd" style={{ minWidth: 0 }}>{k}</span></div>)}
          </section>
        ))}
      </div>
    </Dialog>
  );
}
