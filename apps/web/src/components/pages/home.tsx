import type { Dict } from "@/content/ar";
import type { Locale } from "@/lib/site";
import { Hero } from "@/components/sections/hero";
import { Journey } from "@/components/sections/journey";
import { Calculator } from "@/components/sections/calculator";
import { Bento, Compare, Family, Markets, SpecialtyStrip, Specialties, Stats, Steps } from "@/components/sections/home-sections";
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
      <Hero l={l} />
      <SpecialtyStrip d={d} />
      <Journey l={l} />
      <Bento d={d} />
      <Everything d={d} />
      <Stats d={d} />
      <Calculator l={l} />
      <Markets d={d} />
      <Specialties d={d} />
      <Compare d={d} />
      <Steps d={d} />
      <Family d={d} />
      <section className="container-x grid gap-10 py-24 lg:grid-cols-[1fr_1.4fr]">
        <SectionHeading title={d.home.faq.title} />
        <Faq items={d.home.faq.items} />
      </section>
      <CtaBand d={d} />
    </Shell>
  );
}
