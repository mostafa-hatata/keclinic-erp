import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, CloudUpload, DatabaseBackup, Globe2, KeyRound, ShieldCheck, Users, Webhook, X } from "lucide-react";
import { specialtyList } from "@/content/specialties";
import { changelog } from "@/content/changelog";
import { featureCopy } from "@/content/features";
import { formatDate } from "@/lib/format";
import { specialtyIcons } from "@/components/site/specialty-icons";
import type { Dict } from "@/content/ar";
import { appLinks, DEMO_URL, href, type Locale } from "@/lib/site";
import { cn } from "@/lib/cn";
import { BlurFade } from "@/components/magic/blur-fade";
import { NumberTicker } from "@/components/magic/number-ticker";
import { SpotlightCard } from "@/components/magic/spotlight-card";
import { CalendarMock, DrawerMock, InvoiceMock, PackageMock, ReportMock, StockMock } from "@/components/mock/mocks";
import { SectionHeading } from "@/components/site/section";

export function Bento({ d }: { d: Dict }) {
  const b = d.home.bento;
  const it = Object.fromEntries(b.items.map((x) => [x.key, x])) as Record<string, (typeof b.items)[number]>;
  const Card = ({ k, className, children }: { k: string; className?: string; children: React.ReactNode }) => (
    <SpotlightCard className={cn("flex flex-col", className)}>
      <div className="flex-1 overflow-hidden border-b border-line bg-gradient-to-b from-stone-50 to-white">{children}</div>
      <div className="p-6">
        <h3 className="text-lg font-semibold tracking-tight">{it[k]!.title}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">{it[k]!.body}</p>
      </div>
    </SpotlightCard>
  );
  return (
    <section className="bg-white py-24 sm:py-28">
      <div className="container-x">
        <SectionHeading eyebrow={b.eyebrow} title={b.title} sub={b.sub} />
        <div className="mt-12 grid gap-4 md:grid-cols-6">
          <BlurFade className="md:col-span-4">
            <Card k="calendar" className="h-full"><CalendarMock m={d.mock} /></Card>
          </BlurFade>
          <BlurFade delay={0.05} className="md:col-span-2">
            <Card k="billing" className="h-full"><InvoiceMock m={d.mock} /></Card>
          </BlurFade>
          <BlurFade className="md:col-span-2">
            <Card k="cash" className="h-full"><DrawerMock m={d.mock} /></Card>
          </BlurFade>
          <BlurFade delay={0.05} className="md:col-span-2">
            <Card k="stock" className="h-full"><StockMock m={d.mock} /></Card>
          </BlurFade>
          <BlurFade delay={0.1} className="md:col-span-2">
            <Card k="packages" className="h-full"><PackageMock m={d.mock} /></Card>
          </BlurFade>
          <BlurFade className="md:col-span-6">
            <SpotlightCard className="grid items-center md:grid-cols-2">
              <div className="p-8">
                <h3 className="text-2xl font-semibold tracking-tight">{it.reports!.title}</h3>
                <p className="mt-2 max-w-md leading-relaxed text-muted">{it.reports!.body}</p>
                <Link href={href(d.locale as Locale, "/features/reports")} className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800">
                  {d.common.learnMore}
                  {d.dir === "rtl" ? <ArrowLeft className="size-4" /> : <ArrowRight className="size-4" />}
                </Link>
              </div>
              <div className="border-t border-line bg-gradient-to-b from-stone-50 to-white md:border-s md:border-t-0">
                <ReportMock m={d.mock} />
              </div>
            </SpotlightCard>
          </BlurFade>
        </div>
      </div>
    </section>
  );
}

