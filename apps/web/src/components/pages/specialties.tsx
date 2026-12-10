import Link from "next/link";
import { MessageCircle } from "lucide-react";
import type { Dict } from "@/content/ar";
import { otherClinics, specialtyList } from "@/content/specialties";
import { href, waLink, type Locale } from "@/lib/site";
import { BlurFade } from "@/components/magic/blur-fade";
import { SpotlightCard } from "@/components/magic/spotlight-card";
import { CtaBand } from "@/components/site/cta-band";
import { PageHero } from "@/components/site/page-hero";
import { Shell } from "@/components/site/shell";
import { specialtyIcons } from "@/components/site/specialty-icons";

export function SpecialtiesPage({ d }: { d: Dict }) {
  const s = d.specialtiesPage;
  const l = d.locale as Locale;
  return (
    <Shell d={d} path="/specialties" crumbs={[{ name: d.nav.specialties, path: "/specialties" }]}>
      <PageHero eyebrow={s.hero.eyebrow} title={s.hero.title} sub={s.hero.sub} />
      <section className="container-x py-24">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {specialtyList.map((x, i) => {
            const Icon = specialtyIcons[x.slug];
            const c = x[l];
            return (
              <BlurFade key={x.slug} delay={(i % 3) * 0.05}>
                <Link href={href(l, `/specialties/${x.slug}`)} className="group block h-full">
                  <SpotlightCard className="flex h-full flex-col p-6">
                    <div className="flex items-start justify-between">
                      <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100"><Icon className="size-6" /></span>
                      {x.slug !== "polyclinic" && <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200">{s.ready}</span>}
                    </div>
                    <h2 className="mt-5 text-xl font-semibold">{c.name}</h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">{c.short}</p>
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {c.tags.slice(0, 3).map((t) => <span key={t} className="chip text-xs">{t}</span>)}
                    </div>
                    <p className="mt-auto pt-5 text-sm font-semibold text-brand-800">{d.common.learnMore} {d.dir === "rtl" ? "←" : "→"}</p>
                  </SpotlightCard>
                </Link>
              </BlurFade>
            );
          })}
        </div>
        <BlurFade delay={0.1}>
          <div className="card mt-8 grid gap-6 p-8 lg:grid-cols-[1.2fr_1fr] lg:items-center">
            <div>
              <h2 className="text-xl font-semibold">{s.otherTitle}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{s.otherBody}</p>
              <a href={waLink(d.common.waHello)} target="_blank" rel="noopener" className="btn-outline mt-5"><MessageCircle className="size-4" />{s.otherCta}</a>
            </div>
            <div className="flex flex-wrap gap-2">
              {otherClinics[l].map((o) => <span key={o} className="chip px-3.5 py-2 text-sm">{o}</span>)}
            </div>
          </div>
        </BlurFade>
      </section>
      <CtaBand d={d} />
    </Shell>
  );
}
