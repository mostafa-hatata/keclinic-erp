import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { ArrowRight, FileText } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { KeepForm } from "@/components/care/keep-form";
import { PageHeader, Section } from "@/components/ui/page-header";
import { careDictionaries } from "@/lib/dict-care";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { todayIn } from "@/lib/time";
import { cn, formatDate } from "@/lib/utils";
import { issueDocument } from "@/server/actions/care";
import { listDocuments } from "@/server/care";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Medical documents" };
const KINDS = ["sick_leave", "report", "referral"] as const;

export default async function DocumentsPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ kind?: string }> }) {
  const [ctx, { locale }, { id }, sp] = await Promise.all([requirePermission("medical", "read"), getI18n(), params, searchParams]);
  const d = careDictionaries[locale];
  const [[p], docs] = await Promise.all([
    db.select().from(schema.patient).where(and(eq(schema.patient.id, id), eq(schema.patient.organizationId, ctx.orgId))).limit(1),
    listDocuments(ctx.orgId, id),
  ]);
  if (!p) notFound();
  const kind = (KINDS as readonly string[]).includes(sp.kind ?? "") ? (sp.kind as (typeof KINDS)[number]) : "sick_leave";
  const tz = ctx.settings.timezone;
  const today = todayIn(tz);
  const field = "block space-y-1 text-sm";

  return (
    <div className="space-y-6">
      <PageHeader title={`${d.docs.title} · ${p.fullName}`} icon={FileText}>
        <Link href={`/patients/${id}`} className="btn-outline"><ArrowRight className="size-4 ltr:rotate-180" />{d.back}</Link>
      </PageHeader>

      {can(ctx.role, "medical", "write") && (
        <Section title={d.docs.new}>
          <div className="flex flex-wrap gap-2 border-b border-line px-5 py-3">
            {KINDS.map((k) => (
              <Link key={k} href={`?kind=${k}`} className={cn("badge py-1.5", k === kind ? "bg-brand-600 text-white" : "bg-white ring-1 ring-line")}>{d.docs.kinds[k]}</Link>
            ))}
          </div>
          <KeepForm key={kind} action={issueDocument} submitLabel={d.docs.issue} pendingLabel={d.saving} errors={d.errors} className="grid gap-4 p-5 sm:grid-cols-2">
            <input type="hidden" name="patientId" value={id} />
            <input type="hidden" name="kind" value={kind} />
            {kind === "sick_leave" && (
              <>
                <label className={field}><span className="font-medium">{d.docs.from}</span><input type="date" name="fromDate" required defaultValue={today} className="input" /></label>
                <label className={field}><span className="font-medium">{d.docs.to}</span><input type="date" name="toDate" required defaultValue={today} className="input" /></label>
              </>
            )}
            {kind === "referral" && (
              <label className={cn(field, "sm:col-span-2")}><span className="font-medium">{d.docs.referTo}</span><input name="referTo" required className="input" /></label>
            )}
            <label className={cn(field, "sm:col-span-2")}><span className="font-medium">{d.docs.diagnosis}</span><input name="diagnosis" className="input" /></label>
            <label className={cn(field, "sm:col-span-2")}>
              <span className="font-medium">{d.docs.body}</span>
              <textarea name="body" rows={kind === "report" ? 8 : 3} required={kind === "report"} placeholder={d.docs.bodyHints[kind]} className="input" />
            </label>
          </KeepForm>
        </Section>
      )}

      <Section title={d.docs.title}>
        {docs.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted">{d.none}</p>
        ) : (
          <ul>
            {docs.map((doc) => (
              <li key={doc.id} className="border-t border-line first:border-t-0">
                <Link href={`/patients/${id}/documents/${doc.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-brand-50/40">
                  <span className={cn("text-sm", doc.voidedAt && "text-muted line-through")}>
                    <span className="font-mono text-xs text-muted">#{doc.number}</span> <span className="font-medium">{d.docs.kinds[doc.kind]}</span>
                    {doc.diagnosis && <span className="text-muted"> · {doc.diagnosis}</span>}
                  </span>
                  <span className="shrink-0 text-xs text-muted">{formatDate(doc.createdAt, tz, locale)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
