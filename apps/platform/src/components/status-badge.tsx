import { cn } from "@/lib/utils";

const colors: Record<string, string> = {
  booked: "bg-sky-50 text-sky-700",
  confirmed: "bg-indigo-50 text-indigo-700",
  arrived: "bg-amber-50 text-amber-700",
  in_session: "bg-violet-50 text-violet-700",
  completed: "bg-emerald-50 text-emerald-700",
  cancelled: "bg-zinc-100 text-zinc-600",
  no_show: "bg-red-50 text-red-700",
};

export function StatusBadge({ status, label }: { status: string; label: string }) {
  return <span className={cn("badge", colors[status])}>{label}</span>;
}
