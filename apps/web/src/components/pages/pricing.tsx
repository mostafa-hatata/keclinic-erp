import { Check, ShieldCheck } from "lucide-react";
import type { Dict } from "@/content/ar";
import { appLinks, waLink } from "@/lib/site";
import { BlurFade } from "@/components/magic/blur-fade";
import { BorderBeam } from "@/components/magic/border-beam";
import { CtaBand } from "@/components/site/cta-band";
import { Faq } from "@/components/site/faq";
import { PageHero } from "@/components/site/page-hero";
import { SectionHeading } from "@/components/site/section";
import { Shell } from "@/components/site/shell";
import { FlexPlan } from "./flex-plan";
import { FreelancePlan } from "./freelance-plan";

export function PricingPage({ d }: { d: Dict }) {
  const p = d.pricing;
  return (
    <Shell d={d} path="/pricing">
      <PageHero eyebrow={p.hero.eyebrow} title={p.hero.title} sub={p.hero.sub} />
      <section className="container-x -mt-10 pb-20">
        <div className="mx-auto grid max-w-5xl gap-4 lg:grid-cols-2">
          <BlurFade>
            <div className="relative flex h-full flex-col rounded-3xl bg-ink p-8 text-white shadow-2xl shadow-brand-900/20">
              <BorderBeam size={260} duration={9} />
              <h2 className="text-lg font-semibold">{p.plan.name}</h2>
              <p className="mt-1 text-sm text-white/60">{p.plan.tagline}</p>
              <p className="light-gradient-text mt-6 text-5xl font-semibold tracking-tight">{p.plan.price}</p>
              <ul className="mt-8 grid flex-1 content-start gap-2.5 text-sm">
                {p.plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 size-4 shrink-0 text-brand-300" />
                    {f}
                  </li>
                ))}
              </ul>
              <a href={appLinks.signUp} className="btn-brand mt-8 w-full">{p.plan.cta}</a>
              <a href={waLink(d.common.waHello)} target="_blank" rel="noopener" className="mt-3 text-center text-sm text-white/60 underline-offset-4 hover:underline">{p.plan.chain}</a>
            </div>
          </BlurFade>
          <BlurFade delay={0.06}>
            <FlexPlan f={p.flex} href={appLinks.signUp} locale={d.locale} />
          </BlurFade>
        </div>
        <BlurFade delay={0.1}>
          <div className="card mx-auto mt-4 max-w-5xl p-8">
            <h2 className="flex items-center gap-2 text-lg font-semibold"><ShieldCheck className="size-5 text-emerald-600" />{p.promise.title}</h2>
            <ul className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
              {p.promise.items.map((f) => (
                <li key={f} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </BlurFade>
        <BlurFade delay={0.12}>
          <FreelancePlan locale={d.locale} href={`${appLinks.signUp}?as=doctor`} />
        </BlurFade>
        <p className="mt-6 text-center text-sm text-muted">{d.common.trialNote}</p>
      </section>

      <section className="container-x grid gap-10 py-20 lg:grid-cols-[1fr_1.4fr]">
        <SectionHeading title={d.home.faq.title} />
        <Faq items={p.faq} />
      </section>
      <CtaBand d={d} />
    </Shell>
  );
}
