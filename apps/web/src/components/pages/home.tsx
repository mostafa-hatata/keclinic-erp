import type { Dict } from "@/content/ar";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { href, type Locale } from "@/lib/site";
import { PricingTeaser } from "@/components/sections/home-teasers";
import { Hero } from "@/components/sections/hero";
import { Calculator } from "@/components/sections/calculator";
import { Compare, ProofBar, Specialties, Steps, Tech } from "@/components/sections/home-sections";
import { Tour } from "@/components/sections/tour";
import { Team } from "@/components/sections/team";
import { Dashboards } from "@/components/sections/dashboards";
import { StickyCta } from "@/components/site/sticky-cta";
import { CtaBand } from "@/components/site/cta-band";
import { Faq } from "@/components/site/faq";
import { SectionHeading } from "@/components/site/section";
import { Shell } from "@/components/site/shell";
import { Everything } from "@/components/sections/everything";
import { faqPage, organization, softwareApp, website } from "@/lib/schema";

export function HomePage({ d }: { d: Dict }) {
  const l = d.locale as Locale;
  return (
    <Shell d={d} path="/" ld={[organization(), website(l), softwareApp(l, d.meta.description), faqPage(d.home.faq.items)]}>
      {/* Funnel: promise → proof → pain → your screen every morning (animated dashboards) → who it helps (real people) → product tour → cost of doing nothing → fits my specialty → easy start → technical trust → breadth → price → objections → ask. */}
      <Hero l={l} />
      <ProofBar d={d} />
      <Compare d={d} />
      <Dashboards d={d} />
      <Team d={d} />
      <Tour l={l} />
      <Calculator l={l} />
      <Specialties d={d} />
      <Steps d={d} />
      <Tech d={d} />
      <Everything d={d} />
      <PricingTeaser d={d} />
      <section className="container-x grid gap-10 py-24 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <SectionHeading title={d.home.faq.title} />
          <Link href={href(l, "/faq")} className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800">
            {d.faqPage.eyebrow}
            <ArrowUpRight className="size-4 rtl:-scale-x-100" />
          </Link>
        </div>
        <Faq items={d.home.faq.items} />
      </section>
      <CtaBand d={d} photo />
      <StickyCta label={d.home.hero.cta} note={d.common.trialNote} rtl={d.dir === "rtl"} />
    </Shell>
  );
}
