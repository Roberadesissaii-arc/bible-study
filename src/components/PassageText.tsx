import { useEffect, useState } from "react";
import { getPassage, type Verse } from "@/lib/corpus";
import { type Ref } from "@/lib/refs";

/** Resolves a ref against the installed edition and renders the exact verse text. */
export function usePassage(ref: Ref | undefined) {
  const [state, setState] = useState<{ key: string; verses: Verse[] | null; error?: string }>({ key: "", verses: null });
  const key = ref ? `${ref.book}.${ref.ch}.${ref.v1}.${ref.v2}.${ref.ch2}.${ref.ed}` : "";
  useEffect(() => {
    if (!ref) return;
    let live = true;
    getPassage(ref).then((verses) => live && setState({ key, verses })).catch((e) => live && setState({ key, verses: null, error: String(e.message ?? e) }));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state.key === key ? state : { key, verses: null as Verse[] | null, error: undefined as string | undefined };
}

export function PassageText({ refValue, max, showNumbers = true, className }: { refValue: Ref; max?: number; showNumbers?: boolean; className?: string }) {
  const { verses, error } = usePassage(refValue);
  if (error) return <p className="tiny" role="alert">Could not load this passage. {error}</p>;
  if (!verses) return <p className="tiny" aria-busy="true">Loading…</p>;
  if (!verses.length) return <p className="tiny">This passage is not available in this edition.</p>;
  const shown = max ? verses.slice(0, max) : verses;
  return (
    <p className={`scripture-inline ${className ?? ""}`}>
      {shown.map((v) => (
        <span key={`${v.ch}:${v.v}`}>{showNumbers && <sup className="vn">{v.v}</sup>}{v.text} </span>
      ))}
      {max && verses.length > max ? <span className="tiny">…</span> : null}
    </p>
  );
}
