import { cn } from "@/lib/utils";
import type { Risk } from "@/lib/no-show";
import type { NoShowRxDict } from "@/lib/dict-noshow-rx";

const tone = { low: "bg-emerald-50 text-emerald-800", medium: "bg-amber-50 text-amber-900", high: "bg-red-50 text-red-700" };

/** "No-show 52%" pill; the text says the level, the color only helps. Title lists the reasons. */
export function RiskBadge({ risk, d, className }: { risk: Risk; d: NoShowRxDict["risk"]; className?: string }) {
  return (
    <span className={cn("badge tabular-nums", tone[risk.level], className)} title={`${d.levels[risk.level]}: ${risk.reasons.map((r) => d.reasons[r]).join("، ")}`}>
      {d.badge(risk.score)}
    </span>
  );
}
