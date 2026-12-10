import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarDays, Check, Clock3, Hourglass } from "lucide-react";
import type { Dict } from "@/content/ar";
import { appLinks, DEMO_URL, href, type Locale } from "@/lib/site";
import { BlurFade } from "@/components/magic/blur-fade";
import { BorderBeam } from "@/components/magic/border-beam";
import { BrowserFrame } from "@/components/magic/browser-frame";
import { CalendarMock, InvoiceMock, PackageMock, StockMock } from "@/components/mock/mocks";
import { CtaBand } from "@/components/site/cta-band";
import { SectionHeading } from "@/components/site/section";
import { Shell } from "@/components/site/shell";

export function SpecialtyDetailPage({ d, slug }: { d: Dict; slug: "aesthetics" | "dental" }) {
  const s = d[slug];
  const sh = d.specialtyShared;
  const l = d.locale as Locale;
  const Arrow = d.dir === "rtl" ? ArrowLeft : ArrowRight;
  const accent = slug === "aesthetics" ? "bg-rose-500/20" : "bg-sky-500/20";
  return (
    <Shell d={d} path={`/specialties/${slug}`} crumbs={[{ name: d.nav.specialties, path: "/specialties" }, { name: s.eyebrow, path: `/specialties/${slug}` }]}>
      <section className="relative overflow-hidden bg-ink pb-24 pt-36 text-white sm:pt-40">
        <div aria-hidden className="grid-bg mask-radial absolute inset-0" />
        <div aria-hidden className={`absolute -top-32 end-0 size-[30rem] animate-glow rounded-full blur-3xl ${accent}`} />
        <div aria-hidden className="absolute -bottom-40 start-0 size-[26rem] rounded-full bg-brand-500/15 blur-3xl" />
        <div className="container-x relative grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <BlurFade><span className="eyebrow-dark">{s.eyebrow}</span></BlurFade>
            <BlurFade delay={0.05}><h1 className="h-display mt-5">{s.title}</h1></BlurFade>
            <BlurFade delay={0.1}><p className="mt-5 max-w-xl text-lg leading-relaxed text-white/60">{s.sub}</p></BlurFade>
            <BlurFade delay={0.15}>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href={appLinks.signUp} className="btn-brand px-6">{d.common.startFree}<Arrow className="size-4" /></a>
                <a href={DEMO_URL} target="_blank" rel="noopener" className="btn-ghost-dark px-6"><CalendarDays className="size-4" />{d.common.bookDemo}</a>
              </div>
            </BlurFade>
          </div>
          <BlurFade delay={0.2} y={30}>
            <div className="relative">
              <BrowserFrame className="relative">
                {slug === "aesthetics" ? <PackageMock m={d.mock} /> : <InvoiceMock m={d.mock} />}
              </BrowserFrame>
              <BorderBeam size={220} duration={10} />
              <div className="absolute -bottom-14 -end-6 hidden w-64 animate-float rounded-2xl bg-white text-ink shadow-2xl sm:block">
                <StockMock m={{ ...d.mock, stock: { ...d.mock.stock, items: d.mock.stock.items.slice(0, 2) } }} />
              </div>
            </div>
          </BlurFade>
        </div>
      </section>

      <section className="container-x py-24">
        <SectionHeading eyebrow={sh.painsEyebrow} title={s.pains.title} />
        <div className="mt-12 grid gap-4 md:grid-cols-2">
          {s.pains.items.map((p, i) => (
            <BlurFade key={p.p} delay={(i % 2) * 0.06}>
              <div className="card h-full p-6">
                <p className="text-sm text-stone-500 line-through decoration-red-300">{p.p}</p>
                <p className="mt-3 flex items-start gap-2.5 font-medium">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700"><Check className="size-3" /></span>
                  {p.s}
                </p>
              </div>
            </BlurFade>
          ))}
        </div>
      </section>

      <section className="bg-white py-24">
        <div className="container-x grid items-start gap-12 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow={sh.templateEyebrow} title={s.template.title} sub={sh.editable} />
            <BlurFade delay={0.1}>
              <BrowserFrame className="mt-10"><CalendarMock m={d.mock} /></BrowserFrame>
            </BlurFade>
          </div>
          <BlurFade delay={0.1}>
            <ul className="grid gap-2 sm:grid-cols-2">
              {s.template.services.map((x) => (
                <li key={x} className="flex items-center gap-2.5 rounded-2xl border border-line bg-canvas px-4 py-3 text-sm">
                  <Clock3 className="size-4 shrink-0 text-brand-600" />
                  {x}
                </li>
              ))}
            </ul>
            <div className="mt-8 rounded-3xl border border-violet-200 bg-violet-50/60 p-6">
              <p className="flex items-center gap-2 text-sm font-semibold text-violet-800"><Hourglass className="size-4" />{s.soon.title}</p>
              <ul className="mt-4 space-y-2 text-sm text-violet-900/80">
                {s.soon.items.map((x) => <li key={x} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-violet-400" />{x}</li>)}
              </ul>
            </div>
          </BlurFade>
        </div>
      </section>

      <section className="container-x pt-24">
        <Link href={href(l, "/specialties")} className="card group flex flex-wrap items-center justify-between gap-4 p-6 transition hover:shadow-lg">
          <div>
            <p className="font-semibold">{sh.otherTitle}</p>
            <p className="text-sm text-muted">{sh.otherBody}</p>
          </div>
          <span className="btn-outline">{d.nav.allSpecialties}<Arrow className="size-4" /></span>
        </Link>
      </section>
      <CtaBand d={d} />
    </Shell>
  );
}
