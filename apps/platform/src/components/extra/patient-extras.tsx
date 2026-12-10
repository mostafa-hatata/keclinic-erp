import Link from "next/link";
import { and, desc, eq, sql } from "drizzle-orm";
import { ClipboardList, FileSignature, FileText, FlaskConical, Gift, Hourglass, PenLine, ShieldPlus, Trash2, Wallet } from "lucide-react";
import { db, getOpenCashSession, loyaltyBalance, loyaltySettings, schema, walletBalance } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { Section } from "@/components/ui/page-header";
import { extraDictionaries } from "@/lib/dict-extra";
import { modDictionaries } from "@/lib/dict-modules";
import type { Locale } from "@/lib/dictionaries";
import { can } from "@/lib/permissions";
import { formatDate, formatMoney } from "@/lib/utils";
import {
  addPolicy,
  addReferralAction,
  createConsentForm,
  deleteDocument,
  depositAction,
  redeemPointsAction,
  refundAction,
  removePolicy,
  sendConsent,
  uploadDocument,
  voidConsent,
} from "@/server/actions/extra";
import type { ClinicContext } from "@/server/tenant";
import { Pill } from "./pill";

const METHODS = ["cash", "card", "transfer", "instapay", "wallet", "other"] as const;

function Fold({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <details className="group border-t border-line">
      <summary className="cursor-pointer list-none px-5 py-2.5 text-sm font-medium text-brand-700 hover:bg-brand-50/40">+ {label}</summary>
      <div className="px-5 pb-4">{children}</div>
    </details>
  );
}

/**
 * Patient page cards for credit, points and referrals, insurance, treatment plans,
 * consent forms, lab orders, files and the waitlist. Each card shows only to roles that may use it.
 */
