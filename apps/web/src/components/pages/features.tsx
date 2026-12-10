import { Check, Database, FileClock, KeyRound, LockKeyhole } from "lucide-react";
import type { Dict } from "@/content/ar";
import { featureCopy } from "@/content/features";
import type { Locale } from "@/lib/site";
import { cn } from "@/lib/cn";
import { BlurFade } from "@/components/magic/blur-fade";
import { BrowserFrame } from "@/components/magic/browser-frame";
import { ModuleMock } from "@/components/mock/mocks";
import { CtaBand } from "@/components/site/cta-band";
import { PageHero } from "@/components/site/page-hero";
import { SectionHeading } from "@/components/site/section";
import { Shell } from "@/components/site/shell";

const secIcons = [LockKeyhole, Database, KeyRound, FileClock];

export function FeaturesPage({ d }: { d: Dict }) {
  const f = d.features;
  const modules = featureCopy(d.locale as Locale);
  return (
    <Shell d={d} path="/features" crumbs={[{ name: f.hero.eyebrow, path: "/features" }]}>
      <PageHero eyebrow={f.hero.eyebrow} title={f.hero.title} sub={f.hero.sub}>
        <nav aria-label={f.toc} className="mx-auto mt-10 flex max-w-3xl flex-wrap justify-center gap-2">
          {modules.map((m) => (
            <a key={m.id} href={`#${m.id}`} className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/75 transition hover:bg-white/10 hover:text-white">
              {m.eyebrow}
            </a>
          ))}
        </nav>
      </PageHero>
      <div className="container-x space-y-24 py-24 sm:space-y-32">
        {modules.map((m, i) => {
          return (
            <section key={m.id} id={m.id} className="grid scroll-mt-28 items-center gap-10 lg:grid-cols-2 lg:gap-16">
              <div className={cn(i % 2 === 1 && "lg:order-2")}>
                <BlurFade>
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="eyebrow">{m.eyebrow}</span>
                    {m.status === "soon" ? <span className="soon">{d.common.soon}</span> : m.isNew ? <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">{d.common.new}</span> : null}
                  </span>
                </BlurFade>
                <BlurFade delay={0.05}>
                  <h2 className="h-section mt-4 text-3xl sm:text-4xl lg:text-4xl">{m.title}</h2>
                </BlurFade>
                <BlurFade delay={0.1}>
                  <p className="mt-4 leading-relaxed text-muted sm:text-lg">{m.body}</p>
                  <ul className="mt-6 space-y-2.5">
                    {m.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2.5 text-sm">
                        <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700"><Check className="size-3" /></span>
                        {b}
                      </li>
                    ))}
                    {m.soon.map((b) => (
                      <li key={b} className="flex items-start gap-2.5 text-sm text-muted">
                        <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-violet-100 text-violet-600"><Check className="size-3" /></span>
                        {b} <span className="soon">{d.common.soon}</span>
                      </li>
                    ))}
                  </ul>
                </BlurFade>
              </div>
              <BlurFade delay={0.1} y={30}>
                <div className="relative">
                  <div aria-hidden className="absolute -inset-6 rounded-[2.5rem] bg-gradient-to-br from-brand-100 via-white to-violet-50 blur-xl" />
                  <BrowserFrame className="relative mx-auto max-w-lg">
                    <ModuleMock id={m.id} m={d.mock} l={d.locale as Locale} />
                  </BrowserFrame>
                </div>
              </BlurFade>
            </section>
          );
        })}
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
