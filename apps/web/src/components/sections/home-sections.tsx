import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Sparkles, Smile, X } from "lucide-react";
import type { Dict } from "@/content/ar";
import { href, type Locale } from "@/lib/site";
import { cn } from "@/lib/cn";
import { BlurFade } from "@/components/magic/blur-fade";
import { Marquee } from "@/components/magic/marquee";
import { NumberTicker } from "@/components/magic/number-ticker";
import { SpotlightCard } from "@/components/magic/spotlight-card";
import { CalendarMock, DrawerMock, InvoiceMock, PackageMock, ReportMock, StockMock } from "@/components/mock/mocks";
import { SectionHeading } from "@/components/site/section";

export function SpecialtyStrip({ d }: { d: Dict }) {
  const all = [d.home.specialties.aesthetics.title, d.home.specialties.dental.title, ...d.home.specialties.others];
  return (
    <section className="border-b border-line bg-white py-8">
      <p className="mb-5 text-center text-sm text-muted">{d.home.strip}</p>
      <Marquee rtl={d.dir === "rtl"} duration="45s">
        {all.map((s) => (
          <span key={s} className="chip whitespace-nowrap px-4 py-2 text-sm">
            <span className="size-1.5 rounded-full bg-brand-500" />
            {s}
          </span>
        ))}
      </Marquee>
    </section>
  );
}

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
                <Link href={href(d.locale as Locale, "/features#reports")} className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800">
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

export function Stats({ d }: { d: Dict }) {
  return (
    <section className="relative overflow-hidden bg-ink py-16 text-white">
      <div aria-hidden className="grid-bg absolute inset-0 opacity-60" />
      <div className="container-x relative grid grid-cols-2 gap-8 md:grid-cols-4">
        {d.home.stats.map((s, i) => (
          <BlurFade key={s.label} delay={i * 0.05} className="text-center">
            <p className="light-gradient-text text-4xl font-semibold tracking-tight sm:text-5xl">
              <NumberTicker value={s.value} locale={d.locale} suffix={s.suffix} />
            </p>
            <p className="mt-2 text-sm text-white/55">{s.label}</p>
          </BlurFade>
        ))}
      </div>
    </section>
  );
}

export function Specialties({ d }: { d: Dict }) {
  const s = d.home.specialties;
  const l = d.locale as Locale;
  const Arrow = d.dir === "rtl" ? ArrowLeft : ArrowRight;
  const big = [
    { slug: "aesthetics", icon: Sparkles, data: s.aesthetics, grad: "from-rose-100 via-amber-50 to-white", ring: "bg-rose-500/10 text-rose-600" },
    { slug: "dental", icon: Smile, data: s.dental, grad: "from-sky-100 via-cyan-50 to-white", ring: "bg-sky-500/10 text-sky-600" },
  ];
  return (
    <section className="py-24 sm:py-28">
      <div className="container-x">
        <SectionHeading eyebrow={s.eyebrow} title={s.title} sub={s.sub} />
        <div className="mt-12 grid gap-4 md:grid-cols-2">
          {big.map((b, i) => (
            <BlurFade key={b.slug} delay={i * 0.06}>
              <Link href={href(l, `/specialties/${b.slug}`)} className="group block h-full">
                <SpotlightCard className={cn("h-full bg-gradient-to-br p-8", b.grad)}>
                  <span className={cn("grid size-12 place-items-center rounded-2xl", b.ring)}><b.icon className="size-6" /></span>
                  <h3 className="mt-6 text-2xl font-semibold tracking-tight">{b.data.title}</h3>
                  <p className="mt-2 max-w-md leading-relaxed text-muted">{b.data.body}</p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {b.data.tags.map((t) => <span key={t} className="chip">{t}</span>)}
                  </div>
                  <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
                    {d.common.learnMore}
                    <Arrow className="size-4 transition group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
                  </span>
                </SpotlightCard>
              </Link>
            </BlurFade>
          ))}
        </div>
        <BlurFade delay={0.1}>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span className="me-2 text-sm text-muted">{s.more}</span>
            {s.others.map((o) => <span key={o} className="chip px-3.5 py-1.5 text-sm">{o}</span>)}
            <Link href={href(l, "/specialties")} className="ms-auto text-sm font-semibold text-brand-700 hover:text-brand-800">{s.cta}</Link>
          </div>
        </BlurFade>
      </div>
    </section>
  );
}

export function Markets({ d }: { d: Dict }) {
  const m = d.home.markets;
  const l = d.locale as Locale;
  const cards = [
    { key: "eg", data: m.eg, path: "/egypt", flag: "🇪🇬", cur: d.common.currencyEg },
    { key: "sa", data: m.sa, path: "/saudi", flag: "🇸🇦", cur: d.common.currencySa },
  ];
  return (
    <section className="relative overflow-hidden bg-ink py-24 text-white sm:py-28">
      <div aria-hidden className="grid-bg mask-radial absolute inset-0" />
      <div aria-hidden className="absolute start-1/4 top-0 size-96 rounded-full bg-brand-500/15 blur-3xl" />
      <div className="container-x relative">
        <SectionHeading eyebrow={m.eyebrow} title={m.title} sub={m.sub} dark center />
        <div className="mx-auto mt-12 grid max-w-4xl gap-4 md:grid-cols-2">
          {cards.map((c, i) => (
            <BlurFade key={c.key} delay={i * 0.06}>
              <SpotlightCard dark className="h-full p-7">
                <div className="flex items-center justify-between">
                  <span className="text-4xl" aria-hidden>{c.flag}</span>
                  <span className="rounded-full border border-white/10 px-3 py-1 font-mono text-xs text-brand-200">{c.cur}</span>
                </div>
                <h3 className="mt-5 text-2xl font-semibold">{c.data.name}</h3>
                <ul className="mt-4 space-y-2.5 text-sm text-white/75">
                  {c.data.points.map((p, j) => (
                    <li key={p} className="flex items-center gap-2">
                      <Check className="size-4 shrink-0 text-brand-300" />
                      {p}
                      {c.data.soon.includes(j) && <span className="soon">{d.common.soon}</span>}
                    </li>
                  ))}
                </ul>
                <Link href={href(l, c.path)} className="mt-6 inline-flex text-sm font-semibold text-brand-300 hover:text-brand-200">{m.cta} {d.dir === "rtl" ? "←" : "→"}</Link>
              </SpotlightCard>
            </BlurFade>
          ))}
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
      </div>
    </section>
  );
}

export function Family({ d }: { d: Dict }) {
  const f = d.home.family;
  return (
    <section className="py-24 sm:py-28">
      <div className="container-x">
        <SectionHeading eyebrow={f.eyebrow} title={f.title} sub={f.sub} />
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {f.items.map((x, i) => (
            <BlurFade key={x.name} delay={i * 0.06}>
              <a href={x.href} target="_blank" rel="noopener" className="group block h-full">
                <SpotlightCard className="h-full p-7">
                  <span className={cn("grid size-12 place-items-center rounded-2xl bg-gradient-to-br text-lg font-bold text-white shadow-lg", x.color)}>{x.name.slice(2, 3)}</span>
                  <h3 className="mt-5 text-xl font-semibold">{x.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{x.body}</p>
                  <span className="mt-5 inline-flex text-xs font-medium text-muted group-hover:text-ink">{x.href.replace("https://", "")} ↗</span>
                </SpotlightCard>
              </a>
            </BlurFade>
          ))}
        </div>
      </div>
    </section>
  );
}
