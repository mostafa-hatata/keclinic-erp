import { pick, type Locale } from "@/lib/locale";
import type { RoiRow } from "@keclinic/db";
import type { CrmDict } from "@/lib/dict-crm";
import { cn, formatMoney, formatNumber } from "@/lib/utils";

/** Leads, conversions, revenue and cost metrics per campaign / source. */
export function RoiTable({ rows, c, cur, locale }: { rows: RoiRow[]; c: CrmDict; cur: string; locale: Locale }) {
  if (rows.length === 0) return <p className="px-5 py-10 text-center text-sm text-muted">{c.campaigns.emptyHint}</p>;
  const sorted = [...rows].sort((a, b) => b.revenue - a.revenue || b.leads - a.leads);
  const tot = sorted.reduce((s, r) => ({ leads: s.leads + r.leads, converted: s.converted + r.converted, revenue: s.revenue + r.revenue, spend: s.spend + r.spend }), { leads: 0, converted: 0, revenue: 0, spend: 0 });
  const cell = (r: { leads: number; converted: number; revenue: number; spend: number }) => {
    const roas = r.spend > 0 ? r.revenue / r.spend : null;
    return (
      <>
        <td className="tabular-nums">{formatNumber(r.leads, locale)}</td>
        <td className="tabular-nums">{formatNumber(r.converted, locale)}{r.leads > 0 && <span className="ms-1 text-xs text-muted">({formatNumber(Math.round((r.converted / r.leads) * 100), locale)}%)</span>}</td>
        <td className="tabular-nums">{r.spend > 0 ? formatMoney(r.spend, cur, locale) : "—"}</td>
        <td className="tabular-nums font-medium">{formatMoney(r.revenue, cur, locale)}</td>
        <td className="tabular-nums">{r.spend > 0 && r.leads > 0 ? formatMoney(r.spend / r.leads, cur, locale) : "—"}</td>
        <td className="tabular-nums">{r.spend > 0 && r.converted > 0 ? formatMoney(r.spend / r.converted, cur, locale) : "—"}</td>
        <td className={cn("tabular-nums font-semibold", roas == null ? "text-muted" : roas >= 1 ? "text-emerald-700" : "text-red-700")}>{roas == null ? "—" : `${formatNumber(Math.round(roas * 10) / 10, locale)}×`}</td>
      </>
    );
  };
  return (
    <div className="overflow-x-auto">
      <table className="data-table">
        <thead>
          <tr>
            <th>{c.campaigns.name}</th>
            <th>{c.campaigns.leads}</th>
            <th>{c.campaigns.converted}</th>
            <th>{c.campaigns.spend}</th>
            <th>{c.campaigns.revenue}</th>
            <th>{c.campaigns.cpl}</th>
            <th>{c.campaigns.cac}</th>
            <th>{c.campaigns.roas}</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <tr key={r.key}>
              <td>
                <p className="font-medium">{r.name ?? c.campaigns.noCampaign}</p>
                <p className="text-xs text-muted">{c.sources[r.source] ?? r.source}</p>
              </td>
              {cell(r)}
            </tr>
          ))}
          <tr className="bg-stone-50 font-semibold">
            <td>{pick(locale, { ar: "الإجمالي", en: "Total", ru: "Итого", de: "Gesamt" })}</td>
            {cell(tot)}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
