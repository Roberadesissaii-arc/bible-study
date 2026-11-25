import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

/** A scrolling region with a soft fade and one small floating arrow when there is more below. */
export function ScrollArea({ children, className = "", label }: { children: ReactNode; className?: string; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = ref.current!;
    const update = () => setMore(el.scrollTop + el.clientHeight < el.scrollHeight - 4);
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    Array.from(el.children).forEach((c) => ro.observe(c));
    return () => { el.removeEventListener("scroll", update); ro.disconnect(); };
  }, []);
  return (
    <div className={`scroll-area ${className}${more ? " has-more" : ""}`}>
      <div ref={ref} className="scroll-area-inner" role="region" aria-label={label} tabIndex={0}>{children}</div>
      {more && (
        <button type="button" className="scroll-hint" aria-label={`Show more of the ${label}`}
          onClick={() => ref.current?.scrollBy({ top: ref.current.clientHeight * 0.8, behavior: "smooth" })}>
          <ChevronDown size={18} strokeWidth={2.4} />
        </button>
      )}
    </div>
  );
}
