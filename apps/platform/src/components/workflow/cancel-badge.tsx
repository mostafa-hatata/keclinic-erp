import { CalendarX2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Stats = { cancelled: number; late: number; noShows: number; missRate: number; level: "ok" | "watch" | "repeat" };
type Labels = { badge: { watch: (n: number) => string; repeat: (n: number) => string }; late: (n: number) => string; rate: (n: number) => string; hint: string };

/** "Cancelled 2 times" / "Cancels often" on a patient: shown wherever the desk books or greets them. */
export function CancelBadge({ stats, l, full }: { stats: Stats | undefined; l: Labels; full?: boolean }) {
  if (!stats || stats.level === "ok") return null;
  const missed = stats.cancelled + stats.noShows;
  const text = stats.level === "repeat" ? l.badge.repeat(missed) : l.badge.watch(missed);
  return (
    <span title={l.hint} className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium", stats.level === "repeat" ? "bg-red-50 text-red-700 ring-1 ring-red-200" : "bg-amber-50 text-amber-800 ring-1 ring-amber-200")}>
      <CalendarX2 className="size-3" aria-hidden />
      {text}
      {full && stats.late > 0 && ` · ${l.late(stats.late)}`}
      {full && ` · ${l.rate(stats.missRate)}`}
    </span>
  );
}
