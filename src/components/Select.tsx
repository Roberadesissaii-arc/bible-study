import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";

/** `disabled`: shown, dimmed, never chosen (e.g. a language marked "Coming soon") */
export interface SelectOption { value: string; label: string; group?: string; hint?: string; disabled?: boolean }

/**
 * Styled replacement for <select>: a button plus a listbox popover rendered in a portal (so it is never clipped
 * by scrolling panels). Keyboard: ↑/↓, Home/End, PageUp/PageDown, Enter/Space, Escape, Tab, type-ahead.
 */
export function Select({ value, onChange, options, label, id, placeholder = "Choose…", className = "", size = "md", disabled, minWidth, grid, icon, popClassName = "", align = "start", gap = 6 }: {
  value: string; onChange: (v: string) => void; options: SelectOption[]; label: string; id?: string; placeholder?: string;
  className?: string; size?: "sm" | "md"; disabled?: boolean; minWidth?: number; grid?: boolean;
  /** shown before the value inside the button */ icon?: ReactNode; /** extra class on the popover, for a page-specific look */ popClassName?: string;
  /** "end" lines the popover up with the button's right edge */ align?: "start" | "end";
  /** space between the button and the popover, in px */ gap?: number;
}) {
  const auto = useId();
  const btnId = id ?? `sel-${auto}`;
  const listId = `${btnId}-list`;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<{ left: number; top: number; width: number; maxH: number; up: boolean } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const pointerActive = useRef(false);
  const typed = useRef({ s: "", t: 0 });
  const selIndex = options.findIndex((o) => o.value === value);
  const current = options[selIndex];

  const place = useCallback(() => {
    const r = btn.current?.getBoundingClientRect();
    if (!r) return;
    const below = window.innerHeight - r.bottom - 6 - gap, above = r.top - 6 - gap;
    const up = below < 220 && above > below;
    const width = Math.max(r.width, minWidth ?? 0, grid ? 260 : 180);
    const left = Math.min(Math.max(8, align === "end" ? r.right - width : r.left), window.innerWidth - width - 8);
    setPos({ left, top: up ? r.top - gap : r.bottom + gap, width, maxH: Math.min(340, (up ? above : below) - 6), up });
  }, [minWidth, grid, align, gap]);

  const openList = () => { if (disabled) return; pointerActive.current = false; setActive(selIndex >= 0 ? selIndex : 0); place(); setOpen(true); };
  const close = useCallback((refocus = true) => { setOpen(false); if (refocus) btn.current?.focus(); }, []);
  const choose = (i: number) => { const o = options[i]; if (o?.disabled) return; if (o) onChange(o.value); close(); };

  useLayoutEffect(() => {
    if (!open || pointerActive.current) return;
    const el = list.current?.querySelector<HTMLElement>(`[data-i="${active}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [open, active]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!list.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) close(false); };
    const onMove = () => place();
    document.addEventListener("mousedown", onDown);
    window.addEventListener("resize", onMove);
    window.addEventListener("scroll", onMove, true);
    return () => { document.removeEventListener("mousedown", onDown); window.removeEventListener("resize", onMove); window.removeEventListener("scroll", onMove, true); };
  }, [open, close, place]);

  const cols = grid ? 6 : 1;
  const onKey = (e: React.KeyboardEvent) => {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); openList(); }
      return;
    }
    pointerActive.current = false;
    const last = options.length - 1;
    const move = (n: number) => { e.preventDefault(); setActive((a) => Math.max(0, Math.min(last, a + n))); };
    switch (e.key) {
      case "ArrowDown": return move(cols);
      case "ArrowUp": return move(-cols);
      case "ArrowRight": if (grid) return move(1); break;
      case "ArrowLeft": if (grid) return move(-1); break;
      case "PageDown": return move(8 * cols);
      case "PageUp": return move(-8 * cols);
      case "Home": e.preventDefault(); return setActive(0);
      case "End": e.preventDefault(); return setActive(last);
      case "Enter": case " ": e.preventDefault(); return choose(active);
      case "Escape": e.preventDefault(); e.stopPropagation(); return close();
      case "Tab": return close(false);
    }
    if (e.key.length === 1 && /\S/.test(e.key)) {
      const now = Date.now();
      typed.current = { s: (now - typed.current.t < 700 ? typed.current.s : "") + e.key.toLowerCase(), t: now };
      const q = typed.current.s;
      const i = options.findIndex((o) => o.label.toLowerCase().startsWith(q));
      if (i >= 0) setActive(i);
    }
  };

  const groups = useMemo(() => {
    const out: { name?: string; items: { o: SelectOption; i: number }[] }[] = [];
    options.forEach((o, i) => {
      const g = out[out.length - 1];
      if (!g || g.name !== o.group) out.push({ name: o.group, items: [{ o, i }] });
      else g.items.push({ o, i });
    });
    return out;
  }, [options]);

  return (
    <>
      <button ref={btn} id={btnId} type="button" className={`select-btn ${size} ${className}`} role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined}
        aria-label={`${label}: ${current?.label ?? placeholder}`} aria-activedescendant={open ? `${listId}-${active}` : undefined}
        disabled={disabled} onClick={() => (open ? close() : openList())} onKeyDown={onKey}>
        {icon}
        <span className={current ? "sv" : "sv ph"}>{current?.label ?? placeholder}</span>
        <ChevronDown size={15} aria-hidden className={open ? "chev up" : "chev"} />
      </button>
      {open && pos && createPortal(
        <div ref={list} id={listId} role="listbox" aria-label={label} className={`select-pop${pos.up ? " up" : ""}${grid ? " grid" : ""}${popClassName ? ` ${popClassName}` : ""}`}
          style={{ left: pos.left, top: pos.up ? undefined : pos.top, bottom: pos.up ? window.innerHeight - pos.top : undefined, width: pos.width, maxHeight: pos.maxH }}
          onMouseDown={(e) => e.preventDefault()}>
          {groups.map((g, gi) => (
            <div key={gi} role="group" aria-label={g.name}>
              {g.name && <div className="select-group">{g.name}</div>}
              <div className={grid ? "select-grid" : undefined}>
                {g.items.map(({ o, i }) => (
                  <div key={o.value} id={`${listId}-${i}`} data-i={i} role="option" aria-selected={o.value === value} aria-disabled={o.disabled || undefined}
                    className={`select-opt${i === active ? " active" : ""}${o.value === value ? " sel" : ""}${o.disabled ? " off" : ""}`}
                    onMouseEnter={() => { pointerActive.current = true; setActive(i); }} onClick={() => choose(i)}>
                    <span>{o.label}</span>
                    {o.hint && <small>{o.hint}</small>}
                    {!grid && o.value === value && <Check size={15} aria-hidden />}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>,
        document.body,
      )}
    </>
  );
}
