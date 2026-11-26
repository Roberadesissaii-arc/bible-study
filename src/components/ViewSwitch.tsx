// Switch the progress bar between the fine waveform and one block per verse (Scripture Audio) or line (Bible Cinema).
import { AudioWaveform, ChartNoAxesColumn } from "lucide-react";
import { setProgressView, useProgressView } from "@/lib/listen";

export function ViewSwitch() {
  const view = useProgressView();
  return (
    <span className="view-switch" role="radiogroup" aria-label="Progress bar style">
      <button role="radio" aria-checked={view === "wave"} onClick={() => setProgressView("wave")} title="Waveform" aria-label="Waveform"><AudioWaveform size={14} /></button>
      <button role="radio" aria-checked={view === "bars"} onClick={() => setProgressView("bars")} title="One bar per verse or line" aria-label="Bars"><ChartNoAxesColumn size={14} /></button>
    </span>
  );
}
