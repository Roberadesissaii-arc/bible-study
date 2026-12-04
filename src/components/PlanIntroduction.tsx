import { NarrateButton } from "./Narrate";
import { planIntroScript, type Plan, type planStats } from "@/content/plans";
import recordings from "@/content/plan-intros.json";

type Recording = { seconds: number; peaks: number[] };
const intros: Record<string, Recording> = recordings;

export function PlanIntroduction({ plan, progress, variant, className, label = "Listen to the introduction" }: {
  plan: Plan;
  progress: ReturnType<typeof planStats> & { started?: boolean };
  variant: "strip" | "hero";
  className?: string;
  label?: string;
}) {
  const id = `plan-intro-${plan.id}`;
  const recording = intros[id];
  const source = recording
    ? { recording: { src: `/plan-audio/${id}.mp3?v=${recording.seconds}`, ...recording } }
    : { script: () => planIntroScript(plan, progress) };
  return <NarrateButton id={id} role="intro" variant={variant} label={label} sub="Listen to the introduction" className={className} {...source} />;
}
