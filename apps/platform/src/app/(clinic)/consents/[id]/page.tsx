import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { FileSignature } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { Pill } from "@/components/extra/pill";
import { PrintButton } from "@/components/print-button";
import { PageHeader } from "@/components/ui/page-header";
import { extraDictionaries } from "@/lib/dict-extra";
import { getI18n } from "@/lib/i18n";
import { formatDateTime } from "@/lib/utils";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Consent form" };

/** A signed consent form, ready to print or keep as proof. */
export default async function ConsentView({ params }: { params: Promise<{ id: string }> }) {
  const [ctx, { locale }, { id }] = await Promise.all([requirePermission("patient", "read"), getI18n(), params]);
  const x = extraDictionaries[locale];
  const [row] = await db
    .select({ f: schema.consentForm, patient: schema.patient.fullName, phone: schema.patient.phone })
    .from(schema.consentForm)
    .innerJoin(schema.patient, eq(schema.patient.id, schema.consentForm.patientId))
    .where(and(eq(schema.consentForm.id, id), eq(schema.consentForm.organizationId, ctx.orgId)));
  if (!row) notFound();
  const { f } = row;
  const tz = ctx.settings.timezone;
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={f.title} icon={FileSignature} subtitle={ctx.clinicName}>
        <Pill status={f.status} label={x.consents.statuses[f.status]} />
        <PrintButton label={x.common.print} />
      </PageHeader>
      <section className="card space-y-5 p-6">
        <p className="text-sm">
          {x.common.patient}: <Link href={`/patients/${f.patientId}`} className="font-semibold hover:text-brand-700">{row.patient}</Link> · <span dir="ltr">{row.phone}</span>
        </p>
        <div className="whitespace-pre-line text-[15px] leading-7">{f.body}</div>
        {f.status === "signed" && (
          <div className="flex flex-wrap items-end justify-between gap-4 border-t border-dashed border-line pt-5">
            <div className="text-sm">
              <p className="font-semibold">{x.consents.signedBy(f.signerName ?? "")}</p>
              <p className="text-muted">{x.consents.signedAt}: {formatDateTime(f.signedAt!, tz, locale)} · {x.consents.via[f.signedVia ?? "link"]}</p>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {f.signature && <img src={f.signature} alt={f.signerName ?? ""} className="h-24 rounded-lg border border-line bg-white p-1" />}
          </div>
        )}
      </section>
    </div>
  );
}
