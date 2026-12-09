"use client";
import { motion } from "motion/react";
import { CalendarDays, Cloud, ShieldCheck, Sparkles, Users, Zap, Check, ArrowUpRight } from "lucide-react";
import type { Content } from "@/content";

const icons = { calendar: CalendarDays, users: Users, sparkles: Sparkles, shield: ShieldCheck, cloud: Cloud, zap: Zap } as const;

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-60px" },
  transition: { duration: 0.5, ease: "easeOut" },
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

function MockDashboard({ rtl }: { rtl: boolean }) {
  const rows = rtl
    ? [["١٠:٠٠", "منى أحمد", "بوتوكس", "مؤكد"], ["١١:٣٠", "سارة علي", "تنظيف أسنان", "وصل"], ["١:٠٠", "ريم خالد", "ليزر", "محجوز"]]
    : [["10:00", "Mona Ahmed", "Botox", "Confirmed"], ["11:30", "Sara Ali", "Dental cleaning", "Arrived"], ["1:00", "Reem Khaled", "Laser", "Booked"]];
  return (
    <div className="rounded-3xl border border-white/60 bg-white/80 p-4 shadow-2xl shadow-brand-900/10 backdrop-blur">
      <div className="mb-4 grid grid-cols-3 gap-3">
        {[["12", rtl ? "مواعيد النهارده" : "Today"], ["348", rtl ? "مريض" : "Patients"], ["19", rtl ? "خدمة" : "Services"]].map(([n, l]) => (
          <div key={l} className="rounded-2xl bg-brand-50 p-3">
            <p className="text-2xl font-bold text-brand-900">{n}</p>
            <p className="text-xs text-brand-700">{l}</p>
          </div>
        ))}
      </div>
      <ul className="space-y-2">
        {rows.map(([time, name, svc, st], i) => (
          <motion.li
            key={name}
            initial={{ opacity: 0, x: rtl ? -16 : 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.6 + i * 0.15 }}
            className="flex items-center gap-3 rounded-xl border border-black/5 bg-white px-3 py-2.5 text-sm"
          >
            <span className="w-12 font-semibold text-brand-700">{time}</span>
            <span className="flex-1">
              <span className="block font-medium">{name}</span>
              <span className="text-xs text-black/50">{svc}</span>
            </span>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700">{st}</span>
          </motion.li>
        ))}
      </ul>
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

      <section className="relative">
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(50%_60%_at_70%_10%,var(--color-brand-100),transparent),radial-gradient(40%_50%_at_10%_40%,oklch(0.95_0.04_90),transparent)]" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgb(0_0_0/0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgb(0_0_0/0.04)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-16 lg:grid-cols-2 lg:pt-24">
          <div>
            <motion.span {...fadeUp} className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-3 py-1 text-xs font-semibold text-brand-700">
              <span className="size-1.5 animate-pulse rounded-full bg-brand-500" /> {c.hero.badge}
            </motion.span>
            <motion.h1 {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.05 }} className="mt-5 whitespace-pre-line text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              {c.hero.title}
            </motion.h1>
            <motion.p {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.1 }} className="mt-5 max-w-xl text-lg text-black/60">{c.hero.sub}</motion.p>
            <motion.div {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.15 }} className="mt-8 flex flex-wrap items-center gap-3">
              <a href={c.cta.href} className="group inline-flex items-center gap-2 rounded-2xl bg-brand-600 px-6 py-3.5 font-semibold text-white shadow-lg shadow-brand-600/25 transition hover:-translate-y-0.5 hover:bg-brand-700">
                {c.cta.label}
                <ArrowUpRight className="size-4 transition group-hover:-translate-y-0.5 rtl:-scale-x-100" />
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
          <div className="flex shrink-0 animate-[marquee_30s_linear_infinite] gap-3 pe-3 rtl:animate-[marquee-rtl_30s_linear_infinite]">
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
              <motion.div
                key={f.title}
                {...fadeUp}
                transition={{ ...fadeUp.transition, delay: i * 0.06 }}
                className="group rounded-3xl border border-black/5 bg-white p-6 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-900/5"
              >
                <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700 transition group-hover:bg-brand-600 group-hover:text-white">
                  <Icon className="size-6" />
                </span>
                <h3 className="mt-4 text-lg font-bold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-black/60">{f.body}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      <section className="bg-brand-900 py-20 text-white">
        <div className="mx-auto max-w-6xl px-5">
          <motion.h2 {...fadeUp} className="text-center text-3xl font-bold">{c.stepsTitle}</motion.h2>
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

      <section className="mx-auto max-w-4xl px-5 py-24 text-center">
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
      </section>

      <footer className="border-t border-black/5 py-8 text-center text-sm text-black/40">{c.footer} {new Date().getFullYear()}</footer>
    </div>
  );
}
