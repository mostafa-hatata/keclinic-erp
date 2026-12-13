"use client";
import { useState } from "react";

/**
 * A before/after pair with a slider: drag (or use the arrow keys) to reveal the after photo.
 * Both photos are shown at the same frame (object-cover), so pairs taken at slightly different
 * sizes still line up.
 */
export function BeforeAfter({ before, after, labels, dir }: { before: string; after: string; labels: { before: string; after: string; drag: string }; dir: "rtl" | "ltr" }) {
  const [pos, setPos] = useState(50);
  // the after photo sits on top, showing on the reading-end side of the line (right in LTR, left in RTL)
  return (
    <div className="relative aspect-[4/5] w-full select-none overflow-hidden bg-black/5" dir="ltr">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={before} alt={labels.before} loading="lazy" className="absolute inset-0 size-full object-cover" draggable={false} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={after} alt={labels.after} loading="lazy" className="absolute inset-0 size-full object-cover" style={{ clipPath: dir === "rtl" ? `inset(0 ${100 - pos}% 0 0)` : `inset(0 0 0 ${pos}%)` }} draggable={false} />
      <span className="pointer-events-none absolute top-2 left-2 rounded bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-white">{dir === "rtl" ? labels.after : labels.before}</span>
      <span className="pointer-events-none absolute top-2 right-2 rounded bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-white">{dir === "rtl" ? labels.before : labels.after}</span>
      <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.15)]" style={{ left: `${pos}%` }}>
        <span className="absolute top-1/2 left-1/2 grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-xs font-bold text-zinc-700 shadow">⇆</span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label={labels.drag}
        className="absolute inset-0 size-full cursor-ew-resize opacity-0"
      />
    </div>
  );
}
