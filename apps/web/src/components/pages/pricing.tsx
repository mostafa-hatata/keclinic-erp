import { Check, Minus } from "lucide-react";
import type { Dict } from "@/content/ar";
import { appLinks, PRICES, waLink } from "@/lib/site";
import { cn } from "@/lib/cn";
import { BlurFade } from "@/components/magic/blur-fade";
import { BorderBeam } from "@/components/magic/border-beam";
import { CtaBand } from "@/components/site/cta-band";
import { Faq } from "@/components/site/faq";
import { PageHero } from "@/components/site/page-hero";
import { SectionHeading } from "@/components/site/section";
import { Shell } from "@/components/site/shell";

export function PricingPage({ d }: { d: Dict }) {
  const p = d.pricing;
  const fmt = new Intl.NumberFormat(d.locale === "ar" ? "ar-EG" : "en-US");
  return (
    <Shell d={d} path="/pricing">
      <PageHero eyebrow={p.hero.eyebrow} title={p.hero.title} sub={p.hero.sub} />
      <section className="container-x -mt-10 pb-20">
        <div className="grid gap-4 lg:grid-cols-3">
          {p.plans.map((plan, i) => {
            const featured = plan.key === "pro";
            const price = PRICES[plan.key as keyof typeof PRICES];
            const cta = plan.key === "chain" ? waLink(d.common.waHello) : appLinks.signUp;
            return (
              <BlurFade key={plan.key} delay={i * 0.06}>
                <div className={cn("relative flex h-full flex-col rounded-3xl p-7", featured ? "bg-ink text-white shadow-2xl shadow-brand-900/20" : "card")}>
                  {featured && <BorderBeam size={240} duration={9} />}
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold" dir="auto">{plan.name}</h2>
                    {featured && <span className="rounded-full bg-brand-400 px-2.5 py-0.5 text-[11px] font-semibold text-ink">{p.popular}</span>}
                  </div>
                  <p className={cn("mt-1 text-sm", featured ? "text-white/60" : "text-muted")}>{plan.tagline}</p>
                  <div className="mt-6 min-h-16">
                    {price.eg !== null && price.sa !== null ? (
                      <div className="space-y-1">
                        <p className="text-3xl font-semibold tabular-nums">{fmt.format(price.eg)} <span className="text-base">{d.common.currencyEg}</span> <span className={cn("text-sm font-normal", featured ? "text-white/50" : "text-muted")}>{p.perMonth}</span></p>
                        <p className={cn("text-sm", featured ? "text-white/60" : "text-muted")}>{fmt.format(price.sa)} {d.common.currencySa} {p.perMonth}</p>
                      </div>
                    ) : (
                      <>
                        <p className={cn("text-3xl font-semibold", featured ? "light-gradient-text" : "brand-gradient-text")}>{p.priceOnRequest}</p>
                        <a href={waLink(`${d.common.waHello} (${plan.name})`)} target="_blank" rel="noopener" className={cn("mt-1 inline-block text-sm underline-offset-4 hover:underline", featured ? "text-white/60" : "text-muted")}>{p.priceOnRequestNote}</a>
                      </>
                    )}
                  </div>
                  <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5">
                        <Check className={cn("mt-0.5 size-4 shrink-0", featured ? "text-brand-300" : "text-emerald-600")} />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <a href={cta} target={plan.key === "chain" ? "_blank" : undefined} rel="noopener" className={cn("mt-8 w-full", featured ? "btn-brand" : "btn-dark")}>{plan.cta}</a>
                </div>
              </BlurFade>
            );
          })}
        </div>
        <p className="mt-6 text-center text-sm text-muted">{d.common.trialNote}</p>
      </section>

      <section className="container-x pb-12">
        <SectionHeading title={p.matrixTitle} center />
        <BlurFade delay={0.05}>
          <div className="card mt-10 overflow-x-auto">
            <table className="w-full min-w-[34rem] text-sm">
              <thead>
                <tr className="border-b border-line text-start">
                  <th className="p-4 text-start font-medium text-muted" />
                  {p.plans.map((x) => <th key={x.key} className="p-4 text-center font-semibold">{x.name}</th>)}
                </tr>
              </thead>
              <tbody>
                {p.matrix.map((row) => (
                  <tr key={row.f} className="border-b border-line last:border-0">
                    <td className="p-4">{row.f}</td>
                    {row.v.map((v, i) => (
                      <td key={i} className="p-4 text-center">
                        {v === true ? <Check className="mx-auto size-4 text-emerald-600" /> : v === "soon" ? <span className="soon">{d.common.soon}</span> : <Minus className="mx-auto size-4 text-stone-300" />}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </BlurFade>
      </section>

      <section className="container-x grid gap-10 py-20 lg:grid-cols-[1fr_1.4fr]">
        <SectionHeading title={d.home.faq.title} />
        <Faq items={p.faq} />
      </section>
      <CtaBand d={d} />
    </Shell>
  );
}
