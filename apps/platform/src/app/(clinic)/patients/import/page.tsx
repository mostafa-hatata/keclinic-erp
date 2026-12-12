import Link from "next/link";
import { FileSpreadsheet, FileText, Upload } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { PatientImport } from "@/components/patients/patient-import";
import { patientIoDict } from "@/lib/dict-patient-io";
import { getI18n } from "@/lib/i18n";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Import patients" };

export default async function ImportPatientsPage() {
  const [, { locale }] = await Promise.all([requirePermission("patient", "import"), getI18n()]);
  const d = patientIoDict[locale];
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader title={d.title} subtitle={d.sub} icon={Upload}>
        <Link href="/patients" className="btn-outline">{d.back}</Link>
      </PageHeader>

      <section className="card space-y-3 p-5">
        <h2 className="flex items-center gap-2 font-semibold">
          <span className="grid size-7 place-items-center rounded-full bg-brand-100 text-sm text-brand-800">1</span>
          {d.step1}
        </h2>
        <p className="text-sm text-muted">{d.step1Hint}</p>
        <div className="flex flex-wrap gap-2">
          <a href="/api/patients/template?format=xlsx" className="btn-primary" download>
            <FileSpreadsheet className="size-4" aria-hidden /> {d.templateExcel}
          </a>
          <a href="/api/patients/template?format=csv" className="btn-outline" download>
            <FileText className="size-4" aria-hidden /> {d.templateCsv}
          </a>
        </div>
        <p className="text-xs text-muted">
          {d.fields.fullName} · {d.fields.phone} · {d.fields.email} · {d.fields.gender} · {d.fields.birthDate} · {d.fields.source} · {d.fields.tags} · {d.fields.notes}
        </p>
      </section>

      <PatientImport locale={locale} />
    </div>
  );
}
