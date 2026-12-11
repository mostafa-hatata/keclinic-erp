import { intlTag } from "@/lib/locale";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Coins } from "lucide-react";
import { db, doctorEarnings } from "@keclinic/db";
import { EmptyState, PageHeader, Section } from "@/components/ui/page-header";
import { freelanceDict } from "@/lib/dict-freelance";
import { getI18n } from "@/lib/i18n";
import { todayIn, zonedToUtc } from "@/lib/time";
import { formatMoney } from "@/lib/utils";
import { requireDoctorHub } from "@/server/doctor";

export const metadata = { title: "My earnings" };

const shiftMonth = (ym: string, by: number) => {
  const [y, m] = ym.split("-").map(Number) as [number, number];
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
};

export default async function EarningsPage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const [{ ctx, spaces, practice }, { locale, dir }, sp] = await Promise.all([requireDoctorHub(), getI18n(), searchParams]);
  const d = freelanceDict[locale].earnings;
  const tz = practice?.timezone ?? ctx.settings.timezone;
  const month = /^\d{4}-\d{2}$/.test(sp.m ?? "") ? sp.m! : todayIn(tz).slice(0, 7);
  const rows = await doctorEarnings(db, ctx.user.id, spaces, zonedToUtc(`${month}-01`, tz), zonedToUtc(`${shiftMonth(month, 1)}-01`, tz));
  const totals = new Map<string, number>();
  for (const r of rows) totals.set(r.currency, (totals.get(r.currency) ?? 0) + r.earned);
  const money = (v: number, c: string) => formatMoney(v, c, locale, true);
  const ruleText = (r: (typeof rows)[number]) =>
    r.rule.type === "commission"
      ? d.rules.commission(r.rule.value)
      : r.rule.type === "percent"
        ? d.rules.percent(r.rule.value)
        : r.rule.type === "per_visit"
          ? d.rules.per_visit(money(r.rule.value, r.currency))
          : d.rules.own();
  const Prev = dir === "rtl" ? ChevronRight : ChevronLeft;
  const Next = dir === "rtl" ? ChevronLeft : ChevronRight;
  const label = new Intl.DateTimeFormat(intlTag(locale), { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-15T12:00:00Z`));

  return (
    <div className="space-y-6">
      <PageHeader title={d.title} subtitle={d.subtitle} icon={Coins}>
        <Link href={`?m=${shiftMonth(month, -1)}`} className="btn-outline px-2.5" aria-label="prev"><Prev className="size-4" /></Link>
        <span className="min-w-32 text-center text-sm font-semibold">{label}</span>
        <Link href={`?m=${shiftMonth(month, 1)}`} className="btn-outline px-2.5" aria-label="next"><Next className="size-4" /></Link>
      </PageHeader>
      <Section>
        {rows.length === 0 ? (
          <EmptyState icon={Coins} title={d.empty} />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr><th>{d.place}</th><th>{d.visits}</th><th>{d.billed}</th><th>{d.rule}</th><th>{d.earned}</th></tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.key}>
                    <td><span className="font-medium">{r.place}</span><span className="block text-xs text-muted">{d.kinds[r.kind]}</span></td>
                    <td className="tabular-nums">{r.visits}</td>
                    <td className="tabular-nums">{money(r.billed, r.currency)}</td>
                    <td className="text-sm">{ruleText(r)}</td>
                    <td className="font-semibold tabular-nums">{money(r.earned, r.currency)}</td>
                  </tr>
                ))}
                {[...totals.entries()].map(([cur, v]) => (
                  <tr key={cur} className="bg-zinc-50 font-semibold"><td colSpan={4}>{d.total} {totals.size > 1 ? cur : ""}</td><td className="tabular-nums">{money(v, cur)}</td></tr>
                ))}
              </tbody>
            </table>
            {totals.size > 1 && <p className="px-5 py-2 text-xs text-muted">{d.mixed}</p>}
          </div>
        )}
      </Section>
    </div>
  );
}
