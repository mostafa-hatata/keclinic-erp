"use client";
/**
 * Pricing: three plans side by side (freelance doctor, all-in clinic in the middle, flexible), the monthly
 * prices for Egypt and Saudi Arabia (both rendered; the switch shows one via `hidden`, hooks: data-country-switch,
 * data-country), the AI add-on and the marketing add-ons with their package discount.
 */
import { useState } from "react";
import { Check, MessageCircle, Rocket, Sparkles, Stethoscope } from "lucide-react";
import type { Dict } from "@/content/ar";
import { MARKETING_DISCOUNTS, MARKETING_TOOLS, PRICES, SECRETARY, SECRETARY_ON_SITE, money, moneyExact, type Country } from "@/content/pricing";
import { intlTag } from "@/lib/site";
import { FREELANCE, freelanceCopy } from "@/content/pricing-freelance";
import { BlurFade } from "@/components/magic/blur-fade";
import { BorderBeam } from "@/components/magic/border-beam";
import { cn } from "@/lib/cn";
import { FlexPlan } from "./flex-plan";

const COUNTRIES = ["EG", "SA"] as const;

export function PricedPlans({ p, locale, signUp, chainHref }: { p: Dict["pricing"]; locale: string; signUp: string; chainHref: string }) {
  const [country, setCountry] = useState<Country>("EG");
  const t = p.prices;
  const fr = freelanceCopy(locale);
  /** Renders a value for both countries; only the selected one is visible. */
  const By = ({ v, className }: { v: (c: Country) => React.ReactNode; className?: string }) => (
    <>
      {COUNTRIES.map((c) => (
        <span key={c} data-country={c} hidden={c !== country} className={className}>{v(c)}</span>
      ))}
    </>
  );
  const m = (n: number, c: Country) => money(n, c, locale);
  const mk = t.marketing;
  const num = (n: number) => n.toLocaleString(intlTag(locale));
  const pct = (n: number) => (locale === "ar" ? `${num(n)}٪` : `${n}%`);
  return (
    <>
      <div data-country-switch className="relative z-10 mx-auto mb-12 flex w-fit flex-wrap items-center justify-center gap-2 rounded-full border border-line bg-white py-1 ps-4 pe-1 text-sm shadow-lg shadow-black/5">
        <span className="text-muted">{t.country}</span>
        <div className="inline-flex rounded-full bg-black/[0.04] p-1">
          {COUNTRIES.map((c) => (
            <button key={c} type="button" data-country-option={c} aria-pressed={country === c} onClick={() => setCountry(c)} className={cn("rounded-full px-4 py-1.5 font-medium transition", country === c ? "bg-ink text-white" : "text-muted hover:text-ink")}>
              {c === "EG" ? `🇪🇬 ${t.eg}` : `🇸🇦 ${t.sa}`}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl items-stretch gap-4 lg:grid-cols-3">
        {/* Freelance doctor */}
        <BlurFade delay={0.04} className="lg:order-1">
          <div className="card flex h-full flex-col p-7">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700"><Stethoscope className="size-3.5" />{p.pick.freelance}</p>
            <h2 className="mt-1 text-lg font-semibold">{fr.name}</h2>
            <p className="mt-1 text-sm text-muted">{fr.tagline}</p>
            <p className="mt-6 flex items-baseline gap-1.5">
              <By className="brand-gradient-text text-5xl font-semibold leading-[1.2] tracking-tight" v={(c) => money(FREELANCE[c].monthly, c, locale)} />
              <span className="text-sm text-muted">{t.perMonth}</span>
            </p>
            <ul className="mt-8 grid flex-1 content-start gap-2.5 text-sm">
              {fr.features.map((x) => (
                <li key={x} className="flex items-start gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />{x}</li>
              ))}
            </ul>
            <p className="mt-5 text-xs text-muted">{fr.note}</p>
            <a href={`${signUp}?as=doctor`} className="btn-outline mt-6 w-full justify-center">{fr.cta}</a>
          </div>
        </BlurFade>

        {/* All-in clinic: recommended, in the middle on desktop and first on phones */}
        <BlurFade className="order-first lg:order-2">
          <div className="relative flex h-full flex-col rounded-3xl bg-ink p-7 text-white shadow-2xl shadow-brand-900/25 lg:-my-4 lg:py-11">
            <BorderBeam size={260} duration={9} />
            <span className="absolute -top-3 start-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-gradient-to-b from-brand-300 to-brand-500 px-3 py-1 text-xs font-semibold text-ink shadow-lg rtl:translate-x-1/2">{p.recommended}</span>
            <p className="text-xs font-semibold text-brand-300">{p.pick.fixed}</p>
            <h2 className="mt-1 text-lg font-semibold">{p.plan.name}</h2>
            <p className="mt-1 text-sm text-white/60">{p.plan.tagline}</p>
            <p className="mt-6 flex items-baseline gap-1.5">
              <By className="light-gradient-text text-5xl font-semibold leading-[1.2] tracking-tight" v={(c) => m(PRICES[c].fixed, c)} />
              <span className="text-sm text-white/50">{t.perMonth}</span>
            </p>
            <ul className="mt-8 grid flex-1 content-start gap-2.5 text-sm">
              {p.plan.features.map((f) => (
                <li key={f} className="flex items-start gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-brand-300" />{f}</li>
              ))}
            </ul>
            <a href={signUp} className="btn-brand mt-8 w-full justify-center">{p.plan.cta}</a>
            <a href={chainHref} target="_blank" rel="noopener" className="mt-3 text-center text-sm text-white/60 underline-offset-4 hover:underline">{p.plan.chain}</a>
          </div>
        </BlurFade>

        {/* Flexible */}
        <BlurFade delay={0.08} className="lg:order-3">
          <FlexPlan
            f={{ ...p.flex, price: <><span className="me-2 text-base font-medium text-muted">{t.from}</span><By v={(c) => m(PRICES[c].flexCore, c)} /><span className="ms-1.5 text-sm font-normal text-muted">{t.perMonth}</span></>, eyebrow: p.pick.flex }}
            href={signUp}
            locale={locale}
            pricing={{
              core: null,
              module: (k) => <By v={(c) => (PRICES[c].modules[k] !== undefined ? `+${m(PRICES[c].modules[k]!, c)}` : "")} />,
              total: (keys) => <>{t.flexTotal}: <By v={(c) => `${m(PRICES[c].flexCore + keys.reduce((a, k) => a + (PRICES[c].modules[k] ?? 0), 0), c)}${t.perMonth}`} /></>,
            }}
          />
        </BlurFade>
      </div>

      <BlurFade delay={0.08}>
        <div className="card mx-auto mt-10 flex max-w-6xl flex-wrap items-center justify-between gap-6 p-7">
          <div className="max-w-2xl">
            <h2 className="flex items-center gap-2 text-lg font-semibold"><Sparkles className="size-5 text-violet-600" />{t.ai.title}</h2>
            <p className="mt-2 text-sm text-muted">{t.ai.body}</p>
            <p className="mt-2 text-xs text-muted">{t.ai.privacy}</p>
          </div>
          <div className="text-end">
            <p className="text-2xl font-semibold text-violet-700"><By v={(c) => m(PRICES[c].aiPerDoctor, c)} /></p>
            <p className="text-sm text-muted">{t.ai.perDoctor}</p>
          </div>
        </div>
      </BlurFade>
      {SECRETARY_ON_SITE && (
        <BlurFade delay={0.09}>
          <div id="secretary" className="card mx-auto mt-6 flex max-w-6xl scroll-mt-24 flex-wrap items-center justify-between gap-6 p-7">
            <div className="max-w-2xl">
              <h2 className="flex items-center gap-2 text-lg font-semibold"><MessageCircle className="size-5 text-emerald-600" />{t.secretary.title}</h2>
              <p className="mt-2 text-sm text-muted">{t.secretary.body}</p>
              <p className="mt-2 text-xs text-muted">{t.secretary.note}</p>
            </div>
            <div className="text-end">
              <p className="text-2xl font-semibold text-emerald-700"><By v={(c) => m(SECRETARY[c].monthly, c)} /></p>
              <p className="text-sm text-muted">{t.secretary.perMonth}</p>
              <p className="mt-1 text-xs text-muted"><By v={(c) => t.secretary.included.replace("{n}", SECRETARY[c].included.toLocaleString(intlTag(locale))).replace("{extra}", moneyExact(SECRETARY[c].extra, c, locale))} /></p>
            </div>
          </div>
        </BlurFade>
      )}
      <BlurFade delay={0.1}>
        <div id="marketing" className="card mx-auto mt-6 max-w-6xl scroll-mt-24 p-7">
          <div className="max-w-2xl">
            <h2 className="flex items-center gap-2 text-lg font-semibold"><Rocket className="size-5 text-brand-600" />{mk.title}</h2>
            <p className="mt-2 text-sm text-muted">{mk.body}</p>
          </div>
          <ul className="mt-6 grid gap-x-8 gap-y-2.5 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {MARKETING_TOOLS.map((k) => (
              <li key={k} className="flex items-baseline justify-between gap-3 border-b border-dashed border-line pb-2">
                <span className="flex items-center gap-2"><Check className="size-4 shrink-0 self-center text-emerald-600" />{mk.tools[k]}</span>
                <span className="whitespace-nowrap font-semibold tabular-nums"><By v={(c) => m(PRICES[c].marketing[k], c)} /><span className="text-xs font-normal text-muted">{mk.perMonth}</span></span>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl bg-brand-50/70 p-4">
            <p className="text-sm font-semibold">{mk.discountTitle}</p>
            {MARKETING_DISCOUNTS.map((d) => (
              <span key={d.min} className="rounded-full bg-white px-3 py-1 text-sm font-medium text-emerald-700 shadow-sm">{mk.tier.replace("{n}", num(d.min)).replace("{pct}", pct(d.pct))}</span>
            ))}
            <span className="rounded-full bg-ink px-3 py-1 text-sm font-medium text-white shadow-sm">
              {mk.all}: <By v={(c) => m(PRICES[c].marketingBundle, c)} />{mk.perMonth}{" "}
              <span className="text-white/60 line-through decoration-white/40"><By v={(c) => m(Object.values(PRICES[c].marketing).reduce((a, b) => a + b, 0), c)} /></span>
            </span>
          </div>
        </div>
      </BlurFade>
      <p className="mx-auto mt-4 max-w-6xl text-center text-xs text-muted">{t.annual}</p>
    </>
  );
}
