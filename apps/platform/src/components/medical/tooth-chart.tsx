"use client";
import { LOWER_TEETH, UPPER_TEETH } from "@/lib/medical/chart";
import { cn } from "@/lib/utils";

export const CONDITION_COLORS: Record<string, string> = {
  caries: "bg-red-500 text-white",
  filling: "bg-sky-500 text-white",
  rct: "bg-violet-500 text-white",
  crown: "bg-amber-400 text-amber-950",
  bridge: "bg-orange-400 text-orange-950",
  implant: "bg-emerald-600 text-white",
  extraction: "bg-zinc-700 text-white",
  missing: "solid bg-zinc-300 text-zinc-600 line-through",
  scaling: "solid bg-teal-200 text-teal-900",
  watch: "solid bg-yellow-200 text-yellow-900",
};

export type ToothMark = { condition: string; planned: boolean; label: string };

/**
 * FDI odontogram. Shows each tooth's latest state (dashed ring = planned work), and in
 * picker mode toggles teeth on tap. Drawn left-to-right as the dentist sees the patient.
 */
export function ToothChart({
  marks = {},
  selected,
  onToggle,
  size = "md",
}: {
  marks?: Record<number, ToothMark>;
  selected?: Set<number>;
  onToggle?: (tooth: number) => void;
  size?: "sm" | "md";
}) {
  const row = (teeth: number[]) => (
    <div className="flex justify-center gap-0.5" dir="ltr">
      {teeth.map((n, i) => {
        const m = marks[n];
        const on = selected?.has(n);
        const cls = cn(
          "grid shrink-0 place-items-center rounded-md border font-mono tabular-nums transition",
          size === "sm" ? "h-6 w-[1.15rem] text-[9px]" : "h-9 w-[2.1rem] text-xs",
          m ? CONDITION_COLORS[m.condition] ?? "bg-zinc-200" : "border-line bg-white text-muted",
          m?.planned && "border-2 border-dashed border-ink/60",
          on && "ring-2 ring-brand-600 ring-offset-1",
          onToggle && "cursor-pointer hover:scale-105",
          i === 7 && "me-2",
        );
        return onToggle ? (
          <button key={n} type="button" aria-pressed={on} title={m?.label ?? String(n)} onClick={() => onToggle(n)} className={cls}>
            {n}
          </button>
        ) : (
          <span key={n} title={m ? `${n}: ${m.label}` : String(n)} className={cls}>
            {n}
          </span>
        );
      })}
    </div>
  );
  return (
    <div className="space-y-1 overflow-x-auto py-1">
      {row(UPPER_TEETH)}
      <div className="mx-auto h-px w-full max-w-[36rem] bg-line" />
      {row(LOWER_TEETH)}
    </div>
  );
}
