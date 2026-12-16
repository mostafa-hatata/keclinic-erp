import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { CheckCircle2, FlaskConical } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { PublicShell } from "@/components/public-shell";
import { PublicForm } from "@/components/workflow/public-form";
import { workflowDict } from "@/lib/dict-workflow";
import { getI18n } from "@/lib/i18n";
import { formatNumber } from "@/lib/utils";
import { submitLabResults } from "@/server/actions/workflow";

export const metadata = { title: "Lab results", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export const dynamic = "force-dynamic";

/** The outside lab's page: no account, only the tests of one order, never the patient's phone or record. */
export default async function LabLinkPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ sent?: string }> }) {
  const [{ token }, sp, { t, f, locale }] = await Promise.all([params, searchParams, getI18n()]);
  const w = workflowDict[locale];
  const l = w.labs;
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) notFound();
  const [o] = await db
    .select({ o: schema.labOrder, org: schema.organization.name, patient: schema.patient.fullName })
    .from(schema.labOrder)
    .innerJoin(schema.organization, eq(schema.organization.id, schema.labOrder.organizationId))
    .innerJoin(schema.patient, eq(schema.patient.id, schema.labOrder.patientId))
    .where(eq(schema.labOrder.labToken, token))
    .limit(1);
  if (!o) {
    return (
      <PublicShell clinic="KeClinic" langLabel={t.common.language} footer={f.booking.poweredBy}>
        {sp.sent ? <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-emerald-800"><CheckCircle2 className="size-5 shrink-0" />{l.sent}</p> : <p className="card p-5 text-muted">{l.closed}</p>}
      </PublicShell>
    );
  }
  const items = await db.select().from(schema.labOrderItem).where(eq(schema.labOrderItem.labOrderId, o.o.id)).orderBy(asc(schema.labOrderItem.name));
  // first name and initial only: the lab needs to match the tube, not the record
  const parts = o.patient.trim().split(/\s+/);
  const who = parts.length > 1 ? `${parts[0]} ${parts[1]![0]}.` : parts[0];
  const range = (it: (typeof items)[number]) =>
    it.refText ?? (it.refLow !== null || it.refHigh !== null ? `${it.refLow !== null ? formatNumber(it.refLow, locale) : ""} – ${it.refHigh !== null ? formatNumber(it.refHigh, locale) : ""}` : "");
  return (
    <PublicShell clinic={o.org} langLabel={t.common.language} footer={f.booking.poweredBy}>
      {sp.sent && <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-emerald-800"><CheckCircle2 className="size-5 shrink-0" />{l.sent}</p>}
      <section className="card space-y-4 p-5">
        <h1 className="flex items-center gap-2 text-xl font-bold"><FlaskConical className="size-5 text-brand-600" />{l.labPageTitle}</h1>
        <p className="text-sm text-muted">{l.labPageHint}</p>
        <p className="text-sm">#{o.o.number} · {who}{o.o.sampleCode ? ` · ${l.sampleCode}: ${o.o.sampleCode}` : ""}</p>
        <PublicForm action={submitLabResults} submitLabel={l.send} errors={{ default: l.closed, closed: l.closed }} className="space-y-3">
          <input type="hidden" name="token" value={token} />
          <ul className="divide-y divide-line">
            {items.map((it) => (
              <li key={it.id} className="grid grid-cols-[1fr_120px] items-center gap-3 py-2 text-sm">
                <span>
                  <span className="font-medium">{it.name}</span>
                  <span className="block text-xs text-muted">{[it.unit, range(it)].filter(Boolean).join(" · ")}</span>
                </span>
                <input name={`r:${it.id}`} defaultValue={it.value !== null ? String(Number(it.value)) : (it.valueText ?? "")} className="input" inputMode="decimal" aria-label={it.name} maxLength={60} />
              </li>
            ))}
          </ul>
          <input name="externalRef" className="input" maxLength={60} placeholder={l.externalRef} aria-label={l.externalRef} />
        </PublicForm>
      </section>
    </PublicShell>
  );
}
