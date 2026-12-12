import Link from "next/link";
import { Check, Lock, Rocket, Sparkles } from "lucide-react";
import { navIcons } from "@/components/shell/icons";
import { PageHeader } from "@/components/ui/page-header";
import { marketingDict } from "@/lib/dict-marketing";
import { getI18n } from "@/lib/i18n";
import { MARKETING_TOOLS } from "@/lib/marketing/tools";
import { can } from "@/lib/permissions";
import { intlTag } from "@/lib/locale";
import { MARKETING_DISCOUNTS, PRICES, formatPrice, marketingQuote } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { setAddon } from "@/server/actions/marketing";
import { MARKETING_FEATURES } from "@/server/plans";
import { requireClinic } from "@/server/tenant";

export const metadata = { title: "Marketing" };

export default async function MarketingHub({ searchParams }: { searchParams: Promise<{ locked?: string }> }) {
  const [ctx, { locale }, sp] = await Promise.all([requireClinic(), getI18n(), searchParams]);
  const d = marketingDict[locale];
  const h = d.hub;
  const country = ctx.settings.country;
  const pr = PRICES[country];
  const money = (n: number) => formatPrice(n, country, locale);
  const manage = can(ctx.role, "settings", "update");
  const active = MARKETING_FEATURES.filter((k) => ctx.features.has(k));
  const sum = MARKETING_FEATURES.reduce((s, k) => s + pr.marketing[k], 0);
  const allOn = active.length === MARKETING_FEATURES.length;
  const quote = marketingQuote(country, active);
  const num = (n: number) => n.toLocaleString(intlTag(locale));
  const pctS = (n: number) => (locale === "ar" ? `${num(n)}٪` : `${n}%`);
  const tiers = [...MARKETING_DISCOUNTS].reverse();
  const next = tiers.find((t) => active.length < t.min);

  const toggle = (key: string, on: boolean, label: string, cls: string) => (
    <form action={setAddon}>
      <input type="hidden" name="key" value={key} />
      <input type="hidden" name="on" value={String(on)} />
      <button className={cls}>{label}</button>
    </form>
  );

  const group = (kind: "tool" | "analytics") => (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">{kind === "tool" ? h.tools : h.analytics}</h2>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {MARKETING_TOOLS.filter((x) => x.kind === kind).map((x) => {
          const t = d.tools[x.key];
          const Icon = navIcons[x.key];
          const on = ctx.features.has(x.key);
          return (
            <div key={x.key} id={x.key} className={cn("card flex flex-col p-5 scroll-mt-24", sp.locked === x.key && "ring-2 ring-amber-400")}>
              <div className="flex items-start justify-between gap-3">
                <span className={cn("grid size-11 place-items-center rounded-2xl", on ? "bg-brand-600 text-white" : "bg-brand-50 text-brand-700")}>
                  <Icon className="size-5" />
                </span>
                {on ? (
                  <span className="badge bg-emerald-50 text-emerald-700"><Check className="size-3.5" />{h.active}</span>
                ) : (
                  <span className="text-sm font-bold tabular-nums">{money(pr.marketing[x.key])}<span className="text-xs font-medium text-muted">{h.perMonth}</span></span>
                )}
              </div>
              <h3 className="mt-4 font-semibold">{t.name}</h3>
              <p className="mt-1 text-sm text-muted">{t.pitch}</p>
              <ul className="mt-3 flex-1 space-y-1.5">
                {t.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2 text-sm"><Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />{pt}</li>
                ))}
              </ul>
              <div className="mt-5 flex items-center gap-2">
                {on ? (
                  <>
                    <Link href={x.href} className="btn-primary flex-1 justify-center">{h.open}</Link>
                    {manage && toggle(x.key, false, h.stop, "btn-ghost text-xs text-muted")}
                  </>
                ) : manage ? (
                  toggle(x.key, true, h.activate, "btn-outline w-full justify-center")
                ) : (
                  <p className="flex items-center gap-1.5 text-xs text-muted"><Lock className="size-3.5" />{h.askOwner}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );

  return (
    <div className="space-y-8">
      <PageHeader title={h.title} subtitle={h.sub} icon={Rocket} />
      {sp.locked && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{h.locked}</p>}
      <section className="card relative overflow-hidden p-6">
        <div aria-hidden className="absolute -top-16 -end-16 size-56 rounded-full bg-brand-100 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-lg font-bold"><Sparkles className="size-5 text-brand-600" />{h.bundleTitle}</p>
            <p className="mt-1 text-sm text-muted">{h.bundleBody(money(pr.marketingBundle), money(sum))}</p>
            {active.length > 0 && <p className="mt-2 text-sm font-medium">{h.monthly(money(quote.total))}</p>}
          </div>
          {allOn ? (
            <span className="badge bg-emerald-50 text-emerald-700"><Check className="size-3.5" />{h.bundleOn}</span>
          ) : manage ? (
            toggle("all", true, `${h.bundleCta} · ${money(pr.marketingBundle)}${h.perMonth}`, "btn-primary")
          ) : null}
        </div>
        <div className="relative mt-5 border-t border-line pt-4">
          <p className="text-sm font-semibold">{h.discountTitle}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {tiers.map((t) => (
              <span key={t.min} className={cn("badge", active.length >= t.min && !allOn ? "bg-emerald-50 text-emerald-700" : "bg-black/[0.04] text-muted")}>
                {active.length >= t.min && !allOn && <Check className="size-3.5" />}{h.discountTier(num(t.min), pctS(t.pct))}
              </span>
            ))}
            <span className={cn("badge", allOn ? "bg-emerald-50 text-emerald-700" : "bg-black/[0.04] text-muted")}>
              {allOn && <Check className="size-3.5" />}{h.discountAll(num(MARKETING_FEATURES.length), money(pr.marketingBundle))}
            </span>
          </div>
          {quote.saved > 0 && <p className="mt-2 text-sm text-emerald-700">{h.discountNow(pctS(Math.round((quote.saved / quote.sum) * 100)), money(quote.saved))}</p>}
          {next && manage && <p className="mt-1 text-xs text-muted">{h.discountNext(num(next.min - active.length), pctS(next.pct))}</p>}
        </div>
      </section>
      {group("tool")}
      {group("analytics")}
    </div>
  );
}
