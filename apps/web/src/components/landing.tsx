"use client";
import { useEffect, useRef } from "react";
import { animate, motion, useInView } from "motion/react";
import {
  ArrowUpRight,
  BarChart3,
  Boxes,
  CalendarDays,
  Check,
  ChevronDown,
  Cloud,
  Package,
  Receipt,
  ShieldCheck,
  TrendingUp,
  Users,
  Vault,
} from "lucide-react";
import type { Content } from "@/content";

const icons = { calendar: CalendarDays, users: Users, shield: ShieldCheck, cloud: Cloud, receipt: Receipt, vault: Vault, boxes: Boxes, package: Package, chart: BarChart3 } as const;

const fadeUp = {
  initial: { opacity: 0, y: 24, filter: "blur(6px)" },
  whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
  viewport: { once: true, margin: "-60px" },
  transition: { duration: 0.55, ease: [0.2, 0.8, 0.2, 1] },
} as const;

function Logo({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-lg font-bold">
      <svg viewBox="0 0 64 64" className="size-8" aria-hidden>
        <rect width="64" height="64" rx="16" className="fill-brand-600" />
        <path d="M27 16h10v11h11v10H37v11H27V37H16V27h11z" fill="#fff" />
      </svg>
      {name}
    </span>
  );
}

/** Magic UI BorderBeam pattern: a light travelling around the parent's border. */
function BorderBeam({ size = 200, duration = 9 }: { size?: number; duration?: number }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] border-2 border-transparent [mask-clip:padding-box,border-box] [mask-composite:intersect] [mask-image:linear-gradient(transparent,transparent),linear-gradient(#000,#000)]">
      <div
        className="beam absolute aspect-square bg-gradient-to-l from-brand-500 via-brand-200 to-transparent"
        style={{ width: size, offsetPath: `rect(0 auto auto 0 round ${size}px)`, ["--beam-duration" as string]: `${duration}s` }}
      />
    </div>
  );
}

/** Magic UI NumberTicker pattern. */
function Ticker({ value, suffix = "", locale }: { value: number; suffix?: string; locale: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const fmt = new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-US");
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, value, { duration: 1.2, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => ref.current && (ref.current.textContent = fmt.format(Math.round(v)) + suffix) });
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView]);
  return <span ref={ref}>{fmt.format(value) + suffix}</span>;
}

/** Magic UI MagicCard pattern: spotlight follows the pointer. */
function SpotCard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      onPointerMove={(e) => {
        const r = ref.current!.getBoundingClientRect();
        ref.current!.style.setProperty("--mx", `${e.clientX - r.left}px`);
        ref.current!.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
      className={`group relative overflow-hidden rounded-3xl border border-black/5 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-900/5 before:pointer-events-none before:absolute before:inset-0 before:opacity-0 before:transition before:duration-300 before:bg-[radial-gradient(300px_circle_at_var(--mx)_var(--my),var(--color-brand-100),transparent_70%)] hover:before:opacity-100 ${className}`}
    >
      <div className="relative">{children}</div>
    </div>
  );
}

