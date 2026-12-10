import Link from "next/link";
import { ArrowLeft, ArrowRight, Database, FileClock, KeyRound, LockKeyhole } from "lucide-react";
import type { Dict } from "@/content/ar";
import { featureGroups, featurePages } from "@/content/feature-pages";
import { featureCopy } from "@/content/features";
import { href, type Locale } from "@/lib/site";
import { BlurFade } from "@/components/magic/blur-fade";
import { SpotlightCard } from "@/components/magic/spotlight-card";
import { CtaBand } from "@/components/site/cta-band";
import { featureIcons } from "@/components/site/feature-icons";
import { PageHero } from "@/components/site/page-hero";
import { SectionHeading } from "@/components/site/section";
import { Shell } from "@/components/site/shell";

const secIcons = [LockKeyhole, Database, KeyRound, FileClock];

/** /features: every module grouped like the menu, each card opening its own page. */
export function FeaturesPage({ d }: { d: Dict }) {
  const l = d.locale as Locale;
  const f = d.features;
  const list = featureCopy(l);
  const Arrow = d.dir === "rtl" ? ArrowLeft : ArrowRight;
  return (
    <Shell d={d} path="/features" crumbs={[{ name: f.hero.eyebrow, path: "/features" }]}>
      <PageHero eyebrow={f.hero.eyebrow} title={f.hero.title} sub={f.hero.sub}>
        <nav aria-label={f.toc} className="mx-auto mt-10 flex max-w-3xl flex-wrap justify-center gap-2">
          {featureGroups.map((g) => (
            <a key={g.key} href={`#${g.key}`} className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/75 transition hover:bg-white/10 hover:text-white">
              {g[l].name}
            </a>
          ))}
        </nav>
      </PageHero>
      <div className="container-x space-y-20 py-20 sm:space-y-24">
        {featureGroups.map((g) => (
          <section key={g.key} id={g.key} className="scroll-mt-28">
            <SectionHeading eyebrow={g[l].body} title={g[l].name} />
            <div className="mt-10 grid gap-4 md:grid-cols-2">
              {list.filter((x) => featurePages[x.id].group === g.key).map((m, i) => {
                const Icon = featureIcons[m.id];
                return (
                  <BlurFade key={m.id} delay={(i % 2) * 0.05}>
                    {/* id keeps old /features#<id> links working */}
                    <SpotlightCard className="h-full">
                      <Link id={m.id} href={href(l, `/features/${m.id}`)} className="group flex h-full scroll-mt-28 flex-col p-7">
                        <span className="flex items-center gap-3">
                          <span className={m.status === "soon" ? "grid size-11 place-items-center rounded-xl bg-violet-50 text-violet-700" : "grid size-11 place-items-center rounded-xl bg-brand-100 text-brand-800"}><Icon className="size-5" /></span>
                          <span className="font-semibold">{m.eyebrow}</span>
                          {m.status === "soon" ? <span className="soon">{d.common.soon}</span> : m.isNew ? <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">{d.common.new}</span> : null}
                        </span>
                        <h3 className="mt-5 text-xl font-semibold leading-snug tracking-tight">{m.title}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-muted">{m.body}</p>
                        <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold text-brand-700 group-hover:text-brand-800">
                          {d.common.learnMore}
                          <Arrow className="size-4 transition group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
                        </span>
                      </Link>
                    </SpotlightCard>
                  </BlurFade>
                );
              })}
            </div>
          </section>
        ))}
      </div>
      <section className="relative overflow-hidden bg-ink py-24 text-white">
        <div aria-hidden className="grid-bg mask-radial absolute inset-0" />
        <div className="container-x relative">
          <SectionHeading eyebrow={f.security.eyebrow} title={f.security.title} dark center />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {f.security.items.map((s, i) => {
              const Icon = secIcons[i]!;
              return (
                <BlurFade key={s.title} delay={i * 0.05}>
                  <div className="card-dark h-full p-6">
                    <Icon className="size-6 text-brand-300" />
                    <h3 className="mt-4 font-semibold">{s.title}</h3>
                    <p className="mt-1.5 text-sm text-white/55">{s.body}</p>
                  </div>
                </BlurFade>
              );
            })}
          </div>
        </div>
      </section>
      <CtaBand d={d} />
    </Shell>
  );
}
