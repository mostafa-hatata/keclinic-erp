import { intlTag, pick } from "@/lib/locale";
import { FolderLock, ShieldAlert } from "lucide-react";
import { EmptyState, PageHeader, Section } from "@/components/ui/page-header";
import { freelanceDict } from "@/lib/dict-freelance";
import { getI18n } from "@/lib/i18n";
import { openSharedRecord, requireDoctorHub } from "@/server/doctor";

export const metadata = { title: "Shared record", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function SharedRecordPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ ctx }, { locale }, { id }] = await Promise.all([requireDoctorHub(), getI18n(), params]);
  const d = freelanceDict[locale].shared;
  const rec = await openSharedRecord(ctx.user.id, id);
  if (!rec) {
    return (
      <Section>
        <EmptyState icon={ShieldAlert} title={d.expired} />
      </Section>
    );
  }
  const date = (x: Date) => new Intl.DateTimeFormat(intlTag(locale), { dateStyle: "medium" }).format(x);
  const p = rec.profile;
  const chips = (label: string, items: string[] | undefined) =>
    items && items.length > 0 ? (
      <div>
        <p className="mb-1 text-xs font-semibold text-muted">{label}</p>
        <div className="flex flex-wrap gap-1.5">{items.map((x) => <span key={x} className="badge bg-red-50 text-red-800">{x}</span>)}</div>
      </div>
    ) : null;
  return (
    <div className="space-y-6">
      <PageHeader title={rec.patient.fullName} subtitle={`${d.from} ${rec.clinic} · ${d.until} ${date(rec.share.expiresAt)}`} icon={FolderLock} />
      <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">{d.readOnly}</p>
      {p && (
        <Section>
          <div className="grid gap-4 p-5 sm:grid-cols-3">
            {chips(pick(locale, { ar: "حساسية", en: "Allergies", ru: "Аллергии", de: "Allergien" }), p.allergies)}
            {chips(pick(locale, { ar: "أمراض مزمنة", en: "Conditions", ru: "Хронические заболевания", de: "Vorerkrankungen" }), p.conditions)}
            {chips(pick(locale, { ar: "أدوية", en: "Medications", ru: "Лекарства", de: "Medikamente" }), p.medications)}
            {p.notes && <p className="text-sm sm:col-span-3">{p.notes}</p>}
          </div>
        </Section>
      )}
      <Section>
        <ul className="divide-y divide-line">
          {rec.entries.map(({ e, provider }) => (
            <li key={e.id} className="px-5 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium">{e.title}</span>
                <span className="text-xs text-muted">{date(e.occurredAt)}{provider ? ` · ${provider}` : ""}</span>
              </div>
              <p className="text-xs text-muted">{e.specialty} · {e.kind}</p>
              {e.notes && <p className="mt-1 whitespace-pre-line text-sm">{e.notes}</p>}
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
