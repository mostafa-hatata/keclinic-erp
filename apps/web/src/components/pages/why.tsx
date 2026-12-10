import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Hourglass, X } from "lucide-react";
import type { Dict } from "@/content/ar";
import { why, whyRows } from "@/content/why";
import { href, type Locale } from "@/lib/site";
import { BlurFade } from "@/components/magic/blur-fade";
import { CtaBand } from "@/components/site/cta-band";
import { PageHero } from "@/components/site/page-hero";
import { SectionHeading } from "@/components/site/section";
import { Shell } from "@/components/site/shell";
import { featureIcons } from "@/components/site/feature-icons";

export function WhyPage({ d }: { d: Dict }) {
  const l = d.locale as Locale;
  const w = why[l];
  const Arrow = l === "ar" ? ArrowLeft : ArrowRight;
  return (
    <Shell d={d} path="/why-keclinic" crumbs={[{ name: w.eyebrow, path: "/why-keclinic" }]}>
      <PageHero eyebrow={w.eyebrow} title={w.title} sub={w.sub} />
      <section className="container-x -mt-10 pb-20">
        <BlurFade>
          <div className="card overflow-hidden">
            <div className="hidden grid-cols-[1fr_1.3fr_1.5fr] gap-4 border-b border-line bg-stone-50 px-6 py-4 text-sm font-semibold md:grid">
              <span />
              <span className="text-muted">{w.colOld}</span>
              <span className="text-brand-800">{w.colKe}</span>
            </div>
            <ul>
              {whyRows.map((r) => {
                const c = r[l];
                const Icon = featureIcons[r.feature];
                return (
                  <li key={r.feature} className="grid gap-3 border-b border-line px-6 py-5 last:border-0 md:grid-cols-[1fr_1.3fr_1.5fr] md:gap-4">
                    <Link href={href(l, `/features/${r.feature}`)} className="flex items-center gap-2.5 font-semibold hover:text-brand-800">
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700"><Icon className="size-4" /></span>
                      {c.k}
                    </Link>
                    <p className="flex items-start gap-2 text-sm text-stone-500">
                      <X className="mt-0.5 size-4 shrink-0 text-red-400" />
                      <span><span className="font-medium md:hidden">{w.colOld}: </span>{c.old}</span>
                    </p>
                    <p className="flex items-start gap-2 text-sm font-medium">
                      {r.soon ? <Hourglass className="mt-0.5 size-4 shrink-0 text-violet-500" /> : <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />}
                      <span>
                        {c.ke}
                        {r.soon && <span className="ms-2 rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-semibold text-violet-800">{d.common.soon}</span>}
                      </span>
                    </p>
                  </li>
                );
              })}
            </ul>
          </div>
        </BlurFade>
      </section>

      <section className="bg-white py-24">
        <div className="container-x">
          <SectionHeading title={w.principlesTitle} />
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {w.principles.map((p, i) => (
              <BlurFade key={p.t} delay={i * 0.05}>
                <div className="card h-full p-6">
                  <h3 className="font-semibold">{p.t}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{p.b}</p>
                </div>
              </BlurFade>
            ))}
          </div>
        </div>
      </section>

      <section className="container-x grid gap-6 py-24 lg:grid-cols-2">
        <div className="card p-8">
          <h2 className="text-xl font-semibold">{w.switchTitle}</h2>
          <ol className="mt-5 space-y-3 text-sm">
            {w.switchItems.map((x, i) => (
              <li key={x} className="flex items-start gap-3">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-semibold text-brand-800">{(i + 1).toLocaleString(l === "ar" ? "ar-EG" : "en")}</span>
                {x}
              </li>
            ))}
          </ol>
        </div>
        <div className="card flex flex-col justify-between p-8">
          <div>
            <h2 className="text-xl font-semibold">{w.chooseTitle}</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">{w.chooseBody}</p>
          </div>
          <Link href={href(l, "/blog/choose-clinic-software")} className="btn-outline mt-6 self-start">{w.chooseCta}<Arrow className="size-4" /></Link>
        </div>
      </section>
      <CtaBand d={d} />
    </Shell>
  );
}
