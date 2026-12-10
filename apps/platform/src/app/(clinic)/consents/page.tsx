import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { FileSignature, Sparkles } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { Pill } from "@/components/extra/pill";
import { EmptyState, PageHeader, Section } from "@/components/ui/page-header";
import { extraDictionaries } from "@/lib/dict-extra";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { formatDate } from "@/lib/utils";
import { addConsentTemplate, addDefaultConsentTemplates, updateConsentTemplate } from "@/server/actions/extra";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Consent forms" };

export default async function ConsentsPage() {
  const [ctx, { locale }] = await Promise.all([requirePermission("patient", "read"), getI18n()]);
  const x = extraDictionaries[locale];
  const c = x.consents;
  const tz = ctx.settings.timezone;
  const [templates, recent] = await Promise.all([
    db.select().from(schema.consentTemplate).where(eq(schema.consentTemplate.organizationId, ctx.orgId)).orderBy(desc(schema.consentTemplate.active), schema.consentTemplate.title),
    db
      .select({ f: schema.consentForm, patient: schema.patient.fullName })
      .from(schema.consentForm)
      .innerJoin(schema.patient, eq(schema.patient.id, schema.consentForm.patientId))
      .where(and(eq(schema.consentForm.organizationId, ctx.orgId)))
      .orderBy(desc(schema.consentForm.createdAt))
      .limit(50),
  ]);
  const manage = can(ctx.role, "settings", "update");

  return (
    <div className="space-y-6">
      <PageHeader title={c.title} subtitle={c.subtitle} icon={FileSignature}>
        {manage && (
          <form action={addDefaultConsentTemplates}>
            <button className="btn-outline"><Sparkles className="size-4" />{c.addDefaults}</button>
          </form>
        )}
      </PageHeader>
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Section title={c.templates}>
            {templates.length === 0 ? (
              <EmptyState icon={FileSignature} title={c.empty} hint={c.defaultsHint}>
                {manage && (
                  <form action={addDefaultConsentTemplates}>
                    <button className="btn-primary"><Sparkles className="size-4" />{c.addDefaults}</button>
                  </form>
                )}
              </EmptyState>
            ) : (
              <ul>
                {templates.map((tpl) => (
                  <li key={tpl.id} className="border-t border-line first:border-t-0">
                    <details>
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 hover:bg-brand-50/40">
                        <span className="font-medium">{tpl.title}</span>
                        <Pill status={tpl.active ? "done" : "removed"} label={tpl.active ? c.active : c.off} />
                      </summary>
                      <div className="px-5 pb-4">
                        {manage ? (
                          <ActionForm action={updateConsentTemplate} submitLabel={x.common.save} pendingLabel="…" errors={x.errors} className="grid gap-2">
                            <input type="hidden" name="id" value={tpl.id} />
                            <input name="title" className="input" defaultValue={tpl.title} required minLength={2} maxLength={160} />
                            <textarea name="body" className="input min-h-48" defaultValue={tpl.body} required minLength={20} maxLength={20000} />
                            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={tpl.active} />{c.active}</label>
                          </ActionForm>
                        ) : (
                          <p className="whitespace-pre-line text-sm">{tpl.body}</p>
                        )}
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title={c.recent}>
            {recent.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted">{x.common.none}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr><th>{x.common.patient}</th><th>{c.templateTitle}</th><th>{x.common.date}</th><th>{x.common.status}</th></tr>
                  </thead>
                  <tbody>
                    {recent.map(({ f, patient }) => (
                      <tr key={f.id}>
                        <td><Link href={`/patients/${f.patientId}`} className="font-medium hover:text-brand-700">{patient}</Link></td>
                        <td>{f.status === "signed" ? <Link href={`/consents/${f.id}`} className="hover:text-brand-700">{f.title}</Link> : f.title}</td>
                        <td className="text-muted">{formatDate(f.signedAt ?? f.createdAt, tz, locale)}</td>
                        <td><Pill status={f.status} label={c.statuses[f.status]} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
        </div>
        {manage && (
          <section className="card h-fit p-5">
            <h2 className="mb-4 font-semibold">{c.addTemplate}</h2>
            <ActionForm action={addConsentTemplate} submitLabel={x.common.save} pendingLabel="…" errors={x.errors} className="grid gap-3">
              <div>
                <label className="label" htmlFor="title">{c.templateTitle}</label>
                <input id="title" name="title" className="input" required minLength={2} maxLength={160} />
              </div>
              <div>
                <label className="label" htmlFor="body">{c.body}</label>
                <textarea id="body" name="body" className="input min-h-56" required minLength={20} maxLength={20000} />
              </div>
            </ActionForm>
          </section>
        )}
      </div>
    </div>
  );
}
