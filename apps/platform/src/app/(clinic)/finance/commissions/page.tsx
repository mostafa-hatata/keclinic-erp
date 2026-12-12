import { intlTag } from "@/lib/locale";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Percent } from "lucide-react";
import { db, doctorCommissions } from "@keclinic/db";
import { EmptyState, PageHeader, Section } from "@/components/ui/page-header";
import { getI18n } from "@/lib/i18n";
import { todayIn, zonedToUtc } from "@/lib/time";
import { formatMoney } from "@/lib/utils";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Commissions" };

const shiftMonth = (ym: string, by: number) => {
  const [y, m] = ym.split("-").map(Number) as [number, number];
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return d.toISOString().slice(0, 7);
};

export default async function CommissionsPage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const [ctx, { f, locale, dir }, sp] = await Promise.all([requirePermission("report", "read"), getI18n(), searchParams]);
  const tz = ctx.settings.timezone;
  const cur = ctx.settings.currency;
  const month = /^\d{4}-\d{2}$/.test(sp.m ?? "") ? sp.m! : todayIn(tz).slice(0, 7);
  const from = zonedToUtc(`${month}-01`, tz);
  const to = zonedToUtc(`${shiftMonth(month, 1)}-01`, tz);
  const rows = await doctorCommissions(db, ctx.orgId, from, to);
  const c = f.commissions;
  const money = (v: number) => formatMoney(v, cur, locale, true);
  const total = rows.reduce((s, r) => s + r.commission, 0);
  const Prev = dir === "rtl" ? ChevronRight : ChevronLeft;
  const Next = dir === "rtl" ? ChevronLeft : ChevronRight;
  const label = new Intl.DateTimeFormat(intlTag(locale), { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-15T12:00:00Z`));

  return (
    <div className="space-y-6">
      <PageHeader title={c.title} subtitle={c.subtitle} icon={Percent}>
        <Link href={`?m=${shiftMonth(month, -1)}`} className="btn-outline px-2.5" aria-label="prev"><Prev className="size-4" /></Link>
        <span className="min-w-32 text-center text-sm font-semibold">{label}</span>
        <Link href={`?m=${shiftMonth(month, 1)}`} className="btn-outline px-2.5" aria-label="next"><Next className="size-4" /></Link>
      </PageHeader>
      <Section>
        {rows.length === 0 ? (
          <EmptyState icon={Percent} title={c.empty}><Link href="/team" className="btn-outline">{f.nav.team}</Link></EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr><th>{c.doctor}</th><th>{c.visits}</th><th>{c.billed}</th><th>{c.pkg}</th><th>{c.base}</th><th>{c.percent}</th><th>{c.commission}</th></tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.userId}>
                    <td className="font-medium">{r.name}</td>
                    <td className="tabular-nums">{r.visits}</td>
                    <td className="tabular-nums">{money(r.billed)}</td>
                    <td className="tabular-nums">{r.packageSessions} · {money(r.packageValue)}</td>
                    <td className="tabular-nums">{money(r.base)}</td>
                    <td className="tabular-nums">{r.percent}%</td>
                    <td className="font-semibold tabular-nums">{money(r.commission)}</td>
                  </tr>
                ))}
                <tr className="bg-zinc-50 font-semibold"><td colSpan={6}>{c.total}</td><td className="tabular-nums">{money(total)}</td></tr>
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </div>
  );
}
