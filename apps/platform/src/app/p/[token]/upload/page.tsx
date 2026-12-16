import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { CheckCircle2, FileUp } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { PublicShell } from "@/components/public-shell";
import { PublicForm } from "@/components/workflow/public-form";
import { workflowDict } from "@/lib/dict-workflow";
import { getI18n } from "@/lib/i18n";
import { formatDate } from "@/lib/utils";
import { portalUpload } from "@/server/actions/workflow";
import { securityFor } from "@/server/workflow";

export const metadata = { title: "Upload papers", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export const dynamic = "force-dynamic";

export default async function PortalUploadPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ done?: string }> }) {
  const [{ token }, sp, { t, f, locale }] = await Promise.all([params, searchParams, getI18n()]);
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) notFound();
  const [p] = await db.select({ id: schema.patient.id, orgId: schema.patient.organizationId }).from(schema.patient).where(eq(schema.patient.portalToken, token)).limit(1);
  if (!p) notFound();
  const [org] = await db
    .select({ name: schema.organization.name, settings: schema.clinicSettings })
    .from(schema.organization)
    .innerJoin(schema.clinicSettings, eq(schema.clinicSettings.organizationId, schema.organization.id))
    .where(eq(schema.organization.id, p.orgId))
    .limit(1);
  if (!org || org.settings.plan === "suspended") notFound();
  const w = workflowDict[locale];
  const u = w.uploads;
  const on = (await securityFor(p.orgId)).patientUploads;
  const mine = await db
    .select({ id: schema.patientDocument.id, title: schema.patientDocument.title, category: schema.patientDocument.category, at: schema.patientDocument.createdAt })
    .from(schema.patientDocument)
    .where(and(eq(schema.patientDocument.patientId, p.id), eq(schema.patientDocument.source, "patient")))
    .orderBy(desc(schema.patientDocument.createdAt))
    .limit(20);

  return (
    <PublicShell clinic={org.name} langLabel={t.common.language} footer={f.booking.poweredBy}>
      {sp.done && <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-emerald-800"><CheckCircle2 className="size-5 shrink-0" />{u.done}</p>}
      <section className="card space-y-4 p-5">
        <h1 className="flex items-center gap-2 text-xl font-bold"><FileUp className="size-5 text-brand-600" />{u.portalTitle}</h1>
        {on ? (
          <>
            <p className="text-sm text-muted">{u.portalHint}</p>
            <PublicForm action={portalUpload} submitLabel={u.upload} errors={w.errors} className="space-y-3">
              <input type="hidden" name="token" value={token} />
              <label className="block space-y-1 text-sm">
                <span className="font-medium">{u.what}</span>
                <select name="category" className="input" defaultValue="lab">
                  {(["lab", "imaging", "report", "referral", "insurance", "other"] as const).map((k) => <option key={k} value={k}>{u.categories[k]}</option>)}
                </select>
              </label>
              <input name="title" maxLength={160} className="input" placeholder={u.what} aria-label={u.what} />
              <label className="block space-y-1 text-sm">
                <span className="font-medium">{u.file}</span>
                <input type="file" name="file" required accept="application/pdf,image/jpeg,image/png,image/webp,image/heic" className="block w-full text-sm" />
              </label>
            </PublicForm>
          </>
        ) : (
          <p className="text-sm text-muted">{w.errors.uploads_off}</p>
        )}
      </section>
      {mine.length > 0 && (
        <section className="card p-5">
          <ul className="divide-y divide-line text-sm">
            {mine.map((d) => (
              <li key={d.id} className="flex justify-between gap-3 py-2"><span>{d.title}</span><span className="text-muted">{u.categories[d.category as keyof typeof u.categories] ?? d.category} · {formatDate(d.at, org.settings.timezone, locale)}</span></li>
            ))}
          </ul>
        </section>
      )}
      <p className="text-center text-sm"><Link href={`/p/${token}`} className="text-brand-700 hover:underline">← {org.name}</Link></p>
    </PublicShell>
  );
}
