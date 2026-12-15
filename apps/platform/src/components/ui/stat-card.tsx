import Link from "next/link";
import { cn } from "@/lib/utils";
import { BorderBeam } from "./border-beam";
import { MagicCard } from "./magic-card";
import { NumberTicker } from "./number-ticker";

export type Tone = "brand" | "good" | "warn" | "bad" | "info";
const toneCls: Record<Tone, string> = {
  brand: "bg-brand-50 text-brand-700",
  good: "bg-emerald-50 text-emerald-700",
  warn: "bg-amber-50 text-amber-700",
  bad: "bg-red-50 text-red-700",
  info: "bg-sky-50 text-sky-700",
};

export function StatCard({
  label,
  value,
  currency,
  locale,
  icon: Icon,
  tone = "brand",
  hint,
  href,
  beam,
  decimals,
  unit,
  children,
}: {
  label: string;
  value: number;
  currency?: string;
  locale: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: Tone;
  hint?: React.ReactNode;
  href?: string;
  beam?: boolean;
  decimals?: number;
  /** Shown after the number, e.g. "%" */
  unit?: string;
  children?: React.ReactNode;
}) {
  const body = (
    <MagicCard className="h-full p-5">
      {beam && <BorderBeam size={120} duration={9} />}
      <div className="flex items-start justify-between gap-3">
        <span className="text-sm font-medium text-muted">{label}</span>
        <span className={cn("grid size-9 place-items-center rounded-xl", toneCls[tone])}>
          <Icon className="size-4.5" />
        </span>
      </div>
      <div className="mt-3 flex items-baseline gap-1">
        <NumberTicker value={value} currency={currency} locale={locale} decimals={decimals} className="text-[1.75rem] font-bold leading-none tracking-tight tabular-nums" />
        {unit && <span className="text-lg font-semibold text-muted">{unit}</span>}
      </div>
      {hint && <div className="mt-2 text-xs text-muted">{hint}</div>}
      {children}
    </MagicCard>
  );
  return href ? <Link href={href} className="block h-full">{body}</Link> : body;
}
