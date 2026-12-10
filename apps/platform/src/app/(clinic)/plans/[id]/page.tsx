import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { CheckCircle2, ClipboardList, MessageCircle, PenLine, Receipt, Trash2, Undo2 } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { Pill } from "@/components/extra/pill";
import { PrintButton } from "@/components/print-button";
import { PageHeader, Section } from "@/components/ui/page-header";
import { extraDictionaries } from "@/lib/dict-extra";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { formatDate, formatDateTime, formatMoney } from "@/lib/utils";
import { addPlanItem, invoicePlanItems, planItemStatus, proposePlan, setPlanStatus, updatePlanMeta } from "@/server/actions/extra";
import { lookupServices } from "@/server/lookups";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Treatment plan" };

export default async function PlanPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ e?: string }> }) {
  const [ctx, { locale }, { id }, sp] = await Promise.all([requirePermission("patient", "read"), getI18n(), params, searchParams]);
  const x = extraDictionaries[locale];
  const p = x.plans;
  const [row] = await db
    .select({ plan: schema.treatmentPlan, patient: schema.patient.fullName, phone: schema.patient.phone, doctor: schema.user.name })
    .from(schema.treatmentPlan)
    .innerJoin(schema.patient, eq(schema.patient.id, schema.treatmentPlan.patientId))
    .leftJoin(schema.user, eq(schema.user.id, schema.treatmentPlan.providerUserId))
    .where(and(eq(schema.treatmentPlan.id, id), eq(schema.treatmentPlan.organizationId, ctx.orgId)));
  if (!row) notFound();
  const { plan } = row;
  const [items, services] = await Promise.all([
    db.select().from(schema.treatmentPlanItem).where(eq(schema.treatmentPlanItem.planId, plan.id)).orderBy(asc(schema.treatmentPlanItem.phase), asc(schema.treatmentPlanItem.position)),
    lookupServices(ctx.orgId, locale),
  ]);
  const cur = ctx.settings.currency;
  const tz = ctx.settings.timezone;
  const live = items.filter((i) => i.status !== "cancelled");
  const sub = live.reduce((s, i) => s + Number(i.unitPrice) * i.quantity, 0);
  const total = Math.max(0, sub - Number(plan.discount));
  const write = can(ctx.role, "medical", "write");
  const bill = ctx.features.has("billing") && can(ctx.role, "billing", "collect");
  const editable = write && ["draft", "proposed", "accepted"].includes(plan.status);
  const billable = live.filter((i) => !i.invoiceId);
  const phases = [...new Set(items.map((i) => i.phase))];

  return (
    <div className="space-y-6">
      <PageHeader title={plan.title} icon={ClipboardList} subtitle={`${row.patient} · ${formatDate(plan.createdAt, tz, locale)}${row.doctor ? ` · ${row.doctor}` : ""}`}>
        <Pill status={plan.status} label={p.statuses[plan.status]} />
        <PrintButton label={x.common.print} />
        {write && (plan.status === "draft" || plan.status === "proposed") && (
          <>
            <form action={proposePlan} target="_blank">
              <input type="hidden" name="id" value={plan.id} />
              <button className="btn-outline"><MessageCircle className="size-4 text-emerald-600" />{p.propose}</button>
            </form>
            <a href={`/s/${plan.token}`} target="_blank" rel="noopener noreferrer" className="btn-outline"><PenLine className="size-4" />{p.signInClinic}</a>
          </>
        )}
      </PageHeader>

      {sp.e && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{(x.errors as Record<string, string>)[sp.e] ?? x.errors.default}</p>}
      {plan.status === "accepted" && plan.signerName && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-emerald-50 p-4 text-emerald-900">
          <p className="flex items-center gap-2"><CheckCircle2 className="size-5" />{p.accepted(plan.signerName)} · {formatDateTime(plan.decidedAt!, tz, locale)}</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {plan.signature && <img src={plan.signature} alt={plan.signerName} className="h-14 rounded-lg bg-white p-1" />}
        </div>
      )}
      {plan.status === "declined" && <p className="rounded-2xl bg-red-50 p-4 text-red-800">{p.statuses.declined}{plan.declineReason ? `: ${plan.declineReason}` : ""}</p>}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Section title={p.items}>
            <form action={invoicePlanItems}>
              <input type="hidden" name="planId" value={plan.id} />
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>{bill && <th />}<th>{p.description}</th><th>{p.qty}</th><th>{p.price}</th><th>{x.common.status}</th></tr>
                  </thead>
                  <tbody>
                    {phases.flatMap((ph) => [
                      phases.length > 1 ? (
                        <tr key={`ph-${ph}`}><td colSpan={bill ? 5 : 4} className="bg-zinc-50 text-xs font-semibold text-muted">{x.sign.phase(ph)}</td></tr>
                      ) : null,
                      ...items.filter((i) => i.phase === ph).map((i) => (
                        <tr key={i.id} className={i.status === "cancelled" ? "opacity-50" : ""}>
                          {bill && <td>{!i.invoiceId && i.status !== "cancelled" && <input type="checkbox" name="item" value={i.id} defaultChecked={i.status === "done"} aria-label={i.description} />}</td>}
                          <td>
                            <p className="font-medium">{i.description}</p>
                            {i.area && <p className="text-xs text-muted">{i.area}</p>}
                            {i.invoiceId && <Link href={`/finance/invoices/${i.invoiceId}`} className="text-xs text-brand-700">{p.invoiced}</Link>}
                          </td>
                          <td className="tabular-nums">{i.quantity}</td>
                          <td className="tabular-nums">{formatMoney(Number(i.unitPrice) * i.quantity, cur, locale)}</td>
                          <td><Pill status={i.status} label={p.itemStatuses[i.status]} /></td>
                        </tr>
                      )),
                    ])}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-4">
                <div className="text-sm">
                  {Number(plan.discount) > 0 && <p className="text-muted">{p.discount}: −{formatMoney(plan.discount, cur, locale)}</p>}
                  <p className="text-lg font-bold">{x.common.total}: <span className="tabular-nums text-brand-700">{formatMoney(total, cur, locale)}</span></p>
                  {plan.validUntil && <p className="text-xs text-muted">{p.validUntil} {formatDate(plan.validUntil, tz, locale)}</p>}
                </div>
                {bill && billable.length > 0 && <button className="btn-primary"><Receipt className="size-4" />{p.invoice}</button>}
              </div>
            </form>
          </Section>

          {write && items.length > 0 && (
            <Section title={p.progress(live.filter((i) => i.status === "done").length, live.length)}>
              <ul className="flex flex-wrap gap-2 p-4">
                {items.map((i) => (
                  <li key={i.id} className="flex items-center gap-1 rounded-full border border-line py-0.5 pe-1 ps-3 text-xs">
                    {i.description}{i.area ? ` · ${i.area}` : ""}
                    <form action={planItemStatus}>
                      <input type="hidden" name="id" value={i.id} />
                      <input type="hidden" name="status" value={i.status === "done" ? "planned" : "done"} />
                      <button className="grid size-6 place-items-center rounded-full hover:bg-brand-50" aria-label={i.status === "done" ? p.itemStatuses.planned : p.markDone}>
                        {i.status === "done" ? <Undo2 className="size-3.5" /> : <CheckCircle2 className="size-3.5 text-emerald-600" />}
                      </button>
                    </form>
                    {!i.invoiceId && (
                      <form action={planItemStatus}>
                        <input type="hidden" name="id" value={i.id} />
                        <input type="hidden" name="status" value="delete" />
                        <button className="grid size-6 place-items-center rounded-full text-red-700 hover:bg-red-50" aria-label={x.common.remove}><Trash2 className="size-3.5" /></button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>

        <div className="no-print space-y-6">
          {editable && (
            <section className="card p-5">
              <h2 className="mb-4 font-semibold">{p.addItem}</h2>
              <ActionForm action={addPlanItem} submitLabel={x.common.add} pendingLabel="…" errors={x.errors} className="grid gap-3">
                <input type="hidden" name="planId" value={plan.id} />
                <div>
                  <label className="label" htmlFor="serviceId">{x.common.service}</label>
                  <select id="serviceId" name="serviceId" className="input" defaultValue="">
                    <option value="">—</option>
                    {services.map((s) => <option key={s.id} value={s.id}>{s.name} · {formatMoney(s.price, cur, locale)}</option>)}
                  </select>
                </div>
                <input name="description" className="input" placeholder={p.description} maxLength={200} />
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs text-muted">{p.area}<input name="area" className="input mt-1" maxLength={60} /></label>
                  <label className="text-xs text-muted">{p.price}<input name="unitPrice" type="number" min={0} step="0.01" className="input mt-1" /></label>
                  <label className="text-xs text-muted">{p.qty}<input name="quantity" type="number" min={1} max={100} defaultValue={1} className="input mt-1" /></label>
                  <label className="text-xs text-muted">{p.phase}<input name="phase" type="number" min={1} max={20} defaultValue={1} className="input mt-1" /></label>
                </div>
              </ActionForm>
            </section>
          )}
          {editable && (
            <section className="card p-5">
              <ActionForm action={updatePlanMeta} submitLabel={x.common.save} pendingLabel="…" errors={x.errors} className="grid gap-3">
                <input type="hidden" name="planId" value={plan.id} />
                <div>
                  <label className="label" htmlFor="discount">{p.discount}</label>
                  <input id="discount" name="discount" type="number" min={0} step="0.01" defaultValue={Number(plan.discount)} className="input" />
                </div>
                <div>
                  <label className="label" htmlFor="validUntil">{p.validUntil}</label>
                  <input id="validUntil" name="validUntil" type="date" defaultValue={plan.validUntil ?? ""} className="input" />
                </div>
                <textarea name="notes" className="input" rows={3} placeholder={x.common.notes} defaultValue={plan.notes ?? ""} maxLength={2000} />
              </ActionForm>
            </section>
          )}
          {write && !["done", "cancelled"].includes(plan.status) && (
            <div className="flex flex-wrap gap-2">
              <form action={setPlanStatus}>
                <input type="hidden" name="id" value={plan.id} />
                <input type="hidden" name="status" value="done" />
                <button className="btn-outline text-sm">{p.finish}</button>
              </form>
              <form action={setPlanStatus}>
                <input type="hidden" name="id" value={plan.id} />
                <input type="hidden" name="status" value="cancelled" />
                <button className="btn-ghost text-sm text-red-700">{p.cancel}</button>
              </form>
            </div>
          )}
          <Link href={`/patients/${plan.patientId}`} className="block text-sm text-brand-700">← {row.patient}</Link>
        </div>
      </div>
    </div>
  );
}
