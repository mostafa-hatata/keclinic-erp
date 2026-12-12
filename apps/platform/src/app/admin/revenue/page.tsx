import Link from "next/link";
import { Building2, CalendarRange, Coins, Sparkles, WalletCards } from "lucide-react";
import { PageHeader, Section } from "@/components/ui/page-header";
import { Bar, Kpi, MultiMoney, PlanBadge } from "@/components/admin/ui";
import { MODULE_KEYS, sumByCurrency } from "@/lib/admin-metrics";
import { PRICES, type Country } from "@/lib/pricing";
import { FREELANCE_PRICES } from "@/lib/pricing-freelance";
import { getAdminI18n, listClinics } from "@/server/admin";
import { FREE_LAUNCH } from "@/server/plans";

export const dynamic = "force-dynamic";
export const metadata = { title: "Revenue" };

export default async function AdminRevenue() {
  const [{ a, n, money, list }, all] = await Promise.all([getAdminI18n(), listClinics()]);
  const r = a.revenue;
  const counted = all.filter((c) => c.plan !== "suspended");
  const mrr = sumByCurrency(counted.map((c) => c.price));
  const arr = Object.fromEntries(Object.entries(mrr).map(([k, v]) => [k, v * 12]));
  const avg = Object.fromEntries(
    Object.entries(mrr).map(([cur, v]) => {
      const k = counted.filter((c) => c.price.currency === cur).length;
      return [cur, k ? Math.round(v / k) : 0];
    }),
  );
  const fixed = counted.filter((c) => c.kind === "clinic" && c.planType === "fixed");
  const flex = counted.filter((c) => c.kind === "clinic" && c.planType === "flex");
  const solo = counted.filter((c) => c.kind === "solo");
  const ai = counted.filter((c) => c.price.ai > 0);
  const types = [
    { label: r.fixed, rows: fixed },
    { label: r.flex, rows: flex },
    { label: r.solo, rows: solo },
    { label: r.ai, rows: ai, ai: true },
  ];
  const sorted = [...counted].sort((x, y) => y.price.total - x.price.total);

  return (
    <div className="space-y-6">
      <PageHeader title={r.title} subtitle={r.sub} icon={WalletCards} />
      {FREE_LAUNCH && (
        <p className="flex items-start gap-2.5 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-900">
          <Sparkles className="mt-0.5 size-4 shrink-0 text-brand-600" />
          {a.overview.launch}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label={r.mrr} value={<MultiMoney values={mrr} money={money} zero={money(0, "EGP")} />} icon={WalletCards} />
        <Kpi label={r.arr} value={<MultiMoney values={arr} money={money} zero={money(0, "EGP")} />} icon={CalendarRange} tone="info" />
        <Kpi label={r.avg} value={<MultiMoney values={avg} money={money} zero={money(0, "EGP")} />} icon={Coins} tone="good" />
        <Kpi label={r.counted} value={n(counted.length)} hint={r.countedHint} icon={Building2} tone="warn" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title={r.byType}>
          <ul className="divide-y divide-line">
            {types.map((t) => (
              <li key={t.label} className="flex items-center justify-between gap-3 px-5 py-3.5">
                <div>
                  <p className="font-medium">{t.label}</p>
                  <p className="text-xs text-muted">{r.moduleClinics(n(t.rows.length))}</p>
                </div>
                <div className="text-end text-sm font-semibold tabular-nums">
                  <MultiMoney values={sumByCurrency(t.rows.map((c) => ({ currency: c.price.currency, total: t.ai ? c.price.ai : c.price.plan })))} money={money} zero="—" />
                </div>
              </li>
            ))}
          </ul>
        </Section>
        <Section title={r.modules}>
          <div className="space-y-3 p-5">
            {MODULE_KEYS.map((m) => {
              const k = flex.filter((c) => c.modules.includes(m)).length;
              return (
                <div key={m}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="font-medium">{a.features[m]}</span>
                    <span className="text-muted tabular-nums">{a.common.of(n(k), n(flex.length))}</span>
                  </div>
                  <Bar value={k} max={flex.length} />
                </div>
              );
            })}
          </div>
        </Section>
      </div>

      <Section title={r.perClinic}>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>{r.clinic}</th>
                <th>{r.plan}</th>
                <th>{r.modulesCol}</th>
                <th className="text-end">{r.doctors}</th>
                <th className="text-end">{r.aiCol}</th>
                <th className="text-end">{r.total}</th>
              </tr>
            </thead>
            <tbody>
              {sorted.length === 0 && <tr><td colSpan={6} className="py-10 text-center text-muted">{a.common.none}</td></tr>}
              {sorted.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link href={`/admin/clinics/${c.id}`} className="font-semibold hover:text-brand-700 hover:underline">{c.name}</Link>
                    <p className="text-xs text-muted">{a.countries[c.country]}</p>
                  </td>
                  <td>
                    <PlanBadge plan={c.plan} label={a.plans[c.plan]} />
                    <span className="ms-1.5 text-xs text-muted">{c.kind === "solo" ? a.kind.solo : a.planType[c.planType]}</span>
                  </td>
                  <td className="max-w-60 text-xs text-muted">{c.kind === "clinic" && c.planType === "flex" ? list(c.modules.map((m) => a.features[m] ?? m)) || "—" : "—"}</td>
                  <td className="text-end tabular-nums">{n(Math.max(1, c.doctors))}</td>
                  <td className="text-end tabular-nums">{c.price.ai ? money(c.price.ai, c.price.currency) : "—"}</td>
                  <td className="whitespace-nowrap text-end font-semibold tabular-nums">{money(c.price.total, c.price.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title={r.prices}>
        <div className="grid gap-4 p-5 md:grid-cols-2">
          {(Object.keys(PRICES) as Country[]).map((country) => {
            const p = PRICES[country];
            const m = (v: number) => money(v, p.currency);
            return (
              <div key={country} className="rounded-2xl border border-line p-4">
                <p className="mb-3 font-semibold">{a.countries[country]}</p>
                <dl className="space-y-1.5 text-sm">
                  {[
                    [r.fixed, m(p.fixed)],
                    [r.core, m(p.flexCore)],
                    ...MODULE_KEYS.map((k) => [`+ ${a.features[k]}`, m(p.modules[k])]),
                    [`${r.ai} (${r.perDoctor})`, m(p.aiPerDoctor)],
                    [r.solo, m(FREELANCE_PRICES[country].monthly)],
                  ].map(([l, v]) => (
                    <div key={l} className="flex justify-between gap-3">
                      <dt className="text-muted">{l}</dt>
                      <dd className="font-medium tabular-nums">{v}{a.common.perMonth}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            );
          })}
        </div>
        <p className="border-t border-line px-5 py-3 text-xs text-muted">{r.pricesHint}</p>
      </Section>
    </div>
  );
}
