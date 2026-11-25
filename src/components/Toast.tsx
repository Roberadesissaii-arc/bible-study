import { useEffect, useState } from "react";

interface T { id: number; msg: string; action?: { label: string; run: () => void } }
let items: T[] = [];
let n = 0;
const subs = new Set<() => void>();
const emit = () => subs.forEach((s) => s());
export function toast(msg: string, action?: T["action"], ms = 4200) {
  const t = { id: ++n, msg, action };
  items = [...items, t].slice(-2);
  emit();
  setTimeout(() => { items = items.filter((x) => x.id !== t.id); emit(); }, ms);
}
export function Toasts() {
  const [, force] = useState(0);
  useEffect(() => { const s = () => force((x) => x + 1); subs.add(s); return () => { subs.delete(s); }; }, []);
  return (
    <div className="toasts" role="status" aria-live="polite">
      {items.map((t) => (
        <div className="toast" key={t.id}>
          <span>{t.msg}</span>
          {t.action && <button onClick={() => { t.action!.run(); items = items.filter((x) => x.id !== t.id); emit(); }}>{t.action.label}</button>}
        </div>
      ))}
    </div>
  );
}
