import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { FlaskConical, Link2, TestTube2 } from "lucide-react";
import { db, labTrend, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { PageHeader, Section } from "@/components/ui/page-header";
import { workflowDict } from "@/lib/dict-workflow";
import { env } from "@/lib/env";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { cn, formatDateTime, formatNumber } from "@/lib/utils";
import { markSampleTaken, saveLabResults, shareLabLink } from "@/server/actions/workflow";
import { requirePermission } from "@/server/tenant";
import { labHistory } from "@/server/workflow";

export const metadata = { title: "Lab results" };

const flagTone: Record<string, string> = {
  low: "bg-amber-50 text-amber-800",
  high: "bg-amber-50 text-amber-800",
  critical_low: "bg-red-100 text-red-800",
  critical_high: "bg-red-100 text-red-800",
  abnormal: "bg-red-50 text-red-700",
  normal: "bg-emerald-50 text-emerald-700",
};

export default async function LabOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const [ctx, { locale }, { id }] = await Promise.all([requirePermission("medical", "read"), getI18n(), params]);
  const w = workflowDict[locale];
  const l = w.labs;
  const tz = ctx.settings.timezone;
  const [row] = await db
    .select({ o: schema.labOrder, patient: schema.patient.fullName })
    .from(schema.labOrder)
    .innerJoin(schema.patient, eq(schema.patient.id, schema.labOrder.patientId))
    .where(and(eq(schema.labOrder.id, id), eq(schema.labOrder.organizationId, ctx.orgId)))
    .limit(1);
  if (!row) notFound();
  const { o } = row;
  const [items, history] = await Promise.all([
    db.select().from(schema.labOrderItem).where(eq(schema.labOrderItem.labOrderId, o.id)).orderBy(asc(schema.labOrderItem.name)),
    labHistory(ctx.orgId, o.patientId),
  ]);
  const write = can(ctx.role, "medical", "write");
  const n = (x: string | number) => formatNumber(x, locale);
  const range = (it: (typeof items)[number]) => it.refText ?? (it.refLow !== null || it.refHigh !== null ? `${it.refLow !== null ? n(it.refLow) : ""} – ${it.refHigh !== null ? n(it.refHigh) : ""}` : "");
  const earlier = (name: string) => history.filter((h) => h.name === name && h.value !== null).map((h) => Number(h.value));
  const abnormal = items.filter((it) => it.flag && it.flag !== "normal").length;
  const link = o.labToken ? `${env.appUrl.replace(/\/$/, "")}/lab/${o.labToken}` : null;

  return (
    <div className="space-y-6">
      <PageHeader title={`${l.results} #${o.number}`} subtitle={`${row.patient} · ${o.labName} · ${formatDateTime(o.sentAt, tz, locale)}`} icon={FlaskConical} />
      <p className="text-sm"><Link href="/labs" className="text-brand-700 hover:underline">← {l.tests}</Link> · <Link href={`/patients/${o.patientId}`} className="text-brand-700 hover:underline">{row.patient}</Link></p>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Section title={<span className="flex items-center gap-2">{l.results}{abnormal > 0 && <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">{l.abnormalCount(abnormal)}</span>}</span>}>
          {items.length === 0 ? (
            <p className="p-5 text-sm text-muted">{o.work}</p>
          ) : (
            <ActionForm action={saveLabResults} submitLabel={l.enterResults} pendingLabel={w.saving} success={w.saved} errors={w.errors} className="p-5">
              <input type="hidden" name="labOrderId" value={o.id} />
              <table className="w-full text-sm">
                <thead className="text-start text-xs text-muted">
                  <tr><th className="py-1 text-start font-medium">{l.name}</th><th className="text-start font-medium">{l.value}</th><th className="text-start font-medium">{l.range}</th><th /></tr>
                </thead>
                <tbody>
                  {items.map((it) => {
                    const prev = earlier(it.name);
                    const trend = prev.length >= 2 ? labTrend(prev) : null;
                    return (
                      <tr key={it.id} className="border-t border-line">
                        <td className="py-2 pe-2 font-medium">{it.name}{it.unit && <span className="ms-1 text-xs text-muted">({it.unit})</span>}</td>
                        <td className="w-32 pe-2">
                          {write ? <input name={`r:${it.id}`} defaultValue={it.value !== null ? String(Number(it.value)) : (it.valueText ?? "")} inputMode="decimal" maxLength={60} className="input py-1" aria-label={it.name} /> : <span>{it.value !== null ? n(it.value) : (it.valueText ?? "—")}</span>}
                        </td>
                        <td className="text-xs text-muted">{range(it)}</td>
                        <td className="text-end text-xs">
                          {it.flag && <span className={cn("rounded-full px-2 py-0.5 font-medium", flagTone[it.flag])}>{l.flags[it.flag as keyof typeof l.flags]}</span>}
                          {trend && <span className="ms-1 text-muted">{l.trend[trend]}</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </ActionForm>
          )}
        </Section>
        <div className="space-y-6">
          <Section title={<span className="flex items-center gap-2"><TestTube2 className="size-4 text-brand-600" />{l.sample}</span>}>
            <div className="space-y-2 p-5 text-sm">
              {o.collectedAt ? (
                <p>{l.collected}: {formatDateTime(o.collectedAt, tz, locale)}{o.sampleCode && ` · ${o.sampleCode}`}</p>
              ) : write ? (
                <form action={markSampleTaken} className="flex gap-2">
                  <input type="hidden" name="id" value={o.id} />
                  <input name="sampleCode" maxLength={40} className="input" placeholder={l.sampleCode} aria-label={l.sampleCode} />
                  <button className="btn-outline shrink-0">{l.markCollected}</button>
                </form>
              ) : null}
              {o.externalRef && <p className="text-muted">{o.externalRef}</p>}
            </div>
          </Section>
          {write && items.length > 0 && o.status === "sent" && (
            <Section title={<span className="flex items-center gap-2"><Link2 className="size-4 text-brand-600" />{l.shareLab}</span>}>
              <div className="space-y-3 p-5 text-sm">
                <p className="text-muted">{l.shareHint}</p>
                {link && <input readOnly value={link} className="input font-mono text-xs" aria-label={l.copyLink} />}
                <form action={shareLabLink}>
                  <input type="hidden" name="id" value={o.id} />
                  <input type="hidden" name="on" value={link ? "0" : "1"} />
                  <button className={link ? "btn-ghost text-red-700" : "btn-primary"}>{link ? l.stopShare : l.shareLab}</button>
                </form>
              </div>
            </Section>
          )}
        </div>
      </div>
    </div>
  );
}
