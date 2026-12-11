/** WordPress export build only: both countries' prices in the HTML, switched by the theme's kc.js. */
import { Check, Sparkles } from "lucide-react";
import type { Dict } from "@/content/ar";
import { PRICES, money, type Country } from "@/content/pricing";
import { BlurFade } from "@/components/magic/blur-fade";
import { BorderBeam } from "@/components/magic/border-beam";
import { cn } from "@/lib/cn";
import { FlexPlan } from "./flex-plan-static";

/** Both plans with the proposed after-launch prices (crossed out) for Egypt or Saudi Arabia, plus the AI add-on. */
export function PricedPlans(props: { p: Dict["pricing"]; locale: string; signUp: string; chainHref: string }) {
  return (
    <div data-kc-pricing>
      {(["EG", "SA"] as const).map((c) => (
        <div key={c} data-kc-country={c} hidden={c !== "EG"}>
          <Plans {...props} country={c} />
        </div>
      ))}
    </div>
  );
}

function Plans({ p, locale, signUp, chainHref, country }: { p: Dict["pricing"]; locale: string; signUp: string; chainHref: string; country: Country }) {
  const pr = PRICES[country];
  const t = p.prices;
  const m = (n: number) => money(n, country, locale);
  return (
    <>
      <div className="relative z-10 mx-auto mb-4 flex w-fit flex-wrap items-center justify-center gap-2 rounded-full border border-line bg-white py-1 ps-4 pe-1 text-sm shadow-lg shadow-black/5">
        <span className="text-muted">{t.country}</span>
        <div className="inline-flex rounded-full bg-black/[0.04] p-1">
          {(["EG", "SA"] as const).map((c) => (
            <button key={c} type="button" aria-pressed={country === c} data-kc-set-country={c} className={cn("rounded-full px-4 py-1.5 font-medium transition", country === c ? "bg-ink text-white" : "text-muted hover:text-ink")}>
              {c === "EG" ? `🇪🇬 ${t.eg}` : `🇸🇦 ${t.sa}`}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto grid max-w-5xl gap-4 lg:grid-cols-2">
        <BlurFade>
          <div className="relative flex h-full flex-col rounded-3xl bg-ink p-8 text-white shadow-2xl shadow-brand-900/20">
            <BorderBeam size={260} duration={9} />
            <h2 className="text-lg font-semibold">{p.plan.name}</h2>
            <p className="mt-1 text-sm text-white/60">{p.plan.tagline}</p>
            <p className="light-gradient-text mt-6 text-5xl font-semibold tracking-tight">{t.freeNow}</p>
            <p className="mt-2 text-sm text-white/50">
              {t.after}: <span className="line-through decoration-white/40">{m(pr.fixed)}{t.perMonth}</span>
            </p>
            <ul className="mt-8 grid flex-1 content-start gap-2.5 text-sm">
              {p.plan.features.map((f) => (
                <li key={f} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0 text-brand-300" />
                  {f}
                </li>
              ))}
            </ul>
            <a href={signUp} className="btn-brand mt-8 w-full">{p.plan.cta}</a>
            <a href={chainHref} target="_blank" rel="noopener" className="mt-3 text-center text-sm text-white/60 underline-offset-4 hover:underline">{p.plan.chain}</a>
          </div>
        </BlurFade>
        <BlurFade delay={0.06}>
          <FlexPlan
            f={{ ...p.flex, price: t.freeNow }}
            href={signUp}
            locale={locale}
            country={country}
            pricing={{
              core: `${t.after}: ${t.from} ${m(pr.flexCore)}${t.perMonth}`,
              module: (k) => (pr.modules[k] !== undefined ? `+${m(pr.modules[k])}` : ""),
              total: (keys) => `${t.flexTotal}: ${m(pr.flexCore + keys.reduce((a, k) => a + (pr.modules[k] ?? 0), 0))}${t.perMonth}`,
            }}
          />
        </BlurFade>
      </div>

      <BlurFade delay={0.08}>
        <div className="card mx-auto mt-4 flex max-w-5xl flex-wrap items-center justify-between gap-6 p-8">
          <div className="max-w-xl">
            <h2 className="flex items-center gap-2 text-lg font-semibold"><Sparkles className="size-5 text-violet-600" />{t.ai.title}</h2>
            <p className="mt-2 text-sm text-muted">{t.ai.body}</p>
            <p className="mt-2 text-xs text-muted">{t.ai.privacy}</p>
          </div>
          <div className="text-end">
            <p className="text-2xl font-semibold text-violet-700">{t.freeNow}</p>
            <p className="text-sm text-muted">{t.after}: <span className="line-through">{m(pr.aiPerDoctor)}</span> {t.ai.perDoctor}</p>
          </div>
        </div>
      </BlurFade>
      <p className="mx-auto mt-4 max-w-5xl text-center text-xs text-muted">{t.annual}</p>
    </>
  );
}
