import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { ClipboardList, Percent, Wallet } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { Pill } from "@/components/extra/pill";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState, PageHeader, Section } from "@/components/ui/page-header";
import { extraDictionaries } from "@/lib/dict-extra";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { formatDate, formatMoney } from "@/lib/utils";
import { createPlan } from "@/server/actions/extra";
import { lookupPatients } from "@/server/lookups";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Treatment plans" };

export default async function PlansPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const [ctx, { locale }, sp] = await Promise.all([requirePermission("patient", "read"), getI18n(), searchParams]);
  const x = extraDictionaries[locale];
  const p = x.plans;
  const cur = ctx.settings.currency;
  const tz = ctx.settings.timezone;
  const [plans, patients] = await Promise.all([
    db
      .select({
        p: schema.treatmentPlan,
        patient: schema.patient.fullName,
        doctor: schema.user.name,
        total: sql<string>`coalesce((select sum(i.unit_price * i.quantity) from treatment_plan_item i where i.plan_id = ${schema.treatmentPlan.id} and i.status <> 'cancelled'), 0)`,
        items: sql<number>`(select count(*)::int from treatment_plan_item i where i.plan_id = ${schema.treatmentPlan.id} and i.status <> 'cancelled')`,
        done: sql<number>`(select count(*)::int from treatment_plan_item i where i.plan_id = ${schema.treatmentPlan.id} and i.status = 'done')`,
      })
      .from(schema.treatmentPlan)
      .innerJoin(schema.patient, eq(schema.patient.id, schema.treatmentPlan.patientId))
      .leftJoin(schema.user, eq(schema.user.id, schema.treatmentPlan.providerUserId))
      .where(eq(schema.treatmentPlan.organizationId, ctx.orgId))
      .orderBy(desc(schema.treatmentPlan.createdAt))
      .limit(200),
    lookupPatients(ctx.orgId),
  ]);
  const decided = plans.filter((r) => ["accepted", "declined", "done"].includes(r.p.status));
  const won = decided.filter((r) => r.p.status !== "declined");
  const net = (r: (typeof plans)[number]) => Math.max(0, Number(r.total) - Number(r.p.discount));
  const write = can(ctx.role, "medical", "write");

  return (
    <div className="space-y-6">
      <PageHeader title={p.title} subtitle={p.subtitle} icon={ClipboardList} />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={p.title} value={plans.length} locale={locale} icon={ClipboardList} />
        <StatCard label={p.acceptance} value={decided.length ? Math.round((won.length / decided.length) * 100) : 0} locale={locale} icon={Percent} hint="%" tone="good" />
        <StatCard label={p.value} value={won.reduce((s, r) => s + net(r), 0)} currency={cur} locale={locale} icon={Wallet} tone="good" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Section>
          {plans.length === 0 ? (
            <EmptyState icon={ClipboardList} title={p.empty} hint={p.emptyHint} />
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr><th>{p.planTitle}</th><th>{x.common.patient}</th><th>{x.common.total}</th><th>{x.common.status}</th></tr>
                </thead>
                <tbody>
                  {plans.map((r) => (
                    <tr key={r.p.id}>
                      <td>
                        <Link href={`/plans/${r.p.id}`} className="font-medium hover:text-brand-700">{r.p.title}</Link>
                        <p className="text-xs text-muted">{formatDate(r.p.createdAt, tz, locale)}{r.doctor ? ` · ${r.doctor}` : ""} · {p.progress(r.done, r.items)}</p>
                      </td>
                      <td><Link href={`/patients/${r.p.patientId}`} className="hover:text-brand-700">{r.patient}</Link></td>
                      <td className="tabular-nums">{formatMoney(net(r), cur, locale)}</td>
                      <td><Pill status={r.p.status} label={p.statuses[r.p.status]} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
        {write && (
          <section className="card h-fit p-5">
            <h2 className="mb-4 font-semibold">{p.new}</h2>
            <ActionForm action={createPlan} submitLabel={x.common.add} pendingLabel="…" errors={x.errors} className="grid gap-3">
              <div>
                <label className="label" htmlFor="patientId">{x.common.patient}</label>
                <select id="patientId" name="patientId" className="input" required defaultValue={sp.new ?? ""}>
                  <option value="" disabled>{x.common.pickPatient}</option>
                  {patients.map((pt) => <option key={pt.id} value={pt.id}>{pt.name} · {pt.phone}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="title">{p.planTitle}</label>
                <input id="title" name="title" className="input" required minLength={2} maxLength={160} placeholder={p.titleHint} />
              </div>
              <div>
                <label className="label" htmlFor="validUntil">{p.validUntil} <span className="text-muted">({x.common.optional})</span></label>
                <input id="validUntil" name="validUntil" type="date" className="input" />
              </div>
            </ActionForm>
          </section>
        )}
      </div>
    </div>
  );
}
