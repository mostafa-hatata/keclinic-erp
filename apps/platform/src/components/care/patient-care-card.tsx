import Link from "next/link";
import { and, desc, eq, isNull } from "drizzle-orm";
import { ClipboardCheck, FileText, Pill, Tags } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { Section } from "@/components/ui/page-header";
import { careDictionaries } from "@/lib/dict-care";
import type { Locale } from "@/lib/dictionaries";
import { can } from "@/lib/permissions";
import { formatDateTime } from "@/lib/utils";
import { reviewIntake, savePatientFlags } from "@/server/actions/care";
import type { ClinicContext } from "@/server/tenant";

/** Patient page: front-desk alert and tags, the patient's pre-visit forms, and shortcuts to prescriptions and documents. */
export async function PatientCareCard({ ctx, patient, locale }: { ctx: ClinicContext; patient: { id: string; tags: string[]; alert: string | null }; locale: Locale }) {
  const d = careDictionaries[locale];
  const medical = can(ctx.role, "medical", "read");
  const write = can(ctx.role, "medical", "write");
  const forms = medical
    ? await db
        .select()
        .from(schema.intakeForm)
        .where(and(eq(schema.intakeForm.patientId, patient.id), eq(schema.intakeForm.organizationId, ctx.orgId), isNull(schema.intakeForm.reviewedAt)))
        .orderBy(desc(schema.intakeForm.submittedAt))
        .limit(3)
    : [];
  const tz = ctx.settings.timezone;
  const list = (label: string, items: string[]) => items.length > 0 && <p><span className="text-muted">{label}: </span>{items.join("، ")}</p>;

  return (
    <div className="space-y-6">
      {forms.map((f) => (
        <section key={f.id} className="card overflow-hidden border-sky-200">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-sky-50/60 px-5 py-3">
            <h2 className="flex items-center gap-2 font-semibold"><ClipboardCheck className="size-4.5 text-sky-700" />{d.intake.newOne}</h2>
            <span className="text-xs text-muted">{d.intake.sentOn} {formatDateTime(f.submittedAt, tz, locale)}</span>
          </div>
          <div className="space-y-1.5 p-5 text-sm">
            {f.complaint && <p className="font-medium">{f.complaint}</p>}
            {list(d.intake.allergies, f.allergies)}
            {list(d.intake.conditions, f.conditions)}
            {list(d.intake.medications, f.medications)}
            {f.pregnant && <p className="font-medium text-pink-700">{d.intake.pregnant}</p>}
            {f.smoker && <p className="text-muted">{d.intake.smoker}</p>}
            {f.notes && <p className="whitespace-pre-line text-muted">{f.notes}</p>}
            {write && (
              <form action={reviewIntake} className="flex flex-wrap items-center gap-3 pt-2">
                <input type="hidden" name="id" value={f.id} />
                <button className="btn-primary py-1.5 text-sm">{d.intake.review}</button>
                <span className="text-xs text-muted">{d.intake.reviewHint}</span>
              </form>
            )}
          </div>
        </section>
      ))}

      <div className="grid gap-6 lg:grid-cols-2">
        {can(ctx.role, "patient", "update") && (
          <Section title={<span className="flex items-center gap-2"><Tags className="size-4.5 text-brand-600" />{d.flags.title}</span>}>
            <ActionForm action={savePatientFlags} submitLabel={d.save} pendingLabel={d.saving} errors={d.errors} className="space-y-3 p-5">
              <input type="hidden" name="patientId" value={patient.id} />
              <label className="block space-y-1 text-sm">
                <span className="font-medium">{d.flags.alert}</span>
                <input name="alert" defaultValue={patient.alert ?? ""} placeholder={d.flags.alertHint} maxLength={200} className="input" />
              </label>
              <label className="block space-y-1 text-sm">
                <span className="font-medium">{d.flags.tags}</span>
                <input name="tags" defaultValue={patient.tags.filter((t) => !d.flags.presets.includes(t)).join(", ")} placeholder={d.flags.tagsHint} className="input" />
              </label>
              <div className="flex flex-wrap gap-1.5">
                {d.flags.presets.map((t) => (
                  <label key={t} className="badge cursor-pointer gap-1.5 bg-white py-1 ring-1 ring-line has-[:checked]:bg-brand-600 has-[:checked]:text-white">
                    <input type="checkbox" name="preset" value={t} defaultChecked={patient.tags.includes(t)} className="sr-only" />{t}
                  </label>
                ))}
              </div>
            </ActionForm>
          </Section>
        )}
        {medical && (
          <Section title={<span className="flex items-center gap-2"><Pill className="size-4.5 text-emerald-600" />{d.rx.title} · {d.docs.title}</span>}>
            <div className="flex flex-wrap gap-2 p-5">
              {write && <Link href={`/patients/${patient.id}/rx`} className="btn-primary"><Pill className="size-4" />{d.rx.new}</Link>}
              <Link href={`/patients/${patient.id}/documents`} className="btn-outline"><FileText className="size-4" />{d.docs.title}</Link>
            </div>
          </Section>
        )}
      </div>
    </div>
  );
}
