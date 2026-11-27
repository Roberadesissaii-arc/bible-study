import { useRef, useState, type PointerEvent } from "react";
import { edit, type InkTool, type Stroke, type Study, type View } from "@/lib/studio";
import { uid } from "@/lib/store";

type Position = { x: number; y: number };
const origin = { x: 0, y: 0 };

export function CanvasInk({ study, tool, view, positions }: {
  study: Study; tool: InkTool | null; view: View; positions: Map<string, Position>;
}) {
  const drawing = useRef<{ pointer: number; stroke: Stroke; offset: Position } | null>(null);
  const [preview, setPreview] = useState<Stroke | null>(null);
  function point(e: PointerEvent<SVGSVGElement>, offset: Position): [number, number] {
    const rect = e.currentTarget.getBoundingClientRect();
    return [Math.round((e.clientX - rect.left - view.x) / view.k - offset.x),
      Math.round((e.clientY - rect.top - view.y) / view.k - offset.y)];
  }
  function start(e: PointerEvent<SVGSVGElement>) {
    if (!tool || e.button !== 0 || drawing.current) return;
    e.stopPropagation();
    if (tool === "eraser") {
      const id = (e.target as Element).closest("[data-ink-id]")?.getAttribute("data-ink-id");
      if (id) edit(study.id, (doc) => ({ ...doc, strokes: doc.strokes?.filter((s) => s.id !== id) }));
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    const cardId = document.elementsFromPoint(e.clientX, e.clientY).find((el) => el.hasAttribute("data-card-id"))?.getAttribute("data-card-id") ?? undefined;
    const offset = positions.get(cardId ?? "") ?? origin;
    const stroke: Stroke = { id: uid("ink"), tool, cardId, points: [point(e, offset)] };
    drawing.current = { pointer: e.pointerId, stroke, offset };
    setPreview(stroke);
  }
  function append(e: PointerEvent<SVGSVGElement>, finish = false) {
    const active = drawing.current;
    if (!active || active.pointer !== e.pointerId) return;
    const next = point(e, active.offset);
    const last = active.stroke.points[active.stroke.points.length - 1];
    if (last[0] !== next[0] || last[1] !== next[1]) active.stroke.points.push(next);
    if (finish) {
      const stroke = active.stroke;
      edit(study.id, (doc) => ({ ...doc, strokes: [...(doc.strokes ?? []), stroke] }));
      drawing.current = null;
      setPreview(null);
    } else setPreview({ ...active.stroke });
  }
  return <svg className={`canvas-ink${tool ? " drawing" : ""}`} aria-hidden
    onPointerDown={start} onPointerMove={(e) => append(e)} onPointerUp={(e) => append(e, true)}
    onLostPointerCapture={(e) => { if (drawing.current?.pointer === e.pointerId) { drawing.current = null; setPreview(null); } }}>
    <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
      {[...(study.strokes ?? []), ...(preview ? [preview] : [])].map((stroke) => {
        const offset = positions.get(stroke.cardId ?? "") ?? origin;
        if (!stroke.points.length) return null;
        const points = stroke.points.length === 1 ? [stroke.points[0], stroke.points[0]] : stroke.points;
        const coords = points.map((p) => p.join(",")).join(" ");
        return <g key={stroke.id} data-ink-id={stroke.id} transform={`translate(${offset.x} ${offset.y})`}>
          <polyline className={stroke.tool} points={coords} />
          {tool === "eraser" && <polyline className="ink-hit" points={coords} />}
        </g>;
      })}
    </g>
  </svg>;
}
