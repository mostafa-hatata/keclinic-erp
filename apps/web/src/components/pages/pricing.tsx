import { DatabaseBackup, MessageCircle, Repeat, ShieldCheck, Upload } from "lucide-react";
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
import { PricedPlans } from "./priced-plans";

const promiseIcons = [MessageCircle, Upload, Repeat, DatabaseBackup];

export function PricingPage({ d }: { d: Dict }) {
  const p = d.pricing;
  return (
    <Shell d={d} path="/pricing" crumbs={[{ name: p.hero.eyebrow, path: "/pricing" }]} ld={[softwareApp(d.locale as Locale, p.meta.description), faqPage(p.faq)]}>
      <PageHero eyebrow={p.hero.eyebrow} title={p.hero.title} sub={p.hero.sub} />
      <section className="container-x pb-16 pt-10 sm:pt-12">
        <PricedPlans p={p} locale={d.locale} signUp={appLinks.signUp} chainHref={waLink(d.common.waHello)} />
        <p className="mt-6 text-center text-sm text-muted">{d.common.trialNote}</p>
      </section>

      <section className="bg-white py-20">
        <div className="container-x">
          <SectionHeading title={p.promise.title} center />
          <ul className="mx-auto mt-12 grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {p.promise.items.map((f, i) => {
              const Icon = promiseIcons[i] ?? ShieldCheck;
              return (
                <BlurFade as="li" key={f} delay={0.1 + i * 0.1} className="card flex flex-col items-start gap-4 p-6">
                  <span className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-100"><Icon className="size-5" /></span>
                  <p className="text-sm font-medium leading-relaxed">{f}</p>
                </BlurFade>
              );
            })}
          </ul>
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