export function Specialties({ d }: { d: Dict }) {
  const s = d.home.specialties;
  const l = d.locale as Locale;
  const Arrow = d.dir === "rtl" ? ArrowLeft : ArrowRight;
  return (
    <section className="py-24 sm:py-28">
      <div className="container-x">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow={s.eyebrow} title={s.title} sub={s.sub} />
          <Link href={href(l, "/specialties")} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800">
            {s.cta}
            <Arrow className="size-4" />
          </Link>
        </div>
        <div className="mt-12 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {specialtyList.map((x, i) => {
            const Icon = specialtyIcons[x.slug];
            const c = x[l];
            return (
              <BlurFade key={x.slug} delay={(i % 4) * 0.04} className={cn(x.slug === "polyclinic" && "col-span-2 md:col-span-1 lg:col-span-2")}>
                <Link href={href(l, `/specialties/${x.slug}`)} className="group block h-full">
                  <SpotlightCard className={cn("h-full p-5", x.slug === "polyclinic" && "bg-gradient-to-br from-brand-50 to-white")}>
                    <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-100 transition group-hover:bg-brand-600 group-hover:text-white"><Icon className="size-5" /></span>
                    <h3 className="mt-4 font-semibold">{c.name}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{c.short}</p>
                  </SpotlightCard>
                </Link>
              </BlurFade>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function Compare({ d }: { d: Dict }) {
  const c = d.home.compare;
  return (
    <section className="py-24 sm:py-28">
      <div className="container-x">
        <SectionHeading eyebrow={c.eyebrow} title={c.title} center />
        <div className="mx-auto mt-12 grid max-w-5xl gap-4 md:grid-cols-2">
          <BlurFade>
            <div className="h-full rounded-3xl border border-dashed border-stone-300 bg-stone-100/60 p-7">
              <p className="text-sm font-semibold text-stone-500">{c.before}</p>
              <ul className="mt-5 space-y-3">
                {c.beforeItems.map((x) => (
                  <li key={x} className="flex items-start gap-3 text-sm text-stone-600">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-red-100 text-red-600"><X className="size-3" /></span>
                    {x}
                  </li>
                ))}
              </ul>
            </div>
          </BlurFade>
          <BlurFade delay={0.08}>
            <div className="relative h-full overflow-hidden rounded-3xl border border-brand-200 bg-gradient-to-br from-brand-50 to-white p-7 shadow-[0_20px_50px_-20px_rgb(245_158_11/0.4)]">
              <p className="text-sm font-semibold text-brand-800">{c.after}</p>
              <ul className="mt-5 space-y-3">
                {c.afterItems.map((x) => (
                  <li key={x} className="flex items-start gap-3 text-sm font-medium">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700"><Check className="size-3" /></span>
                    {x}
                  </li>
                ))}
              </ul>
            </div>
          </BlurFade>
        </div>
      </div>
    </section>
  );
}

export function Steps({ d }: { d: Dict }) {
  const s = d.home.steps;
  return (
    <section className="bg-white py-24 sm:py-28">
      <div className="container-x">
        <SectionHeading eyebrow={s.eyebrow} title={s.title} center />
        <ol className="relative mx-auto mt-14 grid max-w-5xl gap-6 md:grid-cols-3">
          <div aria-hidden className="absolute inset-x-[16%] top-7 hidden h-px bg-gradient-to-r from-transparent via-brand-300 to-transparent md:block" />
          {s.items.map((x, i) => (
            <BlurFade as="li" key={x.title} delay={i * 0.08} className="relative text-center">
              <span className="relative mx-auto grid size-14 place-items-center rounded-2xl bg-ink text-lg font-semibold text-brand-300 shadow-lg shadow-black/20">
                {new Intl.NumberFormat(d.locale === "ar" ? "ar-EG" : "en").format(i + 1)}
              </span>
              <h3 className="mt-5 text-lg font-semibold">{x.title}</h3>
              <p className="mt-1.5 text-sm text-muted">{x.body}</p>
            </BlurFade>
          ))}
        </ol>
        <BlurFade className="mt-12 text-center">
          <a href={appLinks.signUp} className="btn-brand px-7 py-3.5 text-base">
            {d.home.hero.cta}
            {d.dir === "rtl" ? <ArrowLeft className="size-4" /> : <ArrowRight className="size-4" />}
          </a>
          <p className="mx-auto mt-4 max-w-md text-sm text-muted">{s.help}</p>
        </BlurFade>
      </div>
    </section>
  );
}


/** Right under the hero: honest numbers only (live module count, templates, setup time, no card) and the last release date. */
export function ProofBar({ d }: { d: Dict }) {
  const l = d.locale as Locale;
  const p = d.home.proof;
  const live = featureCopy(l).filter((f) => f.status === "live").length;
  const items = [
    { value: live, suffix: "", label: p.modules },
    { value: specialtyList.filter((x) => x.slug !== "polyclinic").length, suffix: "", label: p.specialties },
    { value: 10, suffix: "", label: p.minutes },
    { value: 0, suffix: "", label: p.card },
  ];
  const last = changelog[0];
  return (
    <section className="border-b border-line bg-white py-10">
      <div className="container-x">
        <dl className="grid grid-cols-2 gap-6 md:grid-cols-4">
          {items.map((s, i) => (
            <BlurFade key={s.label} delay={i * 0.05} className="text-center">
              <dt className="sr-only">{s.label}</dt>
              <dd className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                <NumberTicker value={s.value} locale={d.locale} suffix={s.suffix} />
              </dd>
              <dd className="mt-1 text-sm text-muted">{s.label}</dd>
            </BlurFade>
          ))}
        </dl>
        {last && (
          <p className="mt-6 text-center text-xs text-muted">
            {p.updated}:{" "}
            <Link href={href(l, "/changelog")} className="font-medium text-ink underline decoration-brand-300 underline-offset-4 hover:text-brand-700">
              {formatDate(last.date, l)} · {last[l].title}
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}

const techIcons = { isolation: ShieldCheck, backup: DatabaseBackup, roles: Users, api: Webhook, markets: Globe2, export: CloudUpload } as const;

/** For the technical buyer: security, permissions, API and data ownership, all things that work today. */
export function Tech({ d }: { d: Dict }) {
  const t = d.home.tech;
  const l = d.locale as Locale;
  const Arrow = d.dir === "rtl" ? ArrowLeft : ArrowRight;
  return (
    <section className="relative overflow-hidden bg-ink py-24 text-white sm:py-28">
      <div aria-hidden className="grid-bg mask-radial absolute inset-0" />
      <div aria-hidden className="absolute end-1/4 top-0 size-96 rounded-full bg-brand-500/15 blur-3xl" />
      <div className="container-x relative">
        <SectionHeading eyebrow={t.eyebrow} title={t.title} sub={t.sub} dark />
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {t.items.map((x, i) => {
            const Icon = techIcons[x.key as keyof typeof techIcons] ?? KeyRound;
            return (
              <BlurFade key={x.key} delay={(i % 3) * 0.05}>
                <SpotlightCard dark className="h-full p-6">
                  <span className="grid size-10 place-items-center rounded-xl bg-brand-500/15 text-brand-300 ring-1 ring-brand-400/20"><Icon className="size-5" /></span>
                  <h3 className="mt-4 font-semibold">{x.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-white/60">{x.body}</p>
                </SpotlightCard>
              </BlurFade>
            );
          })}
        </div>
        <div className="mt-10 flex flex-wrap gap-5 text-sm font-semibold">
          <Link href={href(l, "/features")} className="inline-flex items-center gap-1.5 text-brand-300 hover:text-brand-200">{t.features}<Arrow className="size-4" /></Link>
          <Link href={href(l, "/integrations")} className="inline-flex items-center gap-1.5 text-brand-300 hover:text-brand-200">{t.integrations}<Arrow className="size-4" /></Link>
          <a href={DEMO_URL} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 text-white/70 hover:text-white">{d.common.bookDemo}<Arrow className="size-4" /></a>
        </div>
      </div>
    </section>
  );
}
