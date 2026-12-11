/** WordPress export build only: the flexible plan with data hooks; kc.js toggles add-ons and updates the totals for both countries. */
import { PRICES } from "@/content/pricing";
import { Check, Plus } from "lucide-react";
import { cn } from "@/lib/cn";

type Flex = {
  name: string;
  price: string;
  tagline: string;
  always: string;
  core: string[];
  pick: string;
  modules: { key: string; name: string }[];
  picked: string;
  note: string;
  cta: string;
  eyebrow?: string;
};

/** Flexible plan card: the visitor ticks the add-ons their clinic needs. */
type Pricing = { core: React.ReactNode; module: (key: string) => React.ReactNode; total: (keys: string[]) => React.ReactNode };

export function FlexPlan({ f, href, locale, pricing }: { f: Flex; href: string; locale: string; pricing?: Pricing }) {
  const on = new Set(["billing"]);
  const count = new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-US").format(on.size);
  return (
    <div className="card flex h-full flex-col p-7" data-kc-flex data-locale={locale} data-prices={JSON.stringify({ EG: { c: PRICES.EG.currency, core: PRICES.EG.flexCore, m: PRICES.EG.modules }, SA: { c: PRICES.SA.currency, core: PRICES.SA.flexCore, m: PRICES.SA.modules } })}>
      {f.eyebrow && <p className="text-xs font-semibold text-brand-700">{f.eyebrow}</p>}
      <h2 className="mt-1 text-lg font-semibold">{f.name}</h2>
      <p className="mt-1 text-sm text-muted">{f.tagline}</p>
      <p className="brand-gradient-text mt-6 text-5xl font-semibold tracking-tight">{f.price}</p>
      {pricing && <p className="mt-2 text-sm text-muted line-through decoration-muted/50">{pricing.core}</p>}

      <p className="mt-8 text-xs font-medium uppercase tracking-wide text-muted">{f.always}</p>
      <ul className="mt-3 grid gap-2 text-sm">
        {f.core.map((c) => (
          <li key={c} className="flex items-start gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />{c}</li>
        ))}
      </ul>

      <div className="mt-6 flex items-center justify-between text-xs">
        <span className="font-medium uppercase tracking-wide text-muted">{f.pick}</span>
        <span className="text-muted"><span data-kc-count>{count}</span> {f.picked}</span>
      </div>
      <div className="mt-3 grid flex-1 content-start gap-2">
        {f.modules.map((m) => {
          const sel = on.has(m.key);
          return (
            <button
              key={m.key}
              type="button"
              aria-pressed={sel}
              data-flex-module={m.key}
              className={cn(
                "flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-start text-sm transition",
                sel ? "border-brand-400 bg-brand-50 text-ink" : "border-line hover:border-brand-300",
              )}
            >
              <span className="flex-1">{m.name}</span>
              {pricing && <span className="text-xs text-muted">{pricing.module(m.key)}</span>}
              <span className={cn("grid size-5 shrink-0 place-items-center rounded-full transition", sel ? "bg-brand-500 text-white" : "border border-line text-muted")}>
                <Check className={cn("size-3", !sel && "hidden")} data-kc-icon="on" />
                <Plus className={cn("size-3", sel && "hidden")} data-kc-icon="off" />
              </span>
            </button>
          );
        })}
      </div>
      {pricing && <p className="mt-4 text-sm font-medium text-muted line-through decoration-muted/50" data-kc-total>{pricing.total([...on])}</p>}
      <p className="mt-4 text-xs text-muted">{f.note}</p>
      <a href={href} className="btn-dark mt-6 w-full">{f.cta}</a>
    </div>
  );
}
