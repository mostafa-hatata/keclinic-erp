import { and, asc, eq } from "drizzle-orm";
import { RotateCcw, Zap } from "lucide-react";
import { db, getCrmSettings, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { PageHeader, Section } from "@/components/ui/page-header";
import { cn } from "@/lib/utils";
import { createRuleAction, saveCrmSettingsAction, updateRuleAction } from "@/server/actions/crm";
import { getCrm, specialtyName } from "@/server/crm";
import { lookupServices } from "@/server/lookups";

export const metadata = { title: "Recall rules" };

export default async function RulesPage() {
  const { ctx, c, t, locale, manage } = await getCrm();
  const r = c.rules;
  const a = c.automation;
  const [rules, services, settings, [wa]] = await Promise.all([
    db
      .select({ rule: schema.crmRecallRule, serviceAr: schema.service.nameAr, serviceEn: schema.service.nameEn })
      .from(schema.crmRecallRule)
      .leftJoin(schema.service, eq(schema.service.id, schema.crmRecallRule.serviceId))
      .where(eq(schema.crmRecallRule.organizationId, ctx.orgId))
      .orderBy(asc(schema.crmRecallRule.specialty), asc(schema.crmRecallRule.intervalDays)),
    lookupServices(ctx.orgId, locale),
    getCrmSettings(db, ctx.orgId),
    db
      .select({ id: schema.integrationConnection.id })
      .from(schema.integrationConnection)
      .where(and(eq(schema.integrationConnection.organizationId, ctx.orgId), eq(schema.integrationConnection.provider, "kechat"), eq(schema.integrationConnection.status, "active")))
      .limit(1),
  ]);
  const roles = settings.assignRoles.split(",");
  const groups = [...new Set(rules.map((x) => x.rule.specialty ?? ""))];

  return (
    <div className="space-y-6">
      <PageHeader title={r.title} subtitle={r.subtitle} icon={RotateCcw} />
      {manage && (
        <Section title={<span className="inline-flex items-center gap-2"><Zap className="size-4 text-brand-600" />{a.title}</span>}>
          <ActionForm action={saveCrmSettingsAction} submitLabel={t.common.save} pendingLabel={t.common.loading} errors={c.errors} className="grid gap-5 p-5 md:grid-cols-2">
            <fieldset className="space-y-2">
              <legend className="font-medium">{a.assignTitle}</legend>
              <p className="text-xs text-muted">{a.assignHint}</p>
              <select name="leadAssign" className="input" defaultValue={settings.leadAssign}>
                <option value="none">{a.assignNone}</option>
                <option value="round_robin">{a.assignRR}</option>
              </select>
              <p className="pt-1 text-xs font-medium text-muted">{a.assignRoles}</p>
              <div className="flex flex-wrap gap-3">
                {(["reception", "admin", "owner", "doctor"] as const).map((k) => (
                  <label key={k} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="assignRoles" value={k} defaultChecked={roles.includes(k)} className="size-4 accent-brand-600" />
                    {a.roles[k]}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset className="space-y-2">
              <legend className="font-medium">{a.autoTitle}</legend>
              <p className="text-xs text-muted">{a.autoHint}</p>
              <div className="grid grid-cols-3 gap-2">
                <div><label className="label text-xs" htmlFor="autoDailyCap">{a.cap}</label><input id="autoDailyCap" name="autoDailyCap" type="number" min={1} max={500} defaultValue={settings.autoDailyCap} className="input" /></div>
                <div><label className="label text-xs" htmlFor="autoFromHour">{a.from}</label><input id="autoFromHour" name="autoFromHour" type="number" min={0} max={23} defaultValue={settings.autoFromHour} className="input" /></div>
                <div><label className="label text-xs" htmlFor="autoToHour">{a.to}</label><input id="autoToHour" name="autoToHour" type="number" min={1} max={24} defaultValue={settings.autoToHour} className="input" /></div>
              </div>
              {!wa && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">{a.needsWhatsapp}</p>}
            </fieldset>
          </ActionForm>
        </Section>
      )}
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {groups.map((g) => (
            <Section key={g} title={g ? specialtyName(g, locale) : r.custom}>
              <ul className="divide-y divide-line">
                {rules.filter((x) => (x.rule.specialty ?? "") === g).map(({ rule, serviceAr, serviceEn }) => (
                  <li key={rule.id} className={cn("space-y-2 px-5 py-4", !rule.active && "opacity-60")}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-medium">{rule.name}</p>
                        <p className="text-xs text-muted">
                          {r.kinds[rule.kind] ?? rule.kind} · {r.match}:{" "}
                          {rule.serviceId ? `${r.exactService}: ${locale === "ar" ? serviceAr : serviceEn}` : rule.serviceKeyword ? `${r.keyword}: ${rule.serviceKeyword}` : `${r.category}: ${rule.serviceCategory}`}
                        </p>
                      </div>
                      {manage && (
                        <span className="flex items-center gap-1.5">
                        <form action={updateRuleAction}>
                          <input type="hidden" name="ruleId" value={rule.id} />
                          <input type="hidden" name="autoSend" value={String(!rule.autoSend)} />
                          <button className={cn("badge cursor-pointer gap-1", rule.autoSend ? "bg-brand-100 text-brand-800" : "bg-zinc-100 text-zinc-600")}><Zap className="size-3" />{rule.autoSend ? a.auto : a.manual}</button>
                        </form>
                        <form action={updateRuleAction}>
                          <input type="hidden" name="ruleId" value={rule.id} />
                          <input type="hidden" name="active" value={String(!rule.active)} />
                          <button className={cn("badge cursor-pointer", rule.active ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-600")}>{rule.active ? r.active : r.off}</button>
                        </form>
                        </span>
                      )}
                    </div>
                    {manage ? (
                      <form action={updateRuleAction} className="grid gap-2 sm:grid-cols-[110px_1fr_auto] sm:items-end">
                        <input type="hidden" name="ruleId" value={rule.id} />
                        <div><label className="label text-xs" htmlFor={`d-${rule.id}`}>{r.interval}</label><input id={`d-${rule.id}`} name="intervalDays" type="number" min={1} max={1095} defaultValue={rule.intervalDays} className="input h-9" /></div>
                        <div><label className="label text-xs" htmlFor={`m-${rule.id}`}>{r.message}</label><textarea id={`m-${rule.id}`} name="message" defaultValue={rule.message ?? ""} maxLength={1000} className="input min-h-9 text-sm" rows={2} /></div>
                        <button className="btn-outline h-9 text-xs">{t.common.save}</button>
                      </form>
                    ) : (
                      <p className="text-sm text-muted">{rule.intervalDays} · {rule.message}</p>
                    )}
                  </li>
                ))}
              </ul>
            </Section>
          ))}
        </div>

        {manage && (
          <section className="card h-fit p-5">
            <h2 className="mb-4 font-semibold">{r.add}</h2>
            <ActionForm action={createRuleAction} submitLabel={t.common.save} pendingLabel={t.common.loading} errors={c.errors} className="grid gap-3">
              <div><label className="label" htmlFor="name">{r.name}</label><input id="name" name="name" className="input" required minLength={2} maxLength={120} /></div>
              <div>
                <label className="label" htmlFor="serviceId">{r.service}</label>
                <select id="serviceId" name="serviceId" className="input" required defaultValue="">
                  <option value="" disabled>{c.leads.pick}</option>
                  {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label" htmlFor="intervalDays">{r.interval}</label><input id="intervalDays" name="intervalDays" type="number" min={1} max={1095} className="input" required defaultValue={30} /></div>
                <div>
                  <label className="label" htmlFor="kind">{r.kind}</label>
                  <select id="kind" name="kind" className="input" defaultValue="recall">
                    <option value="recall">{r.kinds.recall}</option>
                    <option value="aftercare">{r.kinds.aftercare}</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="label" htmlFor="message">{r.message}</label>
                <textarea id="message" name="message" className="input min-h-20" maxLength={1000} />
                <p className="mt-1 text-xs text-muted">{r.placeholders}</p>
              </div>
            </ActionForm>
          </section>
        )}
      </div>
    </div>
  );
}
