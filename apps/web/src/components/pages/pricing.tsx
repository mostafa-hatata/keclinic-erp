import { Check, ShieldCheck } from "lucide-react";
import type { Dict } from "@/content/ar";
import { appLinks, waLink } from "@/lib/site";
import { BlurFade } from "@/components/magic/blur-fade";
import { CtaBand } from "@/components/site/cta-band";
import { Faq } from "@/components/site/faq";
import { PageHero } from "@/components/site/page-hero";
import { SectionHeading } from "@/components/site/section";
import { Shell } from "@/components/site/shell";
import { faqPage, softwareApp } from "@/lib/schema";
import type { Locale } from "@/lib/site";
import { FreelancePlan } from "./freelance-plan";
import { PricedPlans } from "./priced-plans";

export function PricingPage({ d }: { d: Dict }) {
  const p = d.pricing;
  return (
    <Shell d={d} path="/pricing" crumbs={[{ name: p.hero.eyebrow, path: "/pricing" }]} ld={[softwareApp(d.locale as Locale, p.meta.description), faqPage(p.faq)]}>
      <PageHero eyebrow={p.hero.eyebrow} title={p.hero.title} sub={p.hero.sub} />
      <section className="container-x -mt-10 pb-20">
        <PricedPlans p={p} locale={d.locale} signUp={appLinks.signUp} chainHref={waLink(d.common.waHello)} />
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
