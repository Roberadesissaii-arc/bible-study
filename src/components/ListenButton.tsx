import { Square, Volume2 } from "lucide-react";
import { speechSupported, toggleSpeak, useSpeech, type SpeechPart } from "@/lib/speech";
import { toast } from "./Toast";

/** Listen / Stop toggle. `parts` is called on click so text is always the current passage. */
export function ListenButton({ id, parts, label = "Listen", className = "btn sm", iconOnly }: { id: string; parts: () => SpeechPart[]; label?: string; className?: string; iconOnly?: boolean }) {
  const s = useSpeech();
  const on = s.id === id;
  const ok = speechSupported();
  return (
    <button type="button" className={className} aria-pressed={on} disabled={!ok}
      title={ok ? (on ? "Stop reading aloud" : "Read aloud with your device’s voice") : "Reading aloud isn’t supported in this browser"}
      aria-label={iconOnly ? (on ? `Stop ${label.toLowerCase()}` : label) : undefined}
      onClick={() => { const p = parts(); if (!toggleSpeak(id, p) && !on) toast("Nothing to read aloud yet"); }}>
      {on ? <Square size={14} fill="currentColor" /> : <Volume2 size={15} />}
      {!iconOnly && <span>{on ? "Stop" : label}</span>}
    </button>
  );
}
