import { MessageCircle, Phone } from "lucide-react";
import { cn } from "@/lib/utils";

const stageTone: Record<string, string> = {
  new: "bg-sky-50 text-sky-700",
  contacted: "bg-indigo-50 text-indigo-700",
  interested: "bg-amber-50 text-amber-800",
  booked: "bg-violet-50 text-violet-700",
  converted: "bg-emerald-50 text-emerald-700",
  lost: "bg-zinc-100 text-zinc-600",
  due: "bg-amber-50 text-amber-800",
  dismissed: "bg-zinc-100 text-zinc-600",
  open: "bg-sky-50 text-sky-700",
  done: "bg-emerald-50 text-emerald-700",
  cancelled: "bg-zinc-100 text-zinc-600",
  no_show: "bg-red-50 text-red-700",
  queued: "bg-amber-50 text-amber-800",
  sent: "bg-emerald-50 text-emerald-700",
  failed: "bg-red-50 text-red-700",
};

export function Pill({ tone, children, className }: { tone: string; children: React.ReactNode; className?: string }) {
  return <span className={cn("badge", stageTone[tone] ?? "bg-zinc-100 text-zinc-700", className)}>{children}</span>;
}

export function ContactLinks({ phone, wa, waLabel, callLabel }: { phone: string; wa: string; waLabel: string; callLabel: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <a href={wa} target="_blank" rel="noopener" title={waLabel} aria-label={waLabel} className="grid size-8 place-items-center rounded-lg text-emerald-600 transition hover:bg-emerald-50">
        <MessageCircle className="size-4" />
      </a>
      <a href={`tel:${phone}`} title={callLabel} aria-label={callLabel} className="grid size-8 place-items-center rounded-lg text-brand-700 transition hover:bg-brand-50">
        <Phone className="size-4" />
      </a>
    </span>
  );
}

export function Kpi({ label, value, hint, tone = "brand" }: { label: string; value: string; hint?: string; tone?: "brand" | "good" | "warn" | "bad" }) {
  const t = { brand: "text-ink", good: "text-emerald-700", warn: "text-amber-700", bad: "text-red-700" }[tone];
  return (
    <div className="card p-4">
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className={cn("mt-2 text-2xl font-bold tabular-nums", t)}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}
