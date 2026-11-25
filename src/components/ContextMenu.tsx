// A right-click menu: opens at the pointer (or under a "⋯" button), stays inside the window, and works with the
// keyboard (arrows, Home/End, Enter, Escape). Closes on an outside click, scroll, resize or Escape.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

export interface MenuItem { label: string; icon?: ReactNode; hint?: string; danger?: boolean; run: () => void }
export type MenuEntry = MenuItem | "sep";

export function ContextMenu({ x, y, items, title, onClose }: { x: number; y: number; items: MenuEntry[]; title?: string; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x, y, ready: false });
  // keep it inside the window: flip left/up when it would spill over the edge
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect(), m = 8;
    const nx = x + r.width + m > innerWidth ? Math.max(m, x - r.width) : x;
    const ny = y + r.height + m > innerHeight ? Math.max(m, y - r.height) : y;
    setPos({ x: nx, y: ny, ready: true });
    el.querySelector<HTMLButtonElement>("[role=menuitem]")?.focus();
  }, [x, y]);
  useEffect(() => {
    const down = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) onClose(); };
    const away = () => onClose();
    window.addEventListener("pointerdown", down, true);
    window.addEventListener("resize", away);
    window.addEventListener("scroll", away, true);
    window.addEventListener("blur", away);
    return () => { window.removeEventListener("pointerdown", down, true); window.removeEventListener("resize", away); window.removeEventListener("scroll", away, true); window.removeEventListener("blur", away); };
  }, [onClose]);
  const key = (e: React.KeyboardEvent) => {
    const btns = [...(ref.current?.querySelectorAll<HTMLButtonElement>("[role=menuitem]") ?? [])];
    const i = btns.indexOf(document.activeElement as HTMLButtonElement);
    const go = (k: number) => { e.preventDefault(); btns[(k + btns.length) % btns.length]?.focus(); };
    if (e.key === "ArrowDown") go(i + 1);
    else if (e.key === "ArrowUp") go(i - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(btns.length - 1);
    else if (e.key === "Escape" || e.key === "Tab") { e.preventDefault(); onClose(); }
  };
  return createPortal(
    <div ref={ref} className={`ctx-menu${pos.ready ? " in" : ""}`} role="menu" aria-label={title ?? "Actions"} style={{ left: pos.x, top: pos.y }} onKeyDown={key} onContextMenu={(e) => e.preventDefault()}>
      {title && <div className="ctx-title">{title}</div>}
      {items.map((it, i) => it === "sep" ? <div key={i} className="ctx-sep" role="separator" /> : (
        <button key={i} role="menuitem" className={`ctx-item${it.danger ? " danger" : ""}`} onClick={() => { onClose(); it.run(); }}>
          {it.icon && <span className="ctx-ic">{it.icon}</span>}<span className="ctx-label">{it.label}</span>{it.hint && <small>{it.hint}</small>}
        </button>
      ))}
    </div>,
    document.body,
  );
}
