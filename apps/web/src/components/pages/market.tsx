import type { Locale } from "@/lib/site";
import { ArrowLeft, ArrowRight, Banknote, CalendarDays, Check, CreditCard, Languages, ReceiptText } from "lucide-react";
import type { Dict } from "@/content/ar";
import { appLinks, DEMO_URL } from "@/lib/site";
import { BlurFade } from "@/components/magic/blur-fade";
import { BrowserFrame } from "@/components/magic/browser-frame";
import { SpotlightCard } from "@/components/magic/spotlight-card";
import { DrawerMock, InvoiceMock } from "@/components/mock/mocks";
import { Specialties } from "@/components/sections/home-sections";
import { Tour } from "@/components/sections/tour";
import { CtaBand } from "@/components/site/cta-band";
import { Shell } from "@/components/site/shell";

const icons = [Banknote, CreditCard, Languages, ReceiptText];

export function MarketPage({ d, market }: { d: Dict; market: "eg" | "sa" }) {
  const m = d.market[market];
  const Arrow = d.dir === "rtl" ? ArrowLeft : ArrowRight;
  return (
    <Shell d={d} path={market === "eg" ? "/egypt" : "/saudi"} crumbs={[{ name: m.eyebrow, path: market === "eg" ? "/egypt" : "/saudi" }]}>
      <section className="relative overflow-hidden bg-ink pb-24 pt-36 text-white sm:pt-40">
        <div aria-hidden className="grid-bg mask-radial absolute inset-0" />
        <div aria-hidden className={`absolute -top-32 end-10 size-[28rem] animate-glow rounded-full blur-3xl ${market === "eg" ? "bg-red-500/15" : "bg-emerald-500/15"}`} />
        <div aria-hidden className="absolute -bottom-40 start-0 size-[26rem] rounded-full bg-brand-500/15 blur-3xl" />
        <div className="container-x relative grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <BlurFade><span className="eyebrow-dark"><span aria-hidden>{market === "eg" ? "🇪🇬" : "🇸🇦"}</span>{m.eyebrow}</span></BlurFade>
            <BlurFade delay={0.05}><h1 className="h-display mt-5">{m.title}</h1></BlurFade>
            <BlurFade delay={0.1}><p className="mt-5 max-w-xl text-lg leading-relaxed text-white/60">{m.sub}</p></BlurFade>
            <BlurFade delay={0.15}>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href={appLinks.signUp} className="btn-brand px-6">{d.common.startFree}<Arrow className="size-4" /></a>
                <a href={DEMO_URL} target="_blank" rel="noopener" className="btn-ghost-dark px-6"><CalendarDays className="size-4" />{d.common.bookDemo}</a>
              </div>
            </BlurFade>
          </div>
          <BlurFade delay={0.2} y={30}>
            <div className="relative">
              <BrowserFrame><InvoiceMock m={d.mock} /></BrowserFrame>
              <div className="absolute -bottom-12 -start-10 hidden w-60 animate-float rounded-2xl bg-white text-ink shadow-2xl sm:block"><DrawerMock m={d.mock} /></div>
            </div>
          </BlurFade>
        </div>
      </section>
      <section className="container-x py-24">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {m.points.map((p, i) => {
            const Icon = icons[i]!;
            return (
              <BlurFade key={p.title} delay={i * 0.05}>
                <SpotlightCard className="h-full p-6">
                  <span className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-100"><Icon className="size-5" /></span>
                  <h2 className="mt-5 flex items-center gap-2 font-semibold">{p.title}{"soon" in p && p.soon && <span className="soon">{d.common.soon}</span>}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{p.body}</p>
                </SpotlightCard>
              </BlurFade>
            );
          })}
        </div>
        <BlurFade delay={0.1}>
          <ul className="mx-auto mt-10 flex max-w-3xl flex-wrap justify-center gap-2">
            {d.home.compare.afterItems.map((x) => <li key={x} className="chip px-3.5 py-1.5 text-sm"><Check className="size-3.5 text-emerald-600" />{x}</li>)}
          </ul>
        </BlurFade>
      </section>
      <Tour l={d.locale as Locale} />
      <Specialties d={d} />
      <CtaBand d={d} />
    </Shell>
  );
}