function MockDashboard({ rtl }: { rtl: boolean }) {
  const T = (ar: string, en: string) => (rtl ? ar : en);
  const rows = [
    ["10:00", T("منى أحمد", "Mona Ahmed"), T("بوتوكس · د. هالة", "Botox · Dr Hala"), T("وصل", "Arrived"), "bg-amber-50 text-amber-800"],
    ["11:30", T("سارة علي", "Sara Ali"), T("ليزر · جهاز ١ · باكدج ٣/٦", "Laser · Device 1 · pkg 3/6"), T("في الجلسة", "In session"), "bg-violet-50 text-violet-800"],
    ["13:00", T("ريم خالد", "Reem Khaled"), T("تنظيف أسنان · كرسي ٢", "Cleaning · Chair 2"), T("مؤكد", "Confirmed"), "bg-indigo-50 text-indigo-800"],
  ];
  const bars = [28, 40, 34, 52, 46, 61, 58, 72, 66, 84];
  return (
    <div className="relative rounded-3xl border border-white/70 bg-white/85 p-4 shadow-2xl shadow-brand-900/15 backdrop-blur">
      <BorderBeam size={240} duration={10} />
      <div className="mb-3 grid grid-cols-3 gap-2.5">
        {[
          [T("تحصيل النهارده", "Collected today"), T("١٨٬٤٥٠ ج.م", "EGP 18,450"), "text-emerald-700"],
          [T("ديون على المرضى", "Owed"), T("٣٬٢٠٠ ج.م", "EGP 3,200"), "text-amber-700"],
          [T("مواعيد", "Visits"), T("٢٤", "24"), "text-brand-900"],
        ].map(([l, v, c]) => (
          <div key={l} className="rounded-2xl bg-brand-50/70 p-3">
            <p className="text-[11px] text-black/50">{l}</p>
            <p className={`mt-1 text-lg font-bold ${c}`}>{v}</p>
          </div>
        ))}
      </div>
      <div className="mb-3 rounded-2xl border border-black/5 bg-white p-3">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-semibold">{T("التحصيل آخر ١٠ أيام", "Collections, 10 days")}</span>
          <span className="inline-flex items-center gap-1 font-medium text-emerald-700"><TrendingUp className="size-3.5" />+18%</span>
        </div>
        <div className="flex h-20 items-end gap-1.5" dir="ltr">
          {bars.map((h, i) => (
            <motion.span key={i} initial={{ height: 0 }} animate={{ height: `${h}%` }} transition={{ delay: 0.5 + i * 0.05, duration: 0.5 }} className="flex-1 rounded-t-md bg-gradient-to-t from-brand-500 to-brand-200" />
          ))}
        </div>
      </div>
      <ul className="space-y-2">
        {rows.map(([time, name, svc, st, cls], i) => (
          <motion.li key={name} initial={{ opacity: 0, x: rtl ? -16 : 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.8 + i * 0.15 }} className="flex items-center gap-3 rounded-xl border border-black/5 bg-white px-3 py-2 text-sm">
            <span className="w-11 font-semibold tabular-nums text-brand-700">{time}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{name}</span>
              <span className="block truncate text-xs text-black/50">{svc}</span>
            </span>
            <span className={`rounded-full px-2 py-0.5 text-xs ${cls}`}>{st}</span>
          </motion.li>
        ))}
      </ul>
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.5 }} className="absolute -bottom-5 -start-5 hidden items-center gap-2 rounded-2xl border border-black/5 bg-white px-3 py-2 text-xs font-medium shadow-xl sm:flex">
        <Boxes className="size-4 text-red-600" /> {T("جل الليزر قرب يخلص: ٤ عبوات", "Laser gel low: 4 left")}
      </motion.div>
    </div>
  );
}

