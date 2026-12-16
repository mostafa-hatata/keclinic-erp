import Link from "next/link";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { FlaskConical } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { Pill } from "@/components/extra/pill";
import { EmptyState, PageHeader, Section } from "@/components/ui/page-header";
import { extraDictionaries } from "@/lib/dict-extra";
import { workflowDict } from "@/lib/dict-workflow";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { todayIn } from "@/lib/time";
import { cn, formatDate, formatMoney } from "@/lib/utils";
import { addLabOrder, labStatusAction } from "@/server/actions/extra";
import { lookupPatients, lookupProviders } from "@/server/lookups";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Lab orders" };

export default async function LabsPage({ searchParams }: { searchParams: Promise<{ s?: string; patient?: string }> }) {
  const [ctx, { locale }, sp] = await Promise.all([requirePermission("medical", "read"), getI18n(), searchParams]);
  const x = extraDictionaries[locale];
  const l = x.labs;
  const cur = ctx.settings.currency;
  const tz = ctx.settings.timezone;
  const today = todayIn(tz);
  const all = sp.s === "all";
  const [orders, patients, providers, labNames] = await Promise.all([
    db
      .select({ o: schema.labOrder, patient: schema.patient.fullName, doctor: schema.user.name })
      .from(schema.labOrder)
      .innerJoin(schema.patient, eq(schema.patient.id, schema.labOrder.patientId))
      .leftJoin(schema.user, eq(schema.user.id, schema.labOrder.providerUserId))
      .where(and(eq(schema.labOrder.organizationId, ctx.orgId), all ? undefined : inArray(schema.labOrder.status, ["sent", "received"])))
      .orderBy(all ? desc(schema.labOrder.sentAt) : asc(sql`coalesce(${schema.labOrder.dueOn}, '9999-12-31')`))
      .limit(200),
    lookupPatients(ctx.orgId),
    lookupProviders(ctx.orgId),
    db.selectDistinct({ name: schema.labOrder.labName }).from(schema.labOrder).where(eq(schema.labOrder.organizationId, ctx.orgId)).limit(50),
  ]);
  const write = can(ctx.role, "medical", "write");
  const expense = can(ctx.role, "billing", "manage");

  return (
    <div className="space-y-6">
      <PageHeader title={l.title} subtitle={l.subtitle} icon={FlaskConical} />
      <p className="text-sm"><Link href="/labs/tests" className="text-brand-700 hover:underline">{workflowDict[locale].labs.catalog} →</Link></p>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Section
          action={
            <span className="flex gap-1 text-xs">
              {[{ href: "/labs", label: l.open, on: !all }, { href: "/labs?s=all", label: l.all, on: all }].map((t) => (
                <Link key={t.href} href={t.href} className={cn("rounded-lg px-2.5 py-1", t.on ? "bg-brand-50 font-semibold text-brand-800" : "text-muted hover:text-ink")}>{t.label}</Link>
              ))}
            </span>
          }
          title={l.title}
        >
          {orders.length === 0 ? (
            <EmptyState icon={FlaskConical} title={l.empty} hint={l.emptyHint} />
          ) : (
            <ul>
              {orders.map(({ o, patient, doctor }) => {
                const late = o.status === "sent" && o.dueOn && o.dueOn < today;
                return (
                  <li key={o.id} className="border-t border-line px-5 py-3 first:border-t-0">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <Link href={`/labs/${o.id}`} className="font-medium hover:text-brand-700">{o.work}</Link>
                        <p className="text-xs text-muted">
                          #{o.number} · {l.kinds[o.kind]} · {o.labName} · <Link href={`/patients/${o.patientId}`} className="hover:text-brand-700">{patient}</Link>
                          {doctor && ` · ${doctor}`}
                        </p>
                        <p className="text-xs text-muted">
                          {formatDate(o.sentAt, tz, locale)}
                          {o.dueOn && ` → ${l.dueOn} ${formatDate(o.dueOn, tz, locale)}`}
                          {o.details.teeth && ` · ${l.teeth}: ${o.details.teeth}`}
                          {o.details.shade && ` · ${l.shade}: ${o.details.shade}`}
                          {o.cost && ` · ${formatMoney(o.cost, cur, locale)}`}
                        </p>
                        {o.resultNotes && <p className="mt-1 text-sm">{o.resultNotes}</p>}
                      </div>
                      <Pill status={late ? "overdue" : o.status} label={late ? l.overdue : l.statuses[o.status]} />
                    </div>
                    {write && (o.status === "sent" || o.status === "received") && (
                      <details className="mt-2">
                        <summary className="cursor-pointer text-xs font-medium text-brand-700">{o.status === "sent" ? l.receive : l.deliver}</summary>
                        <ActionForm action={labStatusAction} submitLabel={x.common.save} pendingLabel="…" errors={x.errors} className="mt-2 grid gap-2 sm:grid-cols-2">
                          <input type="hidden" name="id" value={o.id} />
                          <select name="status" className="input" defaultValue={o.status === "sent" ? "received" : "delivered"}>
                            <option value="received">{l.receive}</option>
                            <option value="delivered">{l.deliver}</option>
                            <option value="cancelled">{l.cancel}</option>
                          </select>
                          <input name="cost" type="number" min={0} step="0.01" className="input" placeholder={l.cost} defaultValue={o.cost ?? ""} />
                          <input name="resultNotes" className="input sm:col-span-2" placeholder={l.result} maxLength={2000} />
                          {expense && !o.expenseId && <label className="flex items-center gap-2 text-xs sm:col-span-2"><input type="checkbox" name="asExpense" />{l.asExpense}</label>}
                        </ActionForm>
                      </details>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Section>
        {write && (
          <section id="new" className="card h-fit p-5">
            <h2 className="mb-4 font-semibold">{l.new}</h2>
            <ActionForm action={addLabOrder} submitLabel={x.common.add} pendingLabel="…" errors={x.errors} className="grid gap-3">
              <select name="patientId" className="input" required defaultValue={sp.patient ?? ""} aria-label={x.common.patient}>
                <option value="" disabled>{x.common.pickPatient}</option>
                {patients.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.phone}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="label" htmlFor="labName">{l.lab}</label>
                  <input id="labName" name="labName" list="labs" className="input" required minLength={2} maxLength={120} />
                  <datalist id="labs">{labNames.map((n) => <option key={n.name} value={n.name} />)}</datalist>
                </div>
                <div>
                  <label className="label" htmlFor="kind">{l.kind}</label>
                  <select id="kind" name="kind" className="input" defaultValue={ctx.settings.specialties.includes("dental") ? "dental" : "medical"}>
                    {Object.entries(l.kinds).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="label" htmlFor="work">{l.work}</label>
                <textarea id="work" name="work" className="input" rows={2} required minLength={2} maxLength={500} placeholder={l.workHint} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input name="teeth" className="input" placeholder={l.teeth} maxLength={60} />
                <input name="shade" className="input" placeholder={l.shade} maxLength={20} />
                <div>
                  <label className="label" htmlFor="dueOn">{l.dueOn}</label>
                  <input id="dueOn" name="dueOn" type="date" className="input" />
                </div>
                <div>
                  <label className="label" htmlFor="cost">{l.cost}</label>
                  <input id="cost" name="cost" type="number" min={0} step="0.01" className="input" />
                </div>
              </div>
              <select name="providerUserId" className="input" defaultValue={ctx.user.id} aria-label={x.common.doctor}>
                {providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </ActionForm>
          </section>
        )}
      </div>
    </div>
  );
}
