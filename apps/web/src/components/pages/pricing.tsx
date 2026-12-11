import { Check, ShieldCheck } from "lucide-react";
import type { Dict } from "@/content/ar";
import { appLinks, waLink } from "@/lib/site";
import { BlurFade } from "@/components/magic/blur-fade";
import { DrawLine } from "@/components/magic/draw-line";
import { CtaBand } from "@/components/site/cta-band";
import { Faq } from "@/components/site/faq";
import { PageHero } from "@/components/site/page-hero";
import { SectionHeading } from "@/components/site/section";
import { Shell } from "@/components/site/shell";
import { faqPage, softwareApp } from "@/lib/schema";
import type { Locale } from "@/lib/site";
import { PricedPlans } from "./priced-plans";

export function PricingPage({ d }: { d: Dict }) {
  const p = d.pricing;
  const fmt = new Intl.NumberFormat(d.locale === "ar" ? "ar-EG" : "en");
  return (
    <Shell d={d} path="/pricing" crumbs={[{ name: p.hero.eyebrow, path: "/pricing" }]} ld={[softwareApp(d.locale as Locale, p.meta.description), faqPage(p.faq)]}>
      <PageHero eyebrow={p.hero.eyebrow} title={p.hero.title} sub={p.hero.sub} />
      <section className="container-x -mt-10 pb-16">
        <PricedPlans p={p} locale={d.locale} signUp={appLinks.signUp} chainHref={waLink(d.common.waHello)} />
        <p className="mt-6 text-center text-sm text-muted">{d.common.trialNote}</p>
      </section>

      <section className="bg-white py-20">
        <div className="container-x">
          <SectionHeading title={p.timeline.title} center />
          <ol className="relative mx-auto mt-12 grid max-w-5xl gap-6 md:grid-cols-3">
            <DrawLine className="absolute inset-x-[16%] top-6 hidden h-px bg-gradient-to-r from-brand-200 via-brand-400 to-brand-200 md:block" />
            {p.timeline.items.map((x, i) => (
              <BlurFade as="li" key={x.title} delay={0.15 + i * 0.12} className="relative text-center">
                <span className={`relative mx-auto grid size-12 place-items-center rounded-2xl text-base font-semibold shadow-lg ${i === 0 ? "bg-gradient-to-b from-brand-300 to-brand-500 text-ink shadow-brand-500/30" : "bg-ink text-brand-300 shadow-black/20"}`}>{fmt.format(i + 1)}</span>
                <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-brand-700">{x.when}</p>
                <h3 className="mt-1 text-lg font-semibold">{x.title}</h3>
                <p className="mx-auto mt-1.5 max-w-xs text-sm text-muted">{x.body}</p>
              </BlurFade>
            ))}
          </ol>
          <BlurFade delay={0.1}>
            <div className="card mx-auto mt-14 max-w-5xl p-7">
              <h2 className="flex items-center gap-2 text-lg font-semibold"><ShieldCheck className="size-5 text-emerald-600" />{p.promise.title}</h2>
              <ul className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
                {p.promise.items.map((f) => (
                  <li key={f} className="flex items-start gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />{f}</li>
                ))}
              </ul>
            </div>
          </BlurFade>
        </div>
      </section>

      <section className="container-x grid gap-10 py-20 lg:grid-cols-[1fr_1.4fr]">
        <SectionHeading title={d.home.faq.title} />
        <Faq items={p.faq} />
      </section>
      <CtaBand d={d} />
    </Shell>
  );
}
