import { notFound } from "next/navigation";
import { and, asc, eq, ne } from "drizzle-orm";
import { FileSignature, ShieldCheck } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { PublicShell } from "@/components/public-shell";
import { SignForm } from "@/components/extra/sign-form";
import { extraDictionaries } from "@/lib/dict-extra";
import { getI18n } from "@/lib/i18n";
import { formatDate, formatDateTime, formatMoney } from "@/lib/utils";
import { signDocument } from "@/server/actions/extra";

export const metadata = { title: "Sign", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export const dynamic = "force-dynamic";

async function clinicOf(orgId: string) {
  const [org] = await db
    .select({ name: schema.organization.name, settings: schema.clinicSettings })
    .from(schema.organization)
    .innerJoin(schema.clinicSettings, eq(schema.clinicSettings.organizationId, schema.organization.id))
    .where(eq(schema.organization.id, orgId))
    .limit(1);
  return org && org.settings.plan !== "suspended" ? org : null;
}

/** The patient's signing page for a consent form or a treatment plan. The long random token is the only key. */
export default async function SignPage({ params }: { params: Promise<{ token: string }> }) {
  const [{ token }, { t, f, locale }] = await Promise.all([params, getI18n()]);
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) notFound();
  const x = extraDictionaries[locale];
  const s = x.sign;
  const labels = { name: s.name, draw: s.draw, clear: s.clear, agree: s.agree, submit: s.submit, decline: s.decline, declineReason: s.declineReason, done: s.done, declined: s.declined };

  const [cf] = await db
    .select({ f: schema.consentForm, patient: schema.patient.fullName })
    .from(schema.consentForm)
    .innerJoin(schema.patient, eq(schema.patient.id, schema.consentForm.patientId))
    .where(eq(schema.consentForm.token, token))
    .limit(1);
  if (cf) {
    const org = await clinicOf(cf.f.organizationId);
    if (!org) notFound();
    return (
      <PublicShell clinic={org.name} langLabel={t.common.language} footer={f.booking.poweredBy}>
        <section className="card space-y-4 p-5">
          <p className="flex items-center gap-2 text-sm font-medium text-brand-700"><FileSignature className="size-4" />{s.consentTitle}</p>
          <h1 className="text-xl font-bold">{cf.f.title}</h1>
          <p className="text-sm text-muted">{s.read}</p>
          <div className="whitespace-pre-line rounded-xl bg-zinc-50 p-4 text-[15px] leading-7">{cf.f.body}</div>
          {cf.f.status === "pending" ? (
            <SignForm action={signDocument} token={token} defaultName={cf.patient} l={labels} errors={x.errors} />
          ) : cf.f.status === "signed" ? (
            <p className="rounded-xl bg-emerald-50 p-4 text-emerald-800">{s.alreadySigned} · {formatDateTime(cf.f.signedAt!, org.settings.timezone, locale)}</p>
          ) : (
            <p className="rounded-xl bg-zinc-100 p-4 text-zinc-700">{s.closed}</p>
          )}
        </section>
        <p className="flex items-center justify-center gap-1.5 text-xs text-muted"><ShieldCheck className="size-3.5" />{s.keepPrivate}</p>
      </PublicShell>
    );
  }

  const [plan] = await db
    .select({ p: schema.treatmentPlan, patient: schema.patient.fullName })
    .from(schema.treatmentPlan)
    .innerJoin(schema.patient, eq(schema.patient.id, schema.treatmentPlan.patientId))
    .where(eq(schema.treatmentPlan.token, token))
    .limit(1);
  if (!plan) notFound();
  const org = await clinicOf(plan.p.organizationId);
  if (!org) notFound();
  const items = await db
    .select()
    .from(schema.treatmentPlanItem)
    .where(and(eq(schema.treatmentPlanItem.planId, plan.p.id), ne(schema.treatmentPlanItem.status, "cancelled")))
    .orderBy(asc(schema.treatmentPlanItem.phase), asc(schema.treatmentPlanItem.position));
  const cur = org.settings.currency;
  const sub = items.reduce((sum, i) => sum + Number(i.unitPrice) * i.quantity, 0);
  const total = Math.max(0, sub - Number(plan.p.discount));
  const phases = [...new Set(items.map((i) => i.phase))];
  const open = plan.p.status === "proposed" || plan.p.status === "draft";

  return (
    <PublicShell clinic={org.name} langLabel={t.common.language} footer={f.booking.poweredBy}>
      <section className="card space-y-4 p-5">
        <p className="flex items-center gap-2 text-sm font-medium text-brand-700"><FileSignature className="size-4" />{s.planTitle}</p>
        <h1 className="text-xl font-bold">{plan.p.title}</h1>
        {plan.p.notes && <p className="whitespace-pre-line text-sm text-muted">{plan.p.notes}</p>}
        <div className="space-y-3">
          {phases.map((ph) => (
            <div key={ph}>
              {phases.length > 1 && <p className="mb-1 text-xs font-semibold text-muted">{s.phase(ph)}</p>}
              <ul className="divide-y divide-line rounded-xl border border-line">
                {items.filter((i) => i.phase === ph).map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                    <span>{i.description}{i.area ? <span className="text-muted"> · {i.area}</span> : null}{i.quantity > 1 ? <span className="text-muted"> × {i.quantity}</span> : null}</span>
                    <span className="tabular-nums">{formatMoney(Number(i.unitPrice) * i.quantity, cur, locale)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between rounded-xl bg-brand-50 p-4">
          <span className="font-semibold">{s.total}</span>
          <span className="text-xl font-bold tabular-nums text-brand-800">
            {Number(plan.p.discount) > 0 && <span className="me-2 text-sm font-normal text-muted line-through">{formatMoney(sub, cur, locale)}</span>}
            {formatMoney(total, cur, locale)}
          </span>
        </div>
        {plan.p.validUntil && <p className="text-xs text-muted">{s.validUntil} {formatDate(plan.p.validUntil, org.settings.timezone, locale)}</p>}
        {open ? (
          <SignForm action={signDocument} token={token} defaultName={plan.patient} canDecline l={{ ...labels, submit: s.accept }} errors={x.errors} />
        ) : (
          <p className="rounded-xl bg-zinc-100 p-4 text-zinc-700">{plan.p.status === "accepted" ? s.alreadySigned : s.closed}</p>
        )}
      </section>
      <p className="flex items-center justify-center gap-1.5 text-xs text-muted"><ShieldCheck className="size-3.5" />{s.keepPrivate}</p>
    </PublicShell>
  );
}
