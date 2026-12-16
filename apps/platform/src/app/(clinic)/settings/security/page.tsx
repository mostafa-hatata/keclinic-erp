import Link from "next/link";
import { and, desc, eq, inArray } from "drizzle-orm";
import { ShieldCheck } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { PageHeader, Section } from "@/components/ui/page-header";
import { workflowDict } from "@/lib/dict-workflow";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { formatDateTime } from "@/lib/utils";
import { saveSecurity } from "@/server/actions/workflow";
import { requirePermission } from "@/server/tenant";
import { securityFor } from "@/server/workflow";

export const metadata = { title: "Security & privacy" };

export default async function SecurityPage() {
  const [ctx, { locale }] = await Promise.all([requirePermission("settings", "update"), getI18n()]);
  const w = workflowDict[locale];
  const s = w.security;
  const [cfg, recent] = await Promise.all([
    securityFor(ctx.orgId),
    db
      .select({ at: schema.auditLog.createdAt, action: schema.auditLog.action, who: schema.user.name, entity: schema.auditLog.entity })
      .from(schema.auditLog)
      .leftJoin(schema.user, eq(schema.user.id, schema.auditLog.userId))
      .where(and(eq(schema.auditLog.organizationId, ctx.orgId), inArray(schema.auditLog.action, ["patient.viewed", "report.exported", "patients.exported", "settings.security", "document.uploaded_by_patient", "lab.results_from_lab"])))
      .orderBy(desc(schema.auditLog.createdAt))
      .limit(25),
  ]);
  const manage = can(ctx.role, "team", "manage");
  return (
    <div className="space-y-6">
      <PageHeader title={s.title} subtitle={s.subtitle} icon={ShieldCheck} />
      <p className="text-sm"><Link href="/settings" className="text-brand-700 hover:underline">← {w.nav.security}</Link></p>
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title={s.title}>
          <ActionForm action={saveSecurity} submitLabel={w.save} pendingLabel={w.saving} success={w.saved} errors={w.errors} className="grid gap-4 p-5">
            <label className="block space-y-1 text-sm">
              <span className="font-medium">{s.idle}</span>
              <input name="idleMinutes" type="number" min={0} max={720} defaultValue={cfg.idleMinutes} className="input max-w-32" disabled={!manage} />
              <span className="block text-xs text-muted">{s.idleNever}</span>
            </label>
            {([["logRecordViews", s.logViews, cfg.logRecordViews], ["exportReason", s.exportReason, cfg.exportReason], ["patientUploads", s.patientUploads, cfg.patientUploads]] as const).map(([k, label, on]) => (
              <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" name={k} value="1" defaultChecked={on} disabled={!manage} />{label}</label>
            ))}
          </ActionForm>
        </Section>
        <Section title={s.safeguards}>
          <div className="space-y-3 p-5 text-sm">
            <ul className="list-disc space-y-1.5 ps-5">{s.list.map((x) => <li key={x}>{x}</li>)}</ul>
            <p className="rounded-lg bg-amber-50 p-3 text-amber-900">{s.certNote}</p>
          </div>
        </Section>
      </div>
      <Section title={w.nav.security}>
        <ul className="divide-y divide-line text-sm">
          {recent.length === 0 && <li className="p-5 text-muted">{w.none}</li>}
          {recent.map((r, i) => (
            <li key={i} className="flex flex-wrap justify-between gap-2 px-5 py-2">
              <span>{r.who ?? "—"} · <span className="font-mono text-xs">{r.action}</span></span>
              <span className="text-xs text-muted">{formatDateTime(r.at, ctx.settings.timezone, locale)}</span>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
