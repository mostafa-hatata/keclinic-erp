import type { Dict } from "@/content/ar";
import { faqPage } from "@/lib/schema";
import { CtaBand } from "@/components/site/cta-band";
import { Faq } from "@/components/site/faq";
import { PageHero } from "@/components/site/page-hero";
import { Shell } from "@/components/site/shell";

/** /faq: the home and pricing questions plus data and growth ones, grouped, with FAQPage data. */
export function FaqPage({ d }: { d: Dict }) {
  const t = d.faqPage;
  const groups = [
    { key: "general", items: d.home.faq.items },
    { key: "pricing", items: d.pricing.faq },
    { key: "data", items: t.data },
    { key: "growth", items: t.growth },
  ] as const;
  // A question can sit in two source lists (e.g. "is it free?"); show and mark it up once.
  const seen = new Set<string>();
  const clean = groups.map((g) => ({ ...g, items: g.items.filter((i) => (seen.has(i.q) ? false : (seen.add(i.q), true))) }));
  return (
    <Shell d={d} path="/faq" crumbs={[{ name: t.eyebrow, path: "/faq" }]} ld={[faqPage(clean.flatMap((g) => g.items))]}>
      <PageHero eyebrow={t.eyebrow} title={t.title} sub={t.sub}>
        <nav className="mx-auto mt-10 flex max-w-3xl flex-wrap justify-center gap-2">
          {clean.map((g) => (
            <a key={g.key} href={`#${g.key}`} className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/75 transition hover:bg-white/10 hover:text-white">{t.groups[g.key]}</a>
          ))}
        </nav>
      </PageHero>
      <div className="container-x max-w-3xl space-y-14 py-20">
        {clean.map((g) => (
          <section key={g.key} id={g.key} className="scroll-mt-28">
            <h2 className="mb-5 text-2xl font-semibold tracking-tight">{t.groups[g.key]}</h2>
            <Faq items={g.items} />
          </section>
        ))}
      </div>
      <CtaBand d={d} />
    </Shell>
  );
}
