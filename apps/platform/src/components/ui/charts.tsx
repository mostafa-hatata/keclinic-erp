"use client";
import { intlTag } from "@/lib/locale";
import { useId, useMemo, useState } from "react";

/**
 * Small dependency-free charts. One series each, in the brand hue, with a hover
 * tooltip. Text stays in text inks; values are formatted by the caller.
 */

type Fmt = { currency?: string; locale: string };
function useFmt({ currency, locale }: Fmt) {
  return useMemo(() => {
    const f = new Intl.NumberFormat(intlTag(locale), { style: currency ? "currency" : "decimal", currency, maximumFractionDigits: 0 });
    return (n: number) => f.format(n);
  }, [currency, locale]);
}

export function AreaChart({
  data,
  currency,
  locale,
  height = 220,
  label,
}: {
  data: { label: string; value: number }[];
  height?: number;
  label: string;
} & Fmt) {
  const format = useFmt({ currency, locale });
  const id = useId();
  const [hover, setHover] = useState<number | null>(null);
  const W = 640;
  const H = height;
  const pad = { t: 16, b: 26, l: 30, r: 30 };
  const max = Math.max(1, ...data.map((d) => d.value));
  const nice = niceMax(max);
  const x = (i: number) => pad.l + (data.length <= 1 ? (W - pad.l - pad.r) / 2 : (i * (W - pad.l - pad.r)) / (data.length - 1));
  const y = (v: number) => pad.t + (1 - v / nice) * (H - pad.t - pad.b);
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join(" ");
  const area = data.length ? `${line} L${x(data.length - 1)},${y(0)} L${x(0)},${y(0)} Z` : "";
  const ticks = [0, 0.5, 1].map((f) => f * nice);
  const every = Math.max(1, Math.ceil(data.length / 7));

  if (data.length === 0) return <div className="grid h-40 place-items-center text-sm text-muted">—</div>;

  return (
    <div className="relative" dir="ltr">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full touch-none"
        role="img"
        aria-label={label}
        onPointerLeave={() => setHover(null)}
        onPointerMove={(e) => {
          const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * W;
          let best = 0;
          for (let i = 1; i < data.length; i++) if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i;
          setHover(best);
        }}
      >
        <defs>
          <linearGradient id={`g${id}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--color-brand-500)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--color-brand-500)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke="var(--color-line)" strokeDasharray={v === 0 ? undefined : "3 4"} />
          </g>
        ))}
        <path d={area} fill={`url(#g${id})`} />
        <path d={line} fill="none" stroke="var(--color-brand-600)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {data.map((d, i) =>
          i % every === 0 || i === data.length - 1 ? (
            <text key={i} x={x(i)} y={H - 6} textAnchor="middle" fontSize="11" fill="var(--color-muted)">{d.label}</text>
          ) : null,
        )}
        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={y(0)} stroke="var(--color-ink)" strokeOpacity="0.25" />
            <circle cx={x(hover)} cy={y(data[hover]!.value)} r={5} fill="var(--color-brand-600)" stroke="white" strokeWidth={2} />
          </g>
        )}
      </svg>
      <div className="pointer-events-none absolute top-1 end-2 text-[11px] text-muted">{format(nice)}</div>
      {hover !== null && (
        <div
          className="pointer-events-none absolute top-2 -translate-x-1/2 rounded-lg bg-ink px-2.5 py-1.5 text-xs text-white shadow-lg"
          style={{ left: `${(x(hover) / W) * 100}%` }}
        >
          <div className="opacity-70">{data[hover]!.label}</div>
          <div className="font-semibold tabular-nums">{format(data[hover]!.value)}</div>
        </div>
      )}
    </div>
  );
}

/** Horizontal bars for ranked categories (by service, by doctor, by source). */
export function BarList({ data, currency, locale, empty = "—" }: { data: { label: string; value: number; sub?: string }[]; empty?: string } & Fmt) {
  const format = useFmt({ currency, locale });
  const max = useMemo(() => Math.max(1, ...data.map((d) => d.value)), [data]);
  if (data.length === 0) return <p className="py-8 text-center text-sm text-muted">{empty}</p>;
  return (
    <ul className="space-y-2.5">
      {data.map((d) => (
        <li key={d.label} className="group" title={`${d.label}: ${format(d.value)}`}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate font-medium">{d.label}{d.sub && <span className="ms-2 text-xs text-muted">{d.sub}</span>}</span>
            <span className="shrink-0 tabular-nums text-ink/80">{format(d.value)}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-brand-50">
            <div
              className="h-full origin-[inline-start] animate-rise rounded-full bg-brand-500 transition-colors group-hover:bg-brand-600"
              style={{ width: `${Math.max(2, (d.value / max) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Tiny trend line for stat cards. */
export function Sparkline({ values, className }: { values: number[]; className?: string }) {
  if (values.length < 2) return null;
  const max = Math.max(1, ...values);
  const W = 120, H = 32;
  const d = values.map((v, i) => `${i ? "L" : "M"}${((i / (values.length - 1)) * W).toFixed(1)},${(H - 2 - (v / max) * (H - 4)).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} style={{ direction: "ltr" }} aria-hidden>
      <path d={d} fill="none" stroke="var(--color-brand-500)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function niceMax(v: number) {
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}
