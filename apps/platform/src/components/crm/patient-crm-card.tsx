import { pick } from "@/lib/locale";
import Link from "next/link";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { HeartHandshake } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { Section } from "@/components/ui/page-header";
import { crmDictionaries } from "@/lib/dict-crm";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { cn, formatDate, formatDateTime } from "@/lib/utils";
import { completeTaskAction, createTaskAction } from "@/server/actions/crm";
import { localInput } from "@/server/crm";
import { requireClinic } from "@/server/tenant";
import { Pill } from "./bits";

/** CRM summary on the patient profile: where they came from, recalls due and open follow-ups. */
export async function PatientCrmCard({ patientId, phone, name }: { patientId: string; phone: string; name: string }) {
  const [ctx, { locale, t }] = await Promise.all([requireClinic(), getI18n()]);
  const c = crmDictionaries[locale];
  const tz = ctx.settings.timezone;
  const manage = can(ctx.role, "crm", "manage");
  const [lead, recalls, tasks] = await Promise.all([
    db
      .select({ id: schema.crmLead.id, source: schema.crmLead.source, campaign: schema.crmCampaign.name, createdAt: schema.crmLead.createdAt })
      .from(schema.crmLead)
      .leftJoin(schema.crmCampaign, eq(schema.crmCampaign.id, schema.crmLead.campaignId))
      .where(and(eq(schema.crmLead.organizationId, ctx.orgId), eq(schema.crmLead.phone, phone)))
      .orderBy(asc(schema.crmLead.createdAt))
      .limit(1),
    db
      .select({ r: schema.crmRecall, rule: schema.crmRecallRule.name })
      .from(schema.crmRecall)
      .innerJoin(schema.crmRecallRule, eq(schema.crmRecallRule.id, schema.crmRecall.ruleId))
      .where(and(eq(schema.crmRecall.organizationId, ctx.orgId), eq(schema.crmRecall.patientId, patientId), inArray(schema.crmRecall.status, ["due", "contacted"])))
      .orderBy(asc(schema.crmRecall.dueAt))
      .limit(5),
    db
      .select()
      .from(schema.crmTask)
      .where(and(eq(schema.crmTask.organizationId, ctx.orgId), eq(schema.crmTask.patientId, patientId), eq(schema.crmTask.status, "open")))
      .orderBy(desc(schema.crmTask.dueAt))
      .limit(5),
  ]);
  const origin = lead[0];
  const now = new Date();
  const first = name.split(/\s+/)[0];

  return (
    <Section
      title={<span className="inline-flex items-center gap-2"><HeartHandshake className="size-4 text-brand-600" />{c.patientCard.title}</span>}
      action={origin && <Link href={`/crm/leads/${origin.id}`} className="text-xs text-muted hover:text-brand-700">{c.patientCard.fromLead}: {c.sources[origin.source] ?? origin.source}{origin.campaign ? ` · ${origin.campaign}` : ""}</Link>}
    >
      <div className="grid gap-4 p-5 md:grid-cols-[1fr_1fr_300px]">
        <div>
          <p className="mb-2 text-xs font-semibold text-muted">{c.patientCard.recalls}</p>
          {recalls.length === 0 ? <p className="text-sm text-muted">—</p> : (
            <ul className="space-y-1.5">
              {recalls.map(({ r, rule }) => (
                <li key={r.id} className="flex items-center justify-between gap-2 text-sm">
                  <span>{rule}</span>
                  <span className={cn("text-xs", r.dueAt < now ? "font-semibold text-red-600" : "text-muted")}>{formatDate(r.dueAt, tz, locale)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold text-muted">{c.patientCard.tasks}</p>
          {tasks.length === 0 ? <p className="text-sm text-muted">{c.patientCard.none}</p> : (
            <ul className="space-y-1.5">
              {tasks.map((k) => (
                <li key={k.id} className="flex items-center justify-between gap-2 text-sm">
                  <span className="min-w-0 truncate"><Pill tone="open">{c.taskTypes[k.type] ?? k.type}</Pill> {k.title}</span>
                  <span className="flex shrink-0 items-center gap-1">
                    <span className={cn("text-xs", k.dueAt < now ? "font-semibold text-red-600" : "text-muted")}>{formatDateTime(k.dueAt, tz, locale)}</span>
                    {manage && (
                      <form action={completeTaskAction}>
                        <input type="hidden" name="taskId" value={k.id} />
                        <button className="btn-ghost px-2 py-0.5 text-xs">✓</button>
                      </form>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        {manage && (
          <ActionForm action={createTaskAction} submitLabel={c.patientCard.add} pendingLabel={t.common.loading} errors={c.errors} className="grid gap-2">
            <input type="hidden" name="patientId" value={patientId} />
            <input name="title" className="input" required minLength={2} maxLength={200} aria-label={c.lead.title} defaultValue={pick(locale, { ar: `متابعة مع ${first}`, en: `Follow up with ${first}`, ru: `Связаться с ${first}`, de: `Nachfassen bei ${first}` })} />
            <div className="grid grid-cols-2 gap-2">
              <select name="type" className="input" defaultValue="call" aria-label={c.lead.type}>
                {(["call", "whatsapp", "follow_up", "review"] as const).map((k) => <option key={k} value={k}>{c.taskTypes[k]}</option>)}
              </select>
              <input name="due" type="datetime-local" className="input" required aria-label={c.lead.due} defaultValue={localInput(new Date(Date.now() + 2 * 86_400_000), tz)} />
            </div>
          </ActionForm>
        )}
      </div>
    </Section>
  );
}