export async function PatientExtras({ ctx, patientId, locale }: { ctx: ClinicContext; patientId: string; locale: Locale }) {
  const x = extraDictionaries[locale];
  const m = modDictionaries[locale];
  const cur = ctx.settings.currency;
  const tz = ctx.settings.timezone;
  const r = ctx.role;
  const org = ctx.orgId;
  const billing = ctx.features.has("billing") && can(r, "billing", "read");
  const medical = can(r, "medical", "read");
  const own = <T extends { organizationId: unknown; patientId: unknown }>(t: T) => and(eq(t.organizationId as never, org), eq(t.patientId as never, patientId));

  const [credit, points, prog, walletRows, loyaltyRows, referral, policies, insurers, plans, consents, templates, labs, docs, others, session, waiting] = await Promise.all([
    billing ? walletBalance(db, org, patientId) : 0,
    billing ? loyaltyBalance(db, org, patientId) : 0,
    loyaltySettings(db, org),
    billing ? db.select().from(schema.walletTxn).where(own(schema.walletTxn)).orderBy(desc(schema.walletTxn.createdAt)).limit(8) : [],
    billing ? db.select().from(schema.loyaltyTxn).where(own(schema.loyaltyTxn)).orderBy(desc(schema.loyaltyTxn.createdAt)).limit(5) : [],
    db
      .select({ name: schema.patient.fullName, id: schema.patient.id })
      .from(schema.patientReferral)
      .innerJoin(schema.patient, eq(schema.patient.id, schema.patientReferral.referrerPatientId))
      .where(and(eq(schema.patientReferral.organizationId, org), eq(schema.patientReferral.referredPatientId, patientId)))
      .limit(1),
    db
      .select({ pi: schema.patientInsurance, insurer: schema.insurer.name, coverage: schema.insurer.coveragePercent })
      .from(schema.patientInsurance)
      .innerJoin(schema.insurer, eq(schema.insurer.id, schema.patientInsurance.insurerId))
      .where(and(own(schema.patientInsurance), eq(schema.patientInsurance.active, true))),
    db.select({ id: schema.insurer.id, name: schema.insurer.name }).from(schema.insurer).where(and(eq(schema.insurer.organizationId, org), eq(schema.insurer.active, true))),
    db
      .select({
        p: schema.treatmentPlan,
        total: sql<string>`coalesce((select sum(i.unit_price * i.quantity) from treatment_plan_item i where i.plan_id = ${schema.treatmentPlan.id} and i.status <> 'cancelled'), 0)`,
      })
      .from(schema.treatmentPlan)
      .where(own(schema.treatmentPlan))
      .orderBy(desc(schema.treatmentPlan.createdAt))
      .limit(10),
    db.select().from(schema.consentForm).where(own(schema.consentForm)).orderBy(desc(schema.consentForm.createdAt)).limit(10),
    db.select({ id: schema.consentTemplate.id, title: schema.consentTemplate.title }).from(schema.consentTemplate).where(and(eq(schema.consentTemplate.organizationId, org), eq(schema.consentTemplate.active, true))),
    medical ? db.select().from(schema.labOrder).where(own(schema.labOrder)).orderBy(desc(schema.labOrder.sentAt)).limit(8) : [],
    db
      .select({ id: schema.patientDocument.id, title: schema.patientDocument.title, category: schema.patientDocument.category, size: schema.patientDocument.size, at: schema.patientDocument.createdAt, type: schema.patientDocument.contentType })
      .from(schema.patientDocument)
      .where(own(schema.patientDocument))
      .orderBy(desc(schema.patientDocument.createdAt))
      .limit(30),
    can(r, "patient", "update")
      ? db.select({ id: schema.patient.id, name: schema.patient.fullName, phone: schema.patient.phone }).from(schema.patient).where(and(eq(schema.patient.organizationId, org), sql`${schema.patient.id} <> ${patientId}`)).orderBy(schema.patient.fullName).limit(1000)
      : [],
    billing ? getOpenCashSession(db, org) : null,
    db.select({ n: sql<number>`count(*)::int` }).from(schema.waitlistEntry).where(and(own(schema.waitlistEntry), eq(schema.waitlistEntry.status, "waiting"))),
  ]);
  const [ref] = referral;
  const visibleDocs = docs.filter((d) => medical || !["lab", "imaging", "report", "referral"].includes(d.category));
  const today = new Date().toISOString().slice(0, 10);
  const methodSelect = (
    <select name="method" className="input" defaultValue="cash">
      {METHODS.map((k) => <option key={k} value={k}>{m.money.methods[k]}</option>)}
    </select>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {billing && (
        <Section title={<span className="flex items-center gap-2"><Wallet className="size-4 text-brand-600" />{x.wallet.title}</span>} action={<span className="text-lg font-bold tabular-nums text-brand-700">{formatMoney(credit, cur, locale, true)}</span>}>
          <p className="px-5 pt-3 text-xs text-muted">{x.wallet.hint}</p>
          {walletRows.length > 0 && (
            <ul className="px-5 py-2 text-sm">
              {walletRows.map((w) => (
                <li key={w.id} className="flex justify-between py-1">
                  <span className="text-muted">{x.wallet.kinds[w.kind]} · {formatDate(w.createdAt, tz, locale)}{w.method ? ` · ${(m.money.methods as Record<string, string>)[w.method] ?? w.method}` : ""}</span>
                  <span className={Number(w.amount) >= 0 ? "tabular-nums text-emerald-700" : "tabular-nums text-red-700"}>{Number(w.amount) >= 0 ? "+" : ""}{formatMoney(w.amount, cur, locale, true)}</span>
                </li>
              ))}
            </ul>
          )}
          {can(r, "billing", "collect") && (
            <Fold label={x.wallet.deposit}>
              {!session && <p className="mb-2 text-xs text-amber-700">{x.wallet.noCashSession}</p>}
              <ActionForm action={depositAction} submitLabel={x.common.save} pendingLabel="…" errors={x.errors} className="grid grid-cols-2 gap-2">
                <input type="hidden" name="patientId" value={patientId} />
                <input name="amount" type="number" min={1} step="0.01" className="input" placeholder={x.common.amount} required />
                {methodSelect}
                <input name="note" className="input col-span-2" placeholder={x.common.notes} maxLength={200} />
              </ActionForm>
            </Fold>
          )}
          {can(r, "billing", "manage") && credit > 0 && (
            <Fold label={x.wallet.refund}>
              <ActionForm action={refundAction} submitLabel={x.common.save} pendingLabel="…" errors={x.errors} className="grid grid-cols-2 gap-2">
                <input type="hidden" name="patientId" value={patientId} />
                <input name="amount" type="number" min={1} max={credit} step="0.01" className="input" placeholder={x.common.amount} required />
                {methodSelect}
                <input name="note" className="input col-span-2" placeholder={x.common.notes} maxLength={200} />
              </ActionForm>
            </Fold>
          )}
        </Section>
      )}

      {billing && (
        <Section title={<span className="flex items-center gap-2"><Gift className="size-4 text-brand-600" />{x.loyalty.title}</span>} action={prog?.enabled ? <span className="text-lg font-bold tabular-nums text-brand-700">{points} <span className="text-xs font-normal text-muted">{x.loyalty.points}</span></span> : <Link href="/loyalty" className="text-xs text-muted hover:text-brand-700">{x.loyalty.off}</Link>}>
          <div className="space-y-1 px-5 py-3 text-sm">
            <p>
              <span className="text-muted">{x.loyalty.referredBy}: </span>
              {ref ? <Link href={`/patients/${ref.id}`} className="font-medium hover:text-brand-700">{ref.name}</Link> : "—"}
            </p>
            {loyaltyRows.map((l) => (
              <p key={l.id} className="flex justify-between text-xs">
                <span className="text-muted">{x.loyalty.kinds[l.kind]} · {formatDate(l.createdAt, tz, locale)}</span>
                <span className={l.points >= 0 ? "tabular-nums text-emerald-700" : "tabular-nums text-red-700"}>{l.points > 0 ? "+" : ""}{l.points}</span>
              </p>
            ))}
          </div>
          {prog?.enabled && points >= prog.minRedeem && can(r, "billing", "collect") && (
            <Fold label={`${x.loyalty.redeem} (${formatMoney(points * Number(prog.pointValue), cur, locale)})`}>
              <ActionForm action={redeemPointsAction} submitLabel={x.loyalty.redeem} pendingLabel="…" errors={x.errors} className="flex gap-2">
                <input type="hidden" name="patientId" value={patientId} />
                <input name="points" type="number" min={prog.minRedeem} max={points} defaultValue={points} className="input" required />
              </ActionForm>
            </Fold>
          )}
          {!ref && others.length > 0 && (
            <Fold label={x.loyalty.addReferral}>
              <ActionForm action={addReferralAction} submitLabel={x.common.save} pendingLabel="…" errors={x.errors} className="grid gap-2">
                <input type="hidden" name="referredPatientId" value={patientId} />
                <select name="referrerPatientId" className="input" required defaultValue="">
                  <option value="" disabled>{x.loyalty.pickReferrer}</option>
                  {others.map((o) => <option key={o.id} value={o.id}>{o.name} · {o.phone}</option>)}
                </select>
              </ActionForm>
            </Fold>
          )}
        </Section>
      )}

      <Section title={<span className="flex items-center gap-2"><ShieldPlus className="size-4 text-brand-600" />{x.insurance.policies}</span>}>
        {policies.length === 0 ? (
          <p className="px-5 py-4 text-sm text-muted">{x.common.none}</p>
        ) : (
          <ul>
            {policies.map(({ pi, insurer, coverage }) => (
              <li key={pi.id} className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 first:border-t-0">
                <div>
                  <p className="font-medium">{insurer} <span className="text-xs text-muted">· {Number(pi.coveragePercent ?? coverage)}%</span></p>
                  <p className="text-xs text-muted">
                    {pi.policyNumber && `${x.insurance.policyNumber}: ${pi.policyNumber}`}
                    {pi.memberId && ` · ${x.insurance.memberId}: ${pi.memberId}`}
                    {pi.validUntil && ` · ${x.insurance.validUntil} ${formatDate(pi.validUntil, tz, locale)}`}
                  </p>
                  {pi.validUntil && pi.validUntil < today && <Pill status="overdue" label={x.insurance.expired} />}
                </div>
                {can(r, "patient", "update") && (
                  <form action={removePolicy}>
                    <input type="hidden" name="id" value={pi.id} />
                    <button className="btn-ghost px-2 py-1 text-xs" aria-label={x.common.remove}><Trash2 className="size-3.5" /></button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
        {can(r, "patient", "update") && (
          <Fold label={x.insurance.addPolicy}>
            {insurers.length === 0 ? (
              <Link href="/insurance" className="text-sm text-brand-700 underline">{x.insurance.emptyInsurers}</Link>
            ) : (
              <ActionForm action={addPolicy} submitLabel={x.common.save} pendingLabel="…" errors={x.errors} className="grid grid-cols-2 gap-2">
                <input type="hidden" name="patientId" value={patientId} />
                <select name="insurerId" className="input col-span-2" required defaultValue="">
                  <option value="" disabled>{x.insurance.insurers}</option>
                  {insurers.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
                </select>
                <input name="policyNumber" className="input" placeholder={x.insurance.policyNumber} maxLength={60} />
                <input name="memberId" className="input" placeholder={x.insurance.memberId} maxLength={60} />
                <input name="coveragePercent" type="number" min={0} max={100} className="input" placeholder={x.insurance.coverage} />
                <input name="validUntil" type="date" className="input" aria-label={x.insurance.validUntil} />
              </ActionForm>
            )}
          </Fold>
        )}
      </Section>

      <Section
        title={<span className="flex items-center gap-2"><ClipboardList className="size-4 text-brand-600" />{x.plans.title}</span>}
        action={can(r, "medical", "write") ? <Link href={`/plans?new=${patientId}`} className="btn-outline px-3 py-1.5 text-xs"><PenLine className="size-3.5" />{x.plans.new}</Link> : undefined}
      >
        {plans.length === 0 ? (
          <p className="px-5 py-4 text-sm text-muted">{x.plans.empty}</p>
        ) : (
          <ul>
            {plans.map(({ p, total }) => (
              <li key={p.id} className="border-t border-line first:border-t-0">
                <Link href={`/plans/${p.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-brand-50/40">
                  <span>
                    <span className="font-medium">{p.title}</span>
                    <span className="ms-2 text-xs text-muted">{formatDate(p.createdAt, tz, locale)}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="text-sm tabular-nums">{formatMoney(Math.max(0, Number(total) - Number(p.discount)), cur, locale)}</span>
                    <Pill status={p.status} label={x.plans.statuses[p.status]} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={<span className="flex items-center gap-2"><FileSignature className="size-4 text-brand-600" />{x.consents.title}</span>}>
        {consents.length === 0 ? (
          <p className="px-5 py-4 text-sm text-muted">{x.common.none}</p>
        ) : (
          <ul>
            {consents.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3 first:border-t-0">
                <div>
                  <p className="font-medium">{c.title}</p>
                  <p className="text-xs text-muted">
                    {formatDate(c.createdAt, tz, locale)}
                    {c.signedAt && c.signerName && ` · ${x.consents.signedBy(c.signerName)} ${x.consents.via[c.signedVia ?? "link"]}`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Pill status={c.status} label={x.consents.statuses[c.status]} />
                  {c.status === "signed" && <Link href={`/consents/${c.id}`} className="btn-ghost px-2 py-1 text-xs">{x.consents.view}</Link>}
                  {c.status === "pending" && (
                    <>
                      <a href={`/s/${c.token}`} target="_blank" rel="noopener noreferrer" className="btn-outline px-2 py-1 text-xs">{x.consents.signNow}</a>
                      <form action={sendConsent} target="_blank">
                        <input type="hidden" name="id" value={c.id} />
                        <button className="btn-ghost px-2 py-1 text-xs">{x.common.whatsapp}</button>
                      </form>
                      {can(r, "patient", "update") && (
                        <form action={voidConsent}>
                          <input type="hidden" name="id" value={c.id} />
                          <button className="btn-ghost px-2 py-1 text-xs text-red-700" aria-label={x.common.remove}><Trash2 className="size-3.5" /></button>
                        </form>
                      )}
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        {can(r, "patient", "update") && (
          <Fold label={x.consents.new}>
            {templates.length === 0 ? (
              <Link href="/consents" className="text-sm text-brand-700 underline">{x.consents.emptyHint}</Link>
            ) : (
              <ActionForm action={createConsentForm} submitLabel={x.common.add} pendingLabel="…" errors={x.errors} className="grid gap-2">
                <input type="hidden" name="patientId" value={patientId} />
                <select name="templateId" className="input" required defaultValue="">
                  <option value="" disabled>{x.consents.pickTemplate}</option>
                  {templates.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
                </select>
              </ActionForm>
            )}
          </Fold>
        )}
      </Section>

      {medical && (
        <Section
          title={<span className="flex items-center gap-2"><FlaskConical className="size-4 text-brand-600" />{x.labs.title}</span>}
          action={can(r, "medical", "write") ? <Link href={`/labs?patient=${patientId}#new`} className="btn-outline px-3 py-1.5 text-xs">{x.labs.new}</Link> : undefined}
        >
          {labs.length === 0 ? (
            <p className="px-5 py-4 text-sm text-muted">{x.labs.empty}</p>
          ) : (
            <ul>
              {labs.map((o) => {
                const late = o.status === "sent" && o.dueOn && o.dueOn < today;
                return (
                  <li key={o.id} className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 first:border-t-0">
                    <div>
                      <p className="font-medium">{o.work}</p>
                      <p className="text-xs text-muted">#{o.number} · {o.labName}{o.dueOn ? ` · ${x.labs.dueOn} ${formatDate(o.dueOn, tz, locale)}` : ""}</p>
                    </div>
                    <Pill status={late ? "overdue" : o.status} label={late ? x.labs.overdue : x.labs.statuses[o.status]} />
                  </li>
                );
              })}
            </ul>
          )}
        </Section>
      )}

      <Section title={<span className="flex items-center gap-2"><FileText className="size-4 text-brand-600" />{x.docs.title}</span>}>
        {visibleDocs.length === 0 ? (
          <p className="px-5 py-4 text-sm text-muted">{x.docs.empty}</p>
        ) : (
          <ul>
            {visibleDocs.map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-3 border-t border-line px-5 py-2.5 first:border-t-0">
                <a href={`/api/patients/${patientId}/documents/${d.id}`} target="_blank" rel="noopener noreferrer" className="min-w-0 hover:text-brand-700">
                  <p className="truncate font-medium">{d.title}</p>
                  <p className="text-xs text-muted">{x.docs.categories[d.category]} · {formatDate(d.at, tz, locale)} · {Math.max(1, Math.round(d.size / 1024))} KB</p>
                </a>
                {can(r, "patient", "delete") && (
                  <form action={deleteDocument}>
                    <input type="hidden" name="id" value={d.id} />
                    <button className="btn-ghost px-2 py-1 text-xs" aria-label={x.common.remove}><Trash2 className="size-3.5" /></button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
        {can(r, "patient", "update") && (
          <Fold label={x.docs.upload}>
            <ActionForm action={uploadDocument} submitLabel={x.docs.upload} pendingLabel="…" errors={x.errors} className="grid grid-cols-2 gap-2">
              <input type="hidden" name="patientId" value={patientId} />
              <select name="category" className="input" defaultValue={medical ? "lab" : "id"}>
                {Object.entries(x.docs.categories)
                  .filter(([k]) => can(r, "medical", "write") || !["lab", "imaging", "report", "referral"].includes(k))
                  .map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <input name="title" className="input" placeholder={x.docs.docTitle} maxLength={160} />
              <label className="col-span-2 text-xs text-muted">
                {x.docs.file}
                <input name="file" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" required className="mt-1 block w-full text-sm" />
              </label>
            </ActionForm>
          </Fold>
        )}
      </Section>

      {ctx.features.has("appointments") && can(r, "appointment", "create") && (
        <Section title={<span className="flex items-center gap-2"><Hourglass className="size-4 text-brand-600" />{x.waitlist.title}</span>}>
          <div className="flex items-center justify-between gap-3 px-5 py-4 text-sm">
            <span className="text-muted">{(waiting[0]?.n ?? 0) > 0 ? x.waitlist.statuses.waiting : x.waitlist.emptyHint}</span>
            <Link href={`/waitlist?patient=${patientId}#add`} className="btn-outline px-3 py-1.5 text-xs">{x.waitlist.add}</Link>
          </div>
        </Section>
      )}
    </div>
  );
}
