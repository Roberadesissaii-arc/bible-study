// The Study Guide's mark, copied from LIMN's AiOrb: a glossy sphere with a turning ring of light and a white
// four-point spark that twinkles. It breathes slowly, and quickly while the guide is working.
export function AiOrb({ size = 28, busy = false, className = "" }: { size?: number; busy?: boolean; className?: string }) {
  return (
    <span aria-hidden className={`ai-orb${busy ? " ai-orb-busy" : ""} ${className}`} style={{ width: size, height: size }}>
      <span className="ai-orb-sheen" />
      <svg viewBox="0 0 24 24" className="ai-spark" aria-hidden><path d="M12 1.5c.6 4.9 2.3 8.6 10.5 10.5-8.2 1.9-9.9 5.6-10.5 10.5C11.4 17.6 9.7 13.9 1.5 12 9.7 10.1 11.4 6.4 12 1.5Z" fill="#fff" /></svg>
    </span>
  );
}
