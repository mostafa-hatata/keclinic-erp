import { and, desc, eq, sql } from "drizzle-orm";
import { ExternalLink, FormInput } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { EmptyState, PageHeader, Section } from "@/components/ui/page-header";
import { marketingDict } from "@/lib/dict-marketing";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { formatDateTime } from "@/lib/utils";
import { addForm, toggleForm } from "@/server/actions/marketing";
import { publicUrl, requireTool } from "@/server/marketing";
import { CopyLink } from "../../doctor/copy-link";

export const metadata = { title: "Lead forms" };

export default async function FormsPage() {
  const [ctx, { locale }] = await Promise.all([requireTool("mkt_forms"), getI18n()]);
  const d = marketingDict[locale];
  const f = d.forms;
  const [forms, recent] = await Promise.all([
    db.select().from(schema.mktForm).where(eq(schema.mktForm.organizationId, ctx.orgId)).orderBy(desc(schema.mktForm.active), desc(schema.mktForm.createdAt)),
    db
      .select({ id: schema.crmLead.id, name: schema.crmLead.fullName, phone: schema.crmLead.phone, form: sql<string>`${schema.crmLead.utm}->>'form'`, at: schema.crmLead.createdAt })
      .from(schema.crmLead)
      .where(and(eq(schema.crmLead.organizationId, ctx.orgId), sql`${schema.crmLead.utm}->>'form' is not null`))
      .orderBy(desc(schema.crmLead.createdAt))
      .limit(15),
  ]);
  const manage = can(ctx.role, "crm", "manage");
  const names = new Map(forms.map((x) => [x.id, x.name]));

  return (
    <div className="space-y-6">
      <PageHeader title={f.title} subtitle={f.sub} icon={FormInput} />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Section>
            {forms.length === 0 ? (
              <EmptyState icon={FormInput} title={f.empty} />
            ) : (
              <ul className="divide-y divide-line">
                {forms.map((x) => {
                  const url = publicUrl(`/f/${x.id}`);
                  const embed = `<iframe src="${url}?embed=1" style="width:100%;max-width:480px;height:520px;border:0" loading="lazy"></iframe>`;
                  return (
                    <li key={x.id} className={`space-y-3 p-4 ${x.active ? "" : "opacity-60"}`}>
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="size-4 rounded-full" style={{ background: x.color }} />
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold">{x.name}</p>
                          <p className="text-xs text-muted">{x.title}</p>
                        </div>
                        <p className="text-sm"><span className="font-bold tabular-nums">{x.submissions}</span> <span className="text-muted">{f.submissions}</span></p>
                        <a href={url} target="_blank" rel="noopener noreferrer" className="btn-ghost px-2 py-1"><ExternalLink className="size-4" /></a>
                        {manage && (
                          <form action={toggleForm}>
                            <input type="hidden" name="id" value={x.id} />
                            <input type="hidden" name="on" value={String(!x.active)} />
                            <button className="btn-ghost text-xs text-muted">{x.active ? d.hub.stop : d.hub.activate}</button>
                          </form>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <CopyLink url={url} label={f.link} />
                        <CopyLink url={embed} label={f.embed} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>
          <Section title={f.recent}>
            {recent.length === 0 ? (
              <p className="p-5 text-sm text-muted">{d.common.none}</p>
            ) : (
              <table className="data-table">
                <tbody>
                  {recent.map((x) => (
                    <tr key={x.id}>
                      <td><a href={`/crm/leads/${x.id}`} className="font-medium hover:underline">{x.name}</a><p className="text-xs text-muted" dir="ltr">{x.phone}</p></td>
                      <td className="text-sm text-muted">{names.get(x.form) ?? "—"}</td>
                      <td className="text-sm text-muted">{formatDateTime(x.at, ctx.settings.timezone, locale)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Section>
        </div>
        {manage && (
          <section className="card h-fit p-5">
            <h2 className="mb-4 font-semibold">{f.add}</h2>
            <ActionForm action={addForm} submitLabel={d.common.add} pendingLabel="…" errors={d.errors} className="grid gap-3">
              <div>
                <label className="label" htmlFor="name">{f.name}</label>
                <input id="name" name="name" required maxLength={80} className="input" placeholder={f.namePh} />
              </div>
              <div>
                <label className="label" htmlFor="title">{f.formTitle}</label>
                <input id="title" name="title" required maxLength={120} className="input" placeholder={f.formTitlePh} />
              </div>
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="askService" defaultChecked className="size-4 accent-brand-600" />{f.askService}</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="askMessage" defaultChecked className="size-4 accent-brand-600" />{f.askMessage}</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="askEmail" className="size-4 accent-brand-600" />{f.askEmail}</label>
              </div>
              <div>
                <label className="label" htmlFor="thanks">{f.thanks}</label>
                <input id="thanks" name="thanks" maxLength={300} className="input" placeholder={f.defaultThanks} />
              </div>
              <div className="flex items-center gap-3">
                <label className="label mb-0" htmlFor="color">{f.color}</label>
                <input id="color" name="color" type="color" defaultValue="#0f766e" className="h-9 w-14 cursor-pointer rounded border border-line" />
              </div>
            </ActionForm>
          </section>
        )}
      </div>
    </div>
  );
}
