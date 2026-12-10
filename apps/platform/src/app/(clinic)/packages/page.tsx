import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { Package, Sparkles } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { InvoiceStatus } from "@/components/invoice-status";
import { MagicCard } from "@/components/ui/magic-card";
import { EmptyState, PageHeader, Section } from "@/components/ui/page-header";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { cn, formatDate, formatMoney } from "@/lib/utils";
import { createPackageAction, togglePackageAction } from "@/server/actions/modules";
import { lookupServices } from "@/server/lookups";
import { requireFeature, requirePermission } from "@/server/tenant";

export const metadata = { title: "Packages" };

export default async function PackagesPage() {
  await requireFeature("packages");
  const [ctx, { m, t, locale }] = await Promise.all([requirePermission("service", "read"), getI18n()]);
  const p = m.packages;
  const cur = ctx.settings.currency;
  const tz = ctx.settings.timezone;
  const [catalog, services, sold] = await Promise.all([
    db
      .select({ pk: schema.servicePackage, serviceAr: schema.service.nameAr, serviceEn: schema.service.nameEn, single: schema.service.price })
      .from(schema.servicePackage)
      .innerJoin(schema.service, eq(schema.service.id, schema.servicePackage.serviceId))
      .where(eq(schema.servicePackage.organizationId, ctx.orgId))
      .orderBy(desc(schema.servicePackage.active), schema.servicePackage.name),
    lookupServices(ctx.orgId, locale),
    db
      .select({ pp: schema.patientPackage, patient: schema.patient.fullName, patientId: schema.patient.id })
      .from(schema.patientPackage)
      .innerJoin(schema.patient, eq(schema.patient.id, schema.patientPackage.patientId))
      .where(eq(schema.patientPackage.organizationId, ctx.orgId))
      .orderBy(desc(schema.patientPackage.purchasedAt))
      .limit(100),
  ]);
  const manage = can(ctx.role, "service", "create");

  return (
    <div className="space-y-6">
      <PageHeader title={p.title} subtitle={p.subtitle} icon={Package} />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {catalog.length === 0 ? (
            <section className="card overflow-hidden"><EmptyState icon={Package} title={p.empty} hint={p.emptyHint} /></section>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {catalog.map(({ pk, serviceAr, serviceEn, single }) => {
                const per = Number(pk.price) / pk.sessions;
                const saving = Number(single) * pk.sessions - Number(pk.price);
                return (
                  <MagicCard key={pk.id} className={cn("p-5", !pk.active && "opacity-60")}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold">{pk.name}</p>
                        <p className="text-xs text-muted">{locale === "ar" ? serviceAr : serviceEn}</p>
                      </div>
                      <span className="badge bg-brand-50 text-brand-800">{pk.sessions} × </span>
                    </div>
                    <p className="mt-4 text-2xl font-bold tabular-nums">{formatMoney(pk.price, cur, locale)}</p>
                    <p className="text-xs text-muted">{p.perSession}: {formatMoney(per, cur, locale)}{pk.validityDays ? ` · ${p.validity}: ${pk.validityDays}` : ""}</p>
                    {saving > 0 && <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800"><Sparkles className="size-3" />{p.saving} {formatMoney(saving, cur, locale)}</p>}
                    {manage && (
                      <form action={togglePackageAction} className="mt-4 flex justify-between gap-2">
                        <input type="hidden" name="id" value={pk.id} />
                        <input type="hidden" name="active" value={String(!pk.active)} />
                        <Link href="/finance/invoices/new" className="btn-outline px-3 py-1.5 text-xs">{p.sell}</Link>
                        <button className="btn-ghost px-3 py-1.5 text-xs">{pk.active ? t.common.inactive : t.common.active}</button>
                      </form>
                    )}
                  </MagicCard>
                );
              })}
            </div>
          )}

          <Section title={p.sold}>
            {sold.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted">{p.noneSold}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>{m.invoices.patient}</th>
                      <th>{p.name}</th>
                      <th>{p.remaining}</th>
                      <th>{p.expires}</th>
                      <th>{m.invoices.status}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sold.map(({ pp, patient, patientId }) => {
                      const left = pp.sessionsTotal - pp.sessionsUsed;
                      return (
                        <tr key={pp.id}>
                          <td><Link href={`/patients/${patientId}`} className="font-medium hover:text-brand-700">{patient}</Link></td>
                          <td>{pp.name}</td>
                          <td>
                            <div className="flex items-center gap-2">
                              <div className="flex gap-0.5" aria-label={`${left}/${pp.sessionsTotal}`}>
                                {Array.from({ length: Math.min(pp.sessionsTotal, 12) }).map((_, i) => (
                                  <span key={i} className={cn("h-2 w-2.5 rounded-sm", i < pp.sessionsUsed ? "bg-brand-500" : "bg-brand-100")} />
                                ))}
                              </div>
                              <span className="text-xs tabular-nums text-muted">{left}/{pp.sessionsTotal}</span>
                            </div>
                          </td>
                          <td className="text-muted">{pp.expiresAt ? formatDate(pp.expiresAt, tz, locale) : "—"}</td>
                          <td><InvoiceStatus status={pp.status} label={p.statuses[pp.status]} /></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
        </div>
        {manage && (
          <section className="card h-fit p-5">
            <h2 className="mb-4 font-semibold">{p.add}</h2>
            <ActionForm action={createPackageAction} submitLabel={t.common.save} pendingLabel={t.common.loading} errors={m.errors} className="grid gap-3">
              <div>
                <label className="label" htmlFor="serviceId">{p.service}</label>
                <select id="serviceId" name="serviceId" className="input" required defaultValue="">
                  <option value="" disabled>{m.invoices.pick}</option>
                  {services.map((s) => <option key={s.id} value={s.id}>{s.name} · {formatMoney(s.price, cur, locale)}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="name">{p.name}</label>
                <input id="name" name="name" className="input" required minLength={2} maxLength={120} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label" htmlFor="sessions">{p.sessions}</label>
                  <input id="sessions" name="sessions" type="number" min={2} max={100} defaultValue={6} className="input" required />
                </div>
                <div>
                  <label className="label" htmlFor="price">{p.price}</label>
                  <input id="price" name="price" type="number" min={0} step="0.01" className="input" required />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="validityDays">{p.validity} <span className="text-muted">({t.common.optional})</span></label>
                <input id="validityDays" name="validityDays" type="number" min={1} max={3650} className="input" />
              </div>
            </ActionForm>
          </section>
        )}
      </div>
    </div>
  );
}
