import Link from "next/link";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { Download, Search, Upload, Users } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { patientIoDict } from "@/lib/dict-patient-io";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { createPatient } from "@/server/actions/clinic";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Patients" };

export default async function PatientsPage({ searchParams }: { searchParams: Promise<{ q?: string; new?: string }> }) {
  const [ctx, { t, locale }, { q, new: openNew }] = await Promise.all([requirePermission("patient", "read"), getI18n(), searchParams]);
  const term = (q ?? "").trim().slice(0, 60);
  const like = `%${term.replace(/[%_\\]/g, "\\$&")}%`;
  const rows = await db
    .select()
    .from(schema.patient)
    .where(
      and(
        eq(schema.patient.organizationId, ctx.orgId),
        term ? or(ilike(schema.patient.fullName, like), ilike(schema.patient.phone, like)) : undefined,
      ),
    )
    .orderBy(desc(schema.patient.createdAt))
    .limit(100);
  const p = t.patients;
  const io = patientIoDict[locale];

  return (
    <div className="space-y-6">
      <PageHeader title={p.title} icon={Users} subtitle={`${rows.length}${rows.length === 100 ? "+" : ""}`}>
        {can(ctx.role, "patient", "import") && (
          <Link href="/patients/import" className="btn-outline"><Upload className="size-4" aria-hidden /> {io.import}</Link>
        )}
        {can(ctx.role, "patient", "export") && (
          <details className="relative">
            <summary className="btn-outline cursor-pointer list-none"><Download className="size-4" aria-hidden /> {io.export}</summary>
            <div className="absolute end-0 z-20 mt-1 w-44 overflow-hidden rounded-xl bg-surface shadow-lg ring-1 ring-line">
              <a href="/api/patients/export?format=xlsx" className="block px-4 py-2 text-sm hover:bg-black/5" download>{io.exportExcel}</a>
              <a href="/api/patients/export?format=csv" className="block px-4 py-2 text-sm hover:bg-black/5" download>{io.exportCsv}</a>
            </div>
          </details>
        )}
      </PageHeader>

      {can(ctx.role, "patient", "create") && (
        <details className="card p-5 [&[open]>summary]:mb-4" open={(rows.length === 0 && !term) || !!openNew}>
          <summary className="cursor-pointer font-semibold text-brand-700">+ {p.add}</summary>
          <ActionForm
            action={createPatient}
            submitLabel={t.common.save}
            pendingLabel={t.common.loading}
            errors={{ duplicatePhone: p.duplicatePhone, default: t.common.error }}
            className="grid gap-4 sm:grid-cols-2"
          >
            <div><label className="label" htmlFor="fullName">{p.name}</label><input className="input" id="fullName" name="fullName" required minLength={2} maxLength={120} /></div>
            <div><label className="label" htmlFor="phone">{p.phone}</label><input className="input" id="phone" name="phone" required dir="ltr" inputMode="tel" maxLength={20} /></div>
            <div>
              <label className="label" htmlFor="gender">{p.gender}</label>
              <select className="input" id="gender" name="gender" defaultValue="">
                <option value="">-</option>
                <option value="female">{p.female}</option>
                <option value="male">{p.male}</option>
              </select>
            </div>
            <div><label className="label" htmlFor="birthDate">{p.birthDate}</label><input className="input" id="birthDate" name="birthDate" type="date" /></div>
            <div><label className="label" htmlFor="source">{p.source}</label><input className="input" id="source" name="source" maxLength={60} list="sources" /><datalist id="sources">{["instagram", "facebook", "tiktok", "google", "snapchat", "referral", "walk_in", "whatsapp"].map((x) => <option key={x} value={x} />)}</datalist></div>
            <div><label className="label" htmlFor="notes">{p.notes}</label><input className="input" id="notes" name="notes" maxLength={2000} /></div>
          </ActionForm>
        </details>
      )}

      <div className="card overflow-hidden">
        <form className="flex items-center gap-2 border-b border-line p-3">
          <Search className="ms-2 size-4 text-muted" aria-hidden />
          <input name="q" defaultValue={term} placeholder={p.searchPlaceholder} className="flex-1 bg-transparent py-1.5 text-sm outline-none" />
        </form>
        {rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted">
            <p>{p.empty}</p>
            {!term && can(ctx.role, "patient", "import") && (
              <Link href="/patients/import" className="mt-2 inline-block font-medium text-brand-700 hover:underline">{io.title}</Link>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>{p.name}</th><th>{p.phone}</th><th>{p.gender}</th><th>{p.source}</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="font-medium"><Link href={`/patients/${r.id}`} className="hover:text-brand-700 hover:underline">{r.fullName}</Link></td>
                    <td dir="ltr" className="text-end tabular-nums rtl:text-end ltr:text-start">{r.phone}</td>
                    <td>{r.gender ? p[r.gender] : "-"}</td>
                    <td className="text-muted">{r.source ?? "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