export function Landing({ c }: { c: Content }) {
  const rtl = c.dir === "rtl";
  return (
    <div className="overflow-x-hidden">
      <header className="sticky top-0 z-20 border-b border-black/5 bg-white/70 backdrop-blur-lg">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
          <Logo name={rtl ? "كي كلينك" : "KeClinic"} />
          <nav className="flex items-center gap-2 text-sm">
            <a href={c.switchHref} className="rounded-lg px-3 py-2 text-black/60 hover:bg-black/5">{c.switchLabel}</a>
            <a href={c.signIn.href} className="rounded-lg px-3 py-2 font-medium hover:bg-black/5">{c.signIn.label}</a>
            <a href={c.cta.href} className="rounded-xl bg-brand-600 px-4 py-2 font-semibold text-white shadow-sm hover:bg-brand-700">{c.cta.label}</a>
          </nav>
        </div>
      </header>

      <section className="relative isolate">
        <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden">
          <div className="aurora absolute -top-1/3 start-1/3 h-[140%] w-[70%] rounded-full bg-[radial-gradient(closest-side,var(--color-brand-100),transparent)] blur-2xl" />
          <div className="aurora absolute -bottom-1/3 -start-1/4 h-[120%] w-[60%] rounded-full bg-[radial-gradient(closest-side,oklch(0.95_0.05_90),transparent)] blur-2xl [animation-delay:-8s]" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(0_0_0/0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgb(0_0_0/0.04)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
        </div>
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-24 pt-16 lg:grid-cols-2 lg:pt-24">
          <div>
            <motion.span {...fadeUp} className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/80 px-3 py-1 text-xs font-semibold text-brand-700 backdrop-blur">
              <span className="size-1.5 animate-pulse rounded-full bg-brand-500" /> <span className="shimmer-text">{c.hero.badge}</span>
            </motion.span>
            <motion.h1 {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.05 }} className="mt-5 whitespace-pre-line text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              {c.hero.title}
            </motion.h1>
            <motion.p {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.1 }} className="mt-5 max-w-xl text-lg leading-relaxed text-black/60">{c.hero.sub}</motion.p>
            <motion.div {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.15 }} className="mt-8 flex flex-wrap items-center gap-3">
              <a href={c.cta.href} className="group relative inline-flex items-center gap-2 overflow-hidden rounded-2xl bg-brand-700 px-6 py-3.5 font-semibold text-white shadow-lg shadow-brand-600/30 transition hover:-translate-y-0.5">
                <span aria-hidden className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                <span className="relative">{c.cta.label}</span>
                <ArrowUpRight className="relative size-4 transition group-hover:-translate-y-0.5 rtl:-scale-x-100" />
              </a>
              <span className="text-sm text-black/50">{c.hero.note}</span>
            </motion.div>
          </div>
          <motion.div initial={{ opacity: 0, scale: 0.96, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.2 }}>
            <MockDashboard rtl={rtl} />
          </motion.div>
        </div>
      </section>

      <section className="border-y border-black/5 bg-white py-10">
        <p className="mb-6 text-center text-sm font-semibold text-black/50">{c.specialtiesTitle}</p>
        <div className="relative flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
          <div className="flex shrink-0 animate-[marquee_30s_linear_infinite] gap-3 pe-3 hover:[animation-play-state:paused] rtl:animate-[marquee-rtl_30s_linear_infinite]">
            {[...c.specialties, ...c.specialties].map((s, i) => (
              <span key={i} className="whitespace-nowrap rounded-full border border-black/10 bg-canvas px-4 py-2 text-sm font-medium">{s}</span>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-24">
        <motion.h2 {...fadeUp} className="mx-auto max-w-2xl text-center text-3xl font-bold sm:text-4xl">{c.featuresTitle}</motion.h2>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {c.features.map((f, i) => {
            const Icon = icons[f.icon];
            return (
              <motion.div key={f.title} {...fadeUp} transition={{ ...fadeUp.transition, delay: (i % 3) * 0.08 }} className={i === 0 || i === 5 || i === 8 ? "lg:col-span-2" : ""}>
                <SpotCard className="h-full">
                  <span className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-lg shadow-brand-600/25 transition group-hover:scale-105">
                    <Icon className="size-6" />
                  </span>
                  <h3 className="mt-4 text-lg font-bold">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-black/60">{f.body}</p>
                </SpotCard>
              </motion.div>
            );
          })}
        </div>
      </section>

      <section className="relative overflow-hidden bg-brand-900 py-20 text-white">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.08)_1px,transparent_1px)] bg-[size:18px_18px]" />
        <div className="relative mx-auto max-w-6xl px-5">
          <div className="grid gap-6 text-center sm:grid-cols-2 lg:grid-cols-4">
            {c.stats.map((s) => (
              <motion.div key={s.label} {...fadeUp} className="rounded-3xl bg-white/5 p-6 ring-1 ring-white/10">
                <p className="text-4xl font-extrabold tracking-tight"><Ticker value={s.value} suffix={s.suffix} locale={c.lang} /></p>
                <p className="mt-2 text-sm text-white/70">{s.label}</p>
              </motion.div>
            ))}
          </div>
          <motion.h2 {...fadeUp} className="mt-16 text-center text-3xl font-bold">{c.stepsTitle}</motion.h2>
          <ol className="mt-10 grid gap-5 sm:grid-cols-3">
            {c.steps.map((s, i) => (
              <motion.li key={s} {...fadeUp} transition={{ ...fadeUp.transition, delay: i * 0.1 }} className="rounded-3xl bg-white/5 p-6 ring-1 ring-white/10">
                <span className="grid size-10 place-items-center rounded-full bg-brand-500 font-bold">{i + 1}</span>
                <p className="mt-4 text-lg font-semibold">{s}</p>
              </motion.li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 py-24">
        <motion.h2 {...fadeUp} className="text-center text-3xl font-bold">{c.faqTitle}</motion.h2>
        <div className="mt-10 space-y-3">
          {c.faq.map((f) => (
            <details key={f.q} className="group rounded-2xl border border-black/5 bg-white p-5 open:shadow-lg open:shadow-brand-900/5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold">
                {f.q}
                <ChevronDown className="size-4 shrink-0 text-brand-600 transition group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-black/60">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-5 pb-24 text-center">
        <div className="relative overflow-hidden rounded-[2rem] border border-brand-100 bg-gradient-to-br from-brand-50 to-white px-6 py-16">
          <BorderBeam size={260} duration={12} />
          <motion.h2 {...fadeUp} className="text-3xl font-bold sm:text-4xl">{c.finalTitle}</motion.h2>
          <p className="mt-3 text-black/60">{c.finalSub}</p>
          <ul className="mx-auto mt-6 flex flex-wrap justify-center gap-4 text-sm text-black/60">
            {c.hero.note.split("·").map((n) => (
              <li key={n} className="inline-flex items-center gap-1.5"><Check className="size-4 text-brand-600" />{n.trim()}</li>
            ))}
          </ul>
          <a href={c.cta.href} className="mt-8 inline-flex rounded-2xl bg-brand-600 px-8 py-4 font-semibold text-white shadow-lg shadow-brand-600/25 transition hover:-translate-y-0.5 hover:bg-brand-700">
            {c.cta.label}
          </a>
        </div>
      </section>

      <footer className="border-t border-black/5 py-8 text-center text-sm text-black/40">
        {c.footer} {new Date().getFullYear()}
        <span className="mx-2">·</span>
        <a href="/privacy" className="hover:text-brand-700">{rtl ? "الخصوصية" : "Privacy"}</a>
        <span className="mx-2">·</span>
        <a href="/terms" className="hover:text-brand-700">{rtl ? "الشروط" : "Terms"}</a>
      </footer>
    </div>
  );
}
