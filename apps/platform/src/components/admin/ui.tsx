import Link from "next/link";
import { cn } from "@/lib/utils";

export function Kpi({ label, value, hint, icon: Icon, tone = "brand", href }: { label: string; value: React.ReactNode; hint?: React.ReactNode; icon: React.ComponentType<{ className?: string }>; tone?: "brand" | "good" | "warn" | "bad" | "info"; href?: string }) {
  const toneCls = { brand: "bg-brand-50 text-brand-700", good: "bg-emerald-50 text-emerald-700", warn: "bg-amber-50 text-amber-700", bad: "bg-red-50 text-red-700", info: "bg-sky-50 text-sky-700" }[tone];
  const body = (
    <div className="card h-full p-5 transition hover:border-brand-200">
      <div className="flex items-start justify-between gap-3">
        <span className="text-sm font-medium text-muted">{label}</span>
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", toneCls)}><Icon className="size-4.5" /></span>
      </div>
      <div className="mt-3 text-[1.65rem] font-bold leading-tight tracking-tight tabular-nums">{value}</div>
      {hint && <div className="mt-1.5 text-xs text-muted">{hint}</div>}
    </div>
  );
  return href ? <Link href={href} className="block h-full">{body}</Link> : body;
}

const activityCls = { active: "bg-emerald-50 text-emerald-700", quiet: "bg-amber-50 text-amber-800", dormant: "bg-red-50 text-red-700", never: "bg-zinc-100 text-zinc-600" };
export function ActivityPill({ level, label }: { level: keyof typeof activityCls; label: string }) {
  return (
    <span className={cn("badge inline-flex items-center gap-1.5", activityCls[level])}>
      <span className={cn("size-1.5 rounded-full", { active: "bg-emerald-500", quiet: "bg-amber-500", dormant: "bg-red-500", never: "bg-zinc-400" }[level])} />
      {label}
    </span>
  );
}

const planCls: Record<string, string> = { trial: "bg-brand-50 text-brand-800", starter: "bg-sky-50 text-sky-700", pro: "bg-violet-50 text-violet-700", suspended: "bg-red-50 text-red-700" };
export function PlanBadge({ plan, label }: { plan: string; label: string }) {
  return <span className={cn("badge", planCls[plan] ?? "bg-zinc-100 text-zinc-600")}>{label}</span>;
}

/** Amounts in several currencies on one line: "EGP 1,798 · SAR 349". */
export function MultiMoney({ values, money, zero }: { values: Record<string, number>; money: (v: number, c: string) => string; zero: string }) {
  const entries = Object.entries(values).filter(([, v]) => v > 0);
  if (entries.length === 0) return <span>{zero}</span>;
  return (
    <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      {entries.map(([c, v], i) => (
        <span key={c} className="whitespace-nowrap">
          {i > 0 && <span className="me-3 text-muted/50">·</span>}
          {money(v, c)}
        </span>
      ))}
    </span>
  );
}

export function Bar({ value, max, className }: { value: number; max: number; className?: string }) {
  return (
    <div className={cn("h-2 overflow-hidden rounded-full bg-brand-50", className)}>
      <div className="h-full rounded-full bg-brand-500" style={{ width: `${max ? Math.max(value ? 3 : 0, (value / max) * 100) : 0}%` }} />
    </div>
  );
}

export function Search({ name = "q", defaultValue, placeholder, children }: { name?: string; defaultValue?: string; placeholder: string; children?: React.ReactNode }) {
  return (
    <form className="flex flex-wrap items-center gap-2">
      <input name={name} defaultValue={defaultValue} placeholder={placeholder} className="input h-10 w-64 max-w-full" />
      {children}
    </form>
  );
}
