import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Sparkles } from "lucide-react";
import type { Dict } from "@/content/ar";
import { PRICES, money } from "@/content/pricing";
import { BlurFade } from "@/components/magic/blur-fade";
import { appLinks, href, type Locale } from "@/lib/site";

/** Home: pricing teaser (the Fixed plan price), linking to /pricing. */
export function PricingTeaser({ d }: { d: Dict }) {
  const l = d.locale as Locale;
  const x = d.homeExtra;
  const Arrow = l === "ar" ? ArrowLeft : ArrowRight;
  return (
    <section className="container-x py-20">
      <BlurFade>
        <div className="relative overflow-hidden rounded-3xl border border-brand-200 bg-gradient-to-br from-brand-50 via-white to-amber-50 p-8 sm:p-12">
          <div aria-hidden className="pointer-events-none absolute -end-24 -top-24 size-72 rounded-full bg-brand-300/30 blur-3xl" />
          <div className="relative grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <span className="eyebrow">{x.pricingEyebrow}</span>
              <h2 className="h-section mt-4">{x.pricingTitle}</h2>
              <p className="mt-4 max-w-xl text-muted">{x.pricingSub}</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a href={appLinks.signUp} className="btn-brand">
                  <Sparkles className="size-4" />
                  {d.common.startFree}
                </a>
                <Link href={href(l, "/pricing")} className="btn-outline">
                  {x.pricingCta}
                  <Arrow className="size-4" />
                </Link>
              </div>
            </div>
            <div className="card p-6">
              <div className="flex items-baseline justify-between gap-3 border-b border-line pb-4">
                <p className="font-semibold">{d.pricing.plan.name}</p>
                <p className="text-2xl font-bold text-brand-700">{money(PRICES.EG.fixed, "EG", l)}<span className="text-sm font-medium text-muted">{d.pricing.prices.perMonth}</span></p>
              </div>
              <ul className="mt-4 grid gap-2.5 text-sm sm:grid-cols-2">
                {d.pricing.plan.features.slice(0, 8).map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </BlurFade>
    </section>
  );
}
