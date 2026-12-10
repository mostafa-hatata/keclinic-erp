import Link from "next/link";
import { Activity, Apple, Baby, Brain, Eye, HeartPulse, Smile, Sparkles, Stethoscope, Syringe } from "lucide-react";
import type { Dict } from "@/content/ar";
import { href, type Locale } from "@/lib/site";
import { BlurFade } from "@/components/magic/blur-fade";
import { SpotlightCard } from "@/components/magic/spotlight-card";
import { CtaBand } from "@/components/site/cta-band";
import { PageHero } from "@/components/site/page-hero";
import { Shell } from "@/components/site/shell";

export const specialtyIcons: Record<string, typeof Sparkles> = {
  aesthetics: Sparkles,
  dental: Smile,
  dermatology: Syringe,
  physiotherapy: Activity,
  pediatrics: Baby,
  obgyn: HeartPulse,
  ophthalmology: Eye,
  nutrition: Apple,
  general: Stethoscope,
  psychology: Brain,
};

export function SpecialtiesPage({ d }: { d: Dict }) {
  const s = d.specialtiesPage;
  const l = d.locale as Locale;
  return (
    <Shell d={d} path="/specialties" crumbs={[{ name: d.nav.specialties, path: "/specialties" }]}>
      <PageHero eyebrow={s.hero.eyebrow} title={s.hero.title} sub={s.hero.sub} />
      <section className="container-x py-24">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {s.list.map((x, i) => {
            const Icon = specialtyIcons[x.slug] ?? Stethoscope;
            const body = (
              <SpotlightCard className="h-full p-6">
                <div className="flex items-start justify-between">
                  <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100"><Icon className="size-6" /></span>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200">{s.ready}</span>
                </div>
                <h2 className="mt-5 text-xl font-semibold">{x.name}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{x.body}</p>
                <p className="mt-4 text-xs font-medium text-brand-800">{s.servicesCount(x.services)}</p>
                {x.page && <p className="mt-4 text-sm font-semibold">{d.common.learnMore} {d.dir === "rtl" ? "←" : "→"}</p>}
              </SpotlightCard>
            );
            return (
              <BlurFade key={x.slug} delay={(i % 3) * 0.05}>
                {x.page ? <Link href={href(l, `/specialties/${x.slug}`)} className="block h-full">{body}</Link> : body}
              </BlurFade>
            );
          })}
        </div>
      </section>
      <CtaBand d={d} />
    </Shell>
  );
}
