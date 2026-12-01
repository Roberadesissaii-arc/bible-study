import { Check, Keyboard as KeyboardIcon } from "lucide-react";
import { Dialog } from "./Dialog";
import { TEXT_SIZES, prefsStore, useStore, type Prefs } from "@/lib/store";
import { getEdition } from "@/lib/corpus";
import { setBackgroundMusic, setContinuous, setFollowAlong, useBackgroundMusic, useContinuous, useFollowAlong } from "@/lib/listen";

const WIDTHS: { v: Prefs["width"]; label: string; pv: string }[] = [
  { v: "narrow", label: "Narrow", pv: "72%" }, { v: "medium", label: "Comfortable", pv: "86%" }, { v: "wide", label: "Wide", pv: "100%" },
];

/** one row of a grouped list: a title (and a line under it), the control on the right; the whole row toggles a switch */
function Toggle({ title, hint, label, checked, onChange }: { title: string; hint: string; label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="rs-row">
      <span className="rs-tx"><strong>{title}</strong><span>{hint}</span></span>
      <input className="switch rs-switch" type="checkbox" role="switch" aria-label={label} checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}
function Group({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  const id = `rs-${title.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <section className="rs-group" aria-labelledby={id}>
      <h3 className="rs-h" id={id}>{title}</h3>
      <div className="rs-card">{children}</div>
      {note && <p className="rs-note">{note}</p>}
    </section>
  );
}

export function SettingsDialog({ onClose }: { onClose: () => void }) {
  const p = useStore(prefsStore);
  const set = (patch: Partial<Prefs>) => prefsStore.set((s) => ({ ...s, ...patch }));
  const ed = getEdition(p.edition);
  const px = TEXT_SIZES[p.textSize];
  const pct = (p.textSize / (TEXT_SIZES.length - 1)) * 100;
  const continuous = useContinuous(), follow = useFollowAlong(), music = useBackgroundMusic();
  return (
    <Dialog title="Reading settings" center onClose={onClose} footer={<><span className="rs-saved">Saved on this device</span><button className="btn primary" onClick={onClose}>Done</button></>}>
      <div className="rs">
        <Group title="Text">
          <div className="rs-preview" style={{ ["--pv-w" as string]: WIDTHS.find((w) => w.v === p.width)?.pv ?? "86%" }}>
            <p className="scripture" style={{ fontSize: px }}>{p.verseNumbers && <sup className="vn">1</sup>}Now faith is assurance of things hoped for, proof of things not seen.</p>
            <span className="rs-ref">Hebrews 11:1 · {px} px</span>
          </div>
          <div className="rs-row rs-size">
            <span className="rs-a sm" aria-hidden>A</span>
            <span className="rs-slider">
              <input type="range" min={0} max={TEXT_SIZES.length - 1} step={1} value={p.textSize} aria-label="Text size" aria-valuetext={`${px} pixels`}
                style={{ ["--pct" as string]: `${pct}%` }} onChange={(e) => set({ textSize: Number(e.target.value) })} />
              <span className="rs-ticks" aria-hidden>{TEXT_SIZES.map((s, i) => <i key={s} className={i <= p.textSize ? "on" : ""} />)}</span>
            </span>
            <span className="rs-a lg" aria-hidden>A</span>
          </div>
          <div className="rs-row rs-stack">
            <span className="rs-tx"><strong id="rs-lw">Line length</strong></span>
            <div className="rs-seg" role="radiogroup" aria-labelledby="rs-lw">
              {WIDTHS.map((w) => <button key={w.v} role="radio" aria-checked={p.width === w.v} onClick={() => set({ width: w.v })}>{w.label}</button>)}
            </div>
          </div>
        </Group>

        <Group title="Reading view">
          <Toggle title="Verse numbers" hint="A small number before each verse" label="Show verse numbers" checked={p.verseNumbers} onChange={(v) => set({ verseNumbers: v })} />
          <Toggle title="People profiles" hint="Names link to their profiles" label="Link names to people profiles" checked={p.nameLinks !== false} onChange={(v) => set({ nameLinks: v })} />
          <Toggle title="Focus mode" hint="Hide the study panel" label="Focus reading mode" checked={p.focusMode} onChange={(v) => set({ focusMode: v })} />
        </Group>

        <Group title="Listening" note="Background music plays only under Scripture Audio, never under Bible Cinema.">
          <Toggle title="Follow along" hint="Keep the verse being read in view" label="Follow along: scroll to the verse being heard" checked={follow} onChange={setFollowAlong} />
          <Toggle title="Next chapter" hint="Play on when one ends, in Scripture Audio and Bible Cinema" label="Play the next chapter automatically" checked={continuous} onChange={setContinuous} />
          <Toggle title="Background music" hint="A soft, slow pad under the reading" label="Background music under Scripture Audio" checked={music} onChange={setBackgroundMusic} />
        </Group>

        <Group title="Edition">
          <div className="rs-row">
            <span className="rs-tx"><strong>{ed.name}</strong><span>{ed.abbreviation} · {ed.variant}</span></span>
            <span className="rs-detail on"><Check size={17} strokeWidth={2.5} aria-hidden /> Installed</span>
          </div>
          <div className="rs-row">
            <span className="rs-tx"><strong>More editions</strong></span>
            <span className="rs-detail">Coming soon</span>
          </div>
        </Group>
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
