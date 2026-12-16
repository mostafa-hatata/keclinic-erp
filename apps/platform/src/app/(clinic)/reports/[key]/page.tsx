import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, FileBarChart } from "lucide-react";
import { PageHeader, Section } from "@/components/ui/page-header";
import { workflowDict } from "@/lib/dict-workflow";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { formatDate, formatDateTime, formatMoney, formatNumber } from "@/lib/utils";
import { audit } from "@/server/audit";
import { reportRange } from "@/server/report-range";
import { mayRun, reportByKey, runReport } from "@/server/reports";
import { requirePermission } from "@/server/tenant";
import { securityFor } from "@/server/workflow";

export const metadata = { title: "Report" };

export default async function ReportPage({ params, searchParams }: { params: Promise<{ key: string }>; searchParams: Promise<{ from?: string; to?: string }> }) {
  const [ctx, { locale }, { key }, sp] = await Promise.all([requirePermission("report", "read"), getI18n(), params, searchParams]);
  const def = reportByKey(key);
  if (!def || !mayRun(ctx.role, def)) notFound();
  const w = workflowDict[locale];
  const r = w.reports;
  const tz = ctx.settings.timezone;
  const cur = ctx.settings.currency;
  const L = (x: { ar: string; en: string }) => (locale === "ar" ? x.ar : x.en);
  const range = reportRange(sp, tz);
  const [rows, sec] = await Promise.all([runReport(def, { org: ctx.orgId, from: range.from, to: range.to, tz }), securityFor(ctx.orgId)]);
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "report.run", entity: "report", entityId: def.key, data: { report: def.key } });
  const cell = (v: unknown, kind?: string) => {
    if (v === null || v === undefined || v === "") return "—";
    if (kind === "money") return formatMoney(Number(v), cur, locale);
    if (kind === "number") return formatNumber(Number(v), locale);
    if (kind === "date") return formatDate(new Date(v as string), tz, locale);
    if (kind === "datetime") return formatDateTime(new Date(v as string), tz, locale);
    return String(v);
  };
  return (
    <div className="space-y-6">
      <PageHeader title={L(def.title)} subtitle={L(def.hint)} icon={FileBarChart} />
      <p className="text-sm"><Link href="/reports" className="text-brand-700 hover:underline">← {r.back}</Link></p>
      <div className="flex flex-wrap items-end gap-3">
        {!def.snapshot && (
          <form className="flex flex-wrap items-end gap-2">
            <label className="text-sm"><span className="block text-xs text-muted">{r.from}</span><input type="date" name="from" defaultValue={range.fromDay} className="input" /></label>
            <label className="text-sm"><span className="block text-xs text-muted">{r.to}</span><input type="date" name="to" defaultValue={range.toDay} className="input" /></label>
            <button className="btn-outline">{r.run}</button>
          </form>
        )}
        <form action={`/api/reports/${def.key}`} className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="from" value={range.fromDay} />
          <input type="hidden" name="to" value={range.toDay} />
          {sec.exportReason && <input name="reason" required minLength={3} maxLength={200} className="input" placeholder={r.reason} aria-label={r.reason} />}
          <button className="btn-primary"><Download className="size-4" />{r.export}</button>
        </form>
      </div>
      <Section title={r.rows(rows.length)}>
        {rows.length === 0 ? (
          <p className="p-5 text-sm text-muted">{r.empty}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table w-full text-sm">
              <thead className="text-xs text-muted">
                <tr>{def.cols.map((c, i) => <th key={i} className="whitespace-nowrap px-4 py-2 text-start font-medium">{L(c.label)}</th>)}</tr>
              </thead>
              <tbody>
                {rows.slice(0, 1000).map((row, i) => (
                  <tr key={i} className="border-t border-line">
                    {def.cols.map((c, j) => <td key={j} className={c.kind === "money" || c.kind === "number" ? "whitespace-nowrap px-4 py-2 tabular-nums" : "px-4 py-2"}>{cell(row[j], c.kind)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </div>
  );
}
