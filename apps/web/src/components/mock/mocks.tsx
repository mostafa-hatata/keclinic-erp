"use client";
/**
 * Product illustrations drawn in HTML (no screenshots to keep fresh). They mirror the real app's screens
 * closely enough to explain each module; every one carries a caption saying the numbers are examples.
 */
import type { Locale } from "@/lib/site";
import { motion, useReducedMotion } from "motion/react";
import { AlertTriangle, Ban, Boxes, CalendarCheck2, Check, CheckCheck, MessageCircle, Package, ShieldCheck, TrendingUp, UserRound } from "lucide-react";
import type { Dict } from "@/content/ar";
import { cn } from "@/lib/cn";
import { moreMocks } from "./more-mocks";

type M = Dict["mock"];

export const tones: Record<string, string> = {
  amber: "bg-amber-50 text-amber-800 ring-amber-200",
  violet: "bg-violet-50 text-violet-800 ring-violet-200",
  sky: "bg-sky-50 text-sky-800 ring-sky-200",
  emerald: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  stone: "bg-stone-100 text-stone-700 ring-stone-200",
};

const pop = (delay: number, reduce: boolean | null) =>
  reduce ? {} : { initial: { opacity: 0, y: 10, scale: 0.97 }, whileInView: { opacity: 1, y: 0, scale: 1 }, viewport: { once: true }, transition: { delay, duration: 0.45, ease: [0.2, 0.8, 0.2, 1] as const } };

