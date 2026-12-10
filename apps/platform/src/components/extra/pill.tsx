import { cn } from "@/lib/utils";

const tones: Record<string, string> = {
  waiting: "bg-amber-50 text-amber-800",
  pending: "bg-amber-50 text-amber-800",
  submitted: "bg-amber-50 text-amber-800",
  sent: "bg-sky-50 text-sky-800",
  proposed: "bg-sky-50 text-sky-800",
  draft: "bg-zinc-100 text-zinc-600",
  planned: "bg-zinc-100 text-zinc-700",
  approved: "bg-indigo-50 text-indigo-700",
  received: "bg-indigo-50 text-indigo-700",
  signed: "bg-emerald-50 text-emerald-800",
  accepted: "bg-emerald-50 text-emerald-800",
  paid: "bg-emerald-50 text-emerald-800",
  booked: "bg-emerald-50 text-emerald-800",
  done: "bg-emerald-50 text-emerald-800",
  delivered: "bg-emerald-50 text-emerald-800",
  rejected: "bg-red-50 text-red-700",
  declined: "bg-red-50 text-red-700",
  overdue: "bg-red-50 text-red-700",
  void: "bg-zinc-100 text-zinc-500 line-through",
  removed: "bg-zinc-100 text-zinc-500",
  cancelled: "bg-zinc-100 text-zinc-500",
};

/** Status label for the extra modules; the text always says the state, color only helps. */
export function Pill({ status, label, className }: { status: string; label: string; className?: string }) {
  return <span className={cn("badge", tones[status] ?? "bg-zinc-100 text-zinc-700", className)}>{label}</span>;
}
