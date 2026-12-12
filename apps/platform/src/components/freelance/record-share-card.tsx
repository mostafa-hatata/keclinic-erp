import { intlTag } from "@/lib/locale";
import { Share2 } from "lucide-react";
import { ActionForm } from "@/components/action-form";
import { Section } from "@/components/ui/page-header";
import { freelanceDict } from "@/lib/dict-freelance";
import { SHARE_DAYS } from "@/lib/freelance";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { grantRecordShare, revokeRecordShare } from "@/server/actions/freelance";
import { listPatientShares } from "@/server/doctor";
import type { ClinicContext } from "@/server/tenant";

/** Clinic side: share this patient's medical record (read only) with a doctor, with the patient's consent. */
export async function RecordShareCard({ ctx, patientId }: { ctx: ClinicContext; patientId: string }) {
  const { t, m, f, locale } = await getI18n();
  const d = freelanceDict[locale].share;
  const errors = { ...m.errors, ...f.errors, ...freelanceDict[locale].errors };
  const shares = await listPatientShares(patientId);
  const write = can(ctx.role, "medical", "write");
  const date = (x: Date) => new Intl.DateTimeFormat(intlTag(locale), { dateStyle: "medium" }).format(x);
  return (
    <Section title={<span className="flex items-center gap-2"><Share2 className="size-4 text-brand-600" />{d.title}</span>}>
      <div className="space-y-4 p-5">
        <p className="text-sm text-muted">{d.hint}</p>
        {shares.length === 0 ? (
          <p className="text-sm text-muted">{d.none}</p>
        ) : (
          <ul className="divide-y divide-line rounded-xl border border-line">
            {shares.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <span>
                  <span className="font-medium">{s.doctor}</span> <span className="text-xs text-muted" dir="ltr">{s.email}</span>
                  <span className="block text-xs text-muted">{d.consents[s.consent]} · {date(s.expiresAt)}</span>
                </span>
                {write && (
                  <form action={revokeRecordShare}>
                    <input type="hidden" name="id" value={s.id} />
                    <button className="btn-ghost text-xs text-red-700">{d.revoke}</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
        {write && (
          <details className="rounded-xl border border-line p-3">
            <summary className="cursor-pointer text-sm font-medium">{d.grant}</summary>
            <ActionForm action={grantRecordShare} submitLabel={d.grant} pendingLabel={t.common.loading} errors={errors} className="mt-3 grid gap-3 sm:grid-cols-2">
              <input type="hidden" name="patientId" value={patientId} />
              <div><label className="label">{d.email}</label><input name="email" type="email" className="input" dir="ltr" required maxLength={120} /></div>
              <div>
                <label className="label">{d.days}</label>
                <select name="days" className="input" defaultValue="30">
                  {SHARE_DAYS.map((n) => <option key={n} value={n}>{d.daysOpt(n)}</option>)}
                </select>
              </div>
              <div>
                <label className="label">{d.consent}</label>
                <select name="consentMethod" className="input" defaultValue="signed_form">
                  {(["signed_form", "verbal_witnessed", "patient_request"] as const).map((k) => <option key={k} value={k}>{d.consents[k]}</option>)}
                </select>
              </div>
              <div><label className="label">{d.note}</label><input name="consentNote" className="input" maxLength={300} /></div>
              <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="confirm" required />{d.confirm}</label>
            </ActionForm>
          </details>
        )}
      </div>
    </Section>
  );
}