/** Hero: today's overview with KPIs, a bar chart and the visit list. */
export function DashboardMock({ m, rtl }: { m: M; rtl: boolean }) {
  const reduce = useReducedMotion();
  const bars = [30, 42, 36, 55, 48, 62, 58, 74, 68, 86];
  return (
    <div className="grid gap-3 p-4 text-ink sm:grid-cols-[1fr_1.1fr]">
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-2">
          {[
            [m.collected, rtl ? "١٨٬٤٥٠" : "18,450", "text-emerald-700"],
            [m.owed, rtl ? "٣٬٢٠٠" : "3,200", "text-amber-700"],
            [m.visits, rtl ? "٢٤" : "24", "text-ink"],
          ].map(([l, v, c]) => (
            <div key={l} className="rounded-xl bg-stone-50 p-2.5 ring-1 ring-line">
              <p className="truncate text-[10px] text-black/50">{l}</p>
              <p className={cn("mt-0.5 text-base font-semibold tabular-nums", c)}>{v}</p>
            </div>
          ))}
        </div>
        <div className="rounded-xl p-3 ring-1 ring-line">
          <div className="mb-2 flex items-center justify-between text-[11px]">
            <span className="font-medium">{m.chart}</span>
            <span className="inline-flex items-center gap-1 font-medium text-emerald-700"><TrendingUp className="size-3" />+18%</span>
          </div>
          <div className="flex h-24 items-end gap-1.5" dir="ltr">
            {bars.map((h, i) => (
              <motion.span
                key={i}
                initial={reduce ? false : { height: 0 }}
                whileInView={{ height: `${h}%` }}
                viewport={{ once: true }}
                transition={{ delay: 0.3 + i * 0.05, duration: 0.5 }}
                className="flex-1 rounded-t-[5px] bg-gradient-to-t from-brand-500 to-brand-300"
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
        </div>
      </div>
      <ul className="space-y-2">
        {m.rows.map((r, i) => (
          <motion.li key={r.name} {...pop(0.5 + i * 0.12, reduce)} className="flex items-center gap-3 rounded-xl px-3 py-2 text-xs ring-1 ring-line">
            <span className="w-9 font-semibold tabular-nums text-brand-700">{r.time}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{r.name}</span>
              <span className="block truncate text-[10px] text-black/50">{r.svc}</span>
            </span>
            <span className={cn("rounded-full px-2 py-0.5 text-[10px] ring-1", tones[r.tone])}>{r.st}</span>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

/** A WhatsApp-style reminder thread inside a phone frame. */
export function PhoneReminderMock({ m, className }: { m: M; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <div className={cn("w-[230px] rounded-[2.2rem] border border-white/15 bg-[#0d1512] p-2 shadow-2xl shadow-black/50", className)}>
      <div className="overflow-hidden rounded-[1.8rem] bg-[#0b141a]">
        <div className="flex items-center gap-2 bg-[#1f2c34] px-3 py-2.5 text-white">
          <span className="grid size-7 place-items-center rounded-full bg-gradient-to-br from-brand-300 to-brand-600 text-[11px] font-bold text-ink">K</span>
          <div className="text-[11px] leading-tight">
            <p className="font-semibold">KeClinic</p>
            <p className="text-white/50">{m.reminderTitle}</p>
          </div>
        </div>
        <div className="space-y-2 px-2.5 py-3 text-[11px] leading-relaxed">
          <motion.div {...pop(0.2, reduce)} className="max-w-[88%] rounded-lg rounded-ss-none bg-[#202c33] p-2 text-white/90">
            {m.reminderBody}
            <div className="mt-2 grid grid-cols-2 gap-1">
              <span className="rounded-md bg-white/10 py-1 text-center text-emerald-300">{m.confirm}</span>
              <span className="rounded-md bg-white/10 py-1 text-center text-emerald-300">{m.reschedule}</span>
            </div>
          </motion.div>
          <motion.div {...pop(0.9, reduce)} className="ms-auto w-fit rounded-lg rounded-se-none bg-[#005c4b] px-2.5 py-1.5 text-white">
            {m.confirm} <CheckCheck className="inline size-3 text-sky-300" />
          </motion.div>
          <motion.div {...pop(1.4, reduce)} className="mx-auto w-fit rounded-full bg-white/5 px-2.5 py-1 text-[10px] text-white/60">
            <CalendarCheck2 className="me-1 inline size-3 text-brand-300" />
            {m.confirmed}
          </motion.div>
        </div>
        <div className="mx-2.5 mb-3 h-7 rounded-full bg-[#202c33]" />
      </div>
    </div>
  );
}

/** Calendar with resource columns and a blocked double-booking. */
export function CalendarMock({ m }: { m: M }) {
  const reduce = useReducedMotion();
  const row = 46;
  return (
    <div className="p-4">
      <div className="grid grid-cols-[44px_repeat(4,1fr)] gap-1.5 text-[10px]">
        <span />
        {m.calendarCols.map((c) => (
          <span key={c} className="truncate rounded-md bg-stone-50 px-2 py-1.5 text-center font-medium ring-1 ring-line">{c}</span>
        ))}
        <div className="space-y-0">
          {m.hours.map((h) => (
            <div key={h} style={{ height: row }} className="pt-0.5 text-black/40">{h}</div>
          ))}
        </div>
        {m.calendarCols.map((_, col) => (
          <div key={col} className="relative rounded-md bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_45px,rgb(0_0_0/0.06)_45px,rgb(0_0_0/0.06)_46px)] ring-1 ring-line" style={{ height: row * 4 }}>
            {m.events
              .filter((e) => e.col === col)
              .map((e, i) => (
                <motion.div
                  key={e.title + i}
                  {...pop(0.15 + (col + e.start) * 0.07, reduce)}
                  className={cn("absolute inset-x-1 rounded-md px-1.5 py-1 ring-1", tones[e.tone])}
                  style={{ top: e.start * row + 2, height: e.len * row - 4 }}
                >
                  <p className="truncate font-semibold">{e.title}</p>
                  <p className="truncate opacity-70">{e.who}</p>
                </motion.div>
              ))}
          </div>
        ))}
      </div>
      <motion.div {...pop(1.1, reduce)} className="mt-3 flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700 ring-1 ring-red-200">
        <Ban className="size-4" /> {m.clash}
      </motion.div>
    </div>
  );
}

export function InvoiceMock({ m }: { m: M }) {
  const v = m.invoice;
  return (
    <div className="p-5 text-sm">
      <div className="mb-4 flex items-center justify-between">
        <p className="font-semibold">{v.title}</p>
        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] text-amber-800 ring-1 ring-amber-200">{v.patient}</span>
      </div>
      <div className="divide-y divide-line rounded-xl ring-1 ring-line">
        {v.lines.map((l) => (
          <div key={l.name} className="flex items-center gap-3 px-3 py-2 text-xs">
            <span className="flex-1">{l.name}</span>
            <span className="w-6 text-center text-black/50">{l.qty}</span>
            <span className="w-16 text-end font-medium tabular-nums">{l.price}</span>
          </div>
        ))}
      </div>
      <dl className="mt-3 space-y-1.5 text-xs">
        <div className="flex justify-between font-semibold"><dt>{v.total}</dt><dd className="tabular-nums">{v.totalValue}</dd></div>
        <div className="flex justify-between text-emerald-700"><dt>{v.paid}</dt><dd className="tabular-nums">{v.paidValue}</dd></div>
        <div className="flex justify-between rounded-lg bg-amber-50 px-2 py-1.5 font-semibold text-amber-800"><dt>{v.due}</dt><dd className="tabular-nums">{v.dueValue}</dd></div>
      </dl>
    </div>
  );
}

export function DrawerMock({ m }: { m: M }) {
  const d = m.drawer;
  const labels = [d.open, d.cashIn, d.expenses, d.expected, d.counted, d.diff];
  return (
    <div className="p-5">
      <p className="mb-3 text-sm font-semibold">{d.title}</p>
      <dl className="space-y-1.5 text-xs">
        {labels.map((l, i) => (
          <div key={l} className={cn("flex justify-between rounded-lg px-3 py-2", i === 5 ? "bg-red-50 font-semibold text-red-700 ring-1 ring-red-200" : i === 3 ? "bg-stone-50 font-semibold ring-1 ring-line" : "")}>
            <dt>{l}</dt>
            <dd className="tabular-nums">{d.values[i]}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function StockMock({ m }: { m: M }) {
  return (
    <div className="space-y-3 p-5">
      <p className="text-sm font-semibold">{m.stock.title}</p>
      {m.stock.items.map((it) => {
        const pct = Math.round((it.left / it.max) * 100);
        const low = pct < 30;
        return (
          <div key={it.name} className="rounded-xl p-3 ring-1 ring-line">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-medium">{it.name}</span>
              {it.warn && (
                <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] ring-1", low ? "bg-red-50 text-red-700 ring-red-200" : "bg-amber-50 text-amber-800 ring-amber-200")}>
                  <AlertTriangle className="size-3" />
                  {it.warn}
                </span>
              )}
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-stone-100">
              <motion.div initial={{ width: 0 }} whileInView={{ width: `${pct}%` }} viewport={{ once: true }} transition={{ duration: 0.8 }} className={cn("h-full rounded-full", low ? "bg-red-500" : "bg-brand-500")} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function PackageMock({ m }: { m: M }) {
  const p = m.pkg;
  return (
    <div className="p-5">
      <div className="mb-4 flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-violet-50 text-violet-700 ring-1 ring-violet-200"><Package className="size-5" /></span>
        <div>
          <p className="text-sm font-semibold">{p.title}</p>
          <p className="text-xs text-black/50">{p.patient}</p>
        </div>
      </div>
      <div className="grid grid-cols-6 gap-1.5">
        {Array.from({ length: p.total }).map((_, i) => (
          <motion.span
            key={i}
            initial={{ scale: 0.6, opacity: 0 }}
            whileInView={{ scale: 1, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 * i }}
            className={cn("grid aspect-square place-items-center rounded-lg text-xs font-semibold", i < p.used ? "bg-violet-600 text-white" : "bg-stone-100 text-black/30 ring-1 ring-line")}
          >
            {i < p.used ? <Check className="size-4" /> : i + 1}
          </motion.span>
        ))}
      </div>
      <p className="mt-3 text-xs font-medium text-violet-700">{p.left}</p>
      <p className="text-xs text-black/50">{p.next}</p>
    </div>
  );
}

export function ReportMock({ m }: { m: M }) {
  const r = m.report;
  return (
    <div className="p-5">
      <p className="text-xs text-black/50">{r.title}</p>
      <p className="mt-1 flex items-baseline gap-2 text-2xl font-semibold tabular-nums">
        {r.value}
        <span className="text-xs font-medium text-emerald-700">{r.delta}</span>
      </p>
      <p className="mb-2 mt-4 text-xs font-medium">{r.bySource}</p>
      <div className="space-y-2">
        {r.sources.map((s, i) => (
          <div key={s.name} className="flex items-center gap-2 text-xs">
            <span className="w-16 shrink-0 truncate text-black/60">{s.name}</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-stone-100">
              <motion.div initial={{ width: 0 }} whileInView={{ width: `${s.v * 2}%` }} viewport={{ once: true }} transition={{ delay: i * 0.1, duration: 0.7 }} className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600" />
            </div>
            <span className="w-8 text-end tabular-nums">{s.v}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PatientMock({ m }: { m: M }) {
  const p = m.patient;
  return (
    <div className="p-5">
      <div className="flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-full bg-gradient-to-br from-brand-200 to-brand-400 text-ink"><UserRound className="size-5" /></span>
        <div className="flex-1">
          <p className="text-sm font-semibold">{p.name}</p>
          <p className="text-xs text-black/50">{p.meta}</p>
        </div>
        <span className="grid size-8 place-items-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200"><MessageCircle className="size-4" /></span>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {p.stats.map((s) => (
          <div key={s.k} className="rounded-xl bg-stone-50 p-2 text-center ring-1 ring-line">
            <p className="text-sm font-semibold tabular-nums">{s.v}</p>
            <p className="text-[10px] text-black/50">{s.k}</p>
          </div>
        ))}
      </div>
      <ol className="mt-4 space-y-2 border-s-2 border-brand-200 ps-3 text-xs">
        {p.timeline.map((t) => (
          <li key={t} className="relative before:absolute before:-start-[17px] before:top-1.5 before:size-2 before:rounded-full before:bg-brand-500">{t}</li>
        ))}
      </ol>
    </div>
  );
}

export function RolesMock({ m }: { m: M }) {
  return (
    <div className="space-y-2 p-5">
      {m.roles.map((r, i) => (
        <div key={r.role} className="flex items-center gap-3 rounded-xl p-3 ring-1 ring-line">
          <span className={cn("grid size-9 place-items-center rounded-lg", ["bg-sky-50 text-sky-700", "bg-amber-50 text-amber-700", "bg-emerald-50 text-emerald-700"][i])}>
            <ShieldCheck className="size-4.5" />
          </span>
          <div className="text-xs">
            <p className="font-semibold">{r.role}</p>
            <p className="text-black/50">{r.can}</p>
          </div>
          <Check className="ms-auto size-4 text-emerald-600" />
        </div>
      ))}
    </div>
  );
}

/** Floating toast used around the hero. */
export function Toast({ icon: Icon, text, tone = "amber", className, delay = 0 }: { icon: typeof Boxes; text: string; tone?: "amber" | "emerald" | "red" | "sky"; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  const t = { amber: "text-amber-600 bg-amber-50", emerald: "text-emerald-600 bg-emerald-50", red: "text-red-600 bg-red-50", sky: "text-sky-600 bg-sky-50" }[tone];
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 12, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay, duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
      className={cn("absolute z-20 hidden items-center gap-2 rounded-2xl border border-black/5 bg-white/95 px-3 py-2 text-xs font-medium text-ink shadow-xl shadow-black/20 backdrop-blur sm:flex", className)}
    >
      <span className={cn("grid size-7 place-items-center rounded-lg", t)}><Icon className="size-4" /></span>
      {text}
    </motion.div>
  );
}

export const moduleMocks = {
  calendar: CalendarMock,
  billing: InvoiceMock,
  cash: DrawerMock,
  inventory: StockMock,
  packages: PackageMock,
  reports: ReportMock,
  patients: PatientMock,
  team: RolesMock,
} as const;

export function ModuleMock({ id, m, l }: { id: string; m: M; l: Locale }) {
  const More = moreMocks[id as keyof typeof moreMocks];
  if (More) return <More l={l} />;
  const Mock = moduleMocks[id as keyof typeof moduleMocks] ?? CalendarMock;
  return <Mock m={m} />;
}
