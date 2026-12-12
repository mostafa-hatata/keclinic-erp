import { pick } from "@/lib/locale";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, desc, eq } from "drizzle-orm";
import { ArrowUpRight, CalendarPlus, UserCheck } from "lucide-react";
import { ACTIVITY_OUTCOMES, OPEN_STAGES, db, lostReasonsFor, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { ContactLinks, Pill } from "@/components/crm/bits";
import { Section } from "@/components/ui/page-header";
import { cn, formatDateTime, formatMoney } from "@/lib/utils";
import { completeTaskAction, convertLeadAction, createTaskAction, logActivityAction, moveLeadAction, setLeadStageAction } from "@/server/actions/crm";
import { getCrm, localInput, specialtyName } from "@/server/crm";

export const metadata = { title: "Lead" };

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ ctx, c, t, locale, manage, wa }, { id }] = await Promise.all([getCrm(), params]);
  const tz = ctx.settings.timezone;
  const [row] = await db
    .select({ l: schema.crmLead, campaign: schema.crmCampaign.name, owner: schema.user.name, serviceAr: schema.service.nameAr, serviceEn: schema.service.nameEn })
    .from(schema.crmLead)
    .leftJoin(schema.crmCampaign, eq(schema.crmCampaign.id, schema.crmLead.campaignId))
    .leftJoin(schema.user, eq(schema.user.id, schema.crmLead.ownerUserId))
    .leftJoin(schema.service, eq(schema.service.id, schema.crmLead.serviceId))
    .where(and(eq(schema.crmLead.id, id), eq(schema.crmLead.organizationId, ctx.orgId)));
  if (!row) notFound();
  const { l } = row;
  const [activity, tasks] = await Promise.all([
    db
      .select({ a: schema.crmActivity, by: schema.user.name })
      .from(schema.crmActivity)
      .leftJoin(schema.user, eq(schema.user.id, schema.crmActivity.userId))
      .where(and(eq(schema.crmActivity.leadId, id), eq(schema.crmActivity.organizationId, ctx.orgId)))
      .orderBy(desc(schema.crmActivity.createdAt))
      .limit(100),
    db
      .select()
      .from(schema.crmTask)
      .where(and(eq(schema.crmTask.leadId, id), eq(schema.crmTask.organizationId, ctx.orgId), eq(schema.crmTask.status, "open")))
      .orderBy(asc(schema.crmTask.dueAt)),
  ]);
  const closed = l.stage === "converted" || l.stage === "lost";
  const firstName = l.fullName.split(/\s+/)[0];
  const hello = pick(locale, { ar: `أهلاً ${firstName}، معاك ${ctx.clinicName} 🌸`, en: `Hi ${firstName}, this is ${ctx.clinicName}.`, ru: `Здравствуйте, ${firstName}! Это ${ctx.clinicName}.`, de: `Hallo ${firstName}, hier ist ${ctx.clinicName}.` });
  const utm = (l.utm ?? null) as Record<string, string> | null;
  const tomorrow = localInput(new Date(Date.now() + 86_400_000), tz);

  const describe = (a: (typeof activity)[number]["a"]) => {
    const d = (a.data ?? {}) as { event?: string; from?: string; to?: string; source?: string };
    if (a.type === "stage" && d.from && d.to) return c.lead.stageChanged(c.stages[d.from as keyof typeof c.stages] ?? d.from, c.stages[d.to as keyof typeof c.stages] ?? d.to);
    if (d.event === "lead.created") return c.lead.from(c.sources[d.source ?? "other"] ?? d.source ?? "");
    if (d.event === "lead.repeat") return `${c.leads.repeat} ${c.sources[d.source ?? "other"] ?? d.source ?? ""}`;
    return null;
  };

  return (
    <div className="space-y-6">
      <div className="card flex flex-wrap items-start justify-between gap-4 p-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">{l.fullName}</h1>
            <Pill tone={l.stage}>{c.stages[l.stage]}</Pill>
          </div>
          <p className="mt-1 text-sm text-muted" dir="ltr">{l.phone}{l.email ? ` · ${l.email}` : ""}</p>
          <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
            <span className="badge bg-stone-100 text-stone-700">{c.sources[l.source] ?? l.source}</span>
            {row.campaign && <span className="badge bg-brand-50 text-brand-800">{row.campaign}</span>}
            {l.specialty && <span className="badge bg-violet-50 text-violet-700">{specialtyName(l.specialty, locale)}</span>}
            {(row.serviceAr || row.serviceEn) && <span className="badge bg-sky-50 text-sky-700">{locale === "ar" ? row.serviceAr : row.serviceEn}</span>}
            {l.value && <span className="badge bg-emerald-50 text-emerald-700">{formatMoney(l.value, ctx.settings.currency, locale)}</span>}
            {row.owner && <span className="badge bg-stone-100 text-stone-700">{c.leads.owner}: {row.owner}</span>}
          </div>
          {l.lostReason && <p className="mt-2 text-sm text-red-700">{c.lead.lostReason}: {c.lostReasons[l.lostReason] ?? l.lostReason}</p>}
          {utm && Object.keys(utm).length > 0 && (
            <p className="mt-2 text-xs text-muted" dir="ltr">{c.lead.utm}: {Object.entries(utm).map(([k, v]) => `${k}=${v}`).join(" · ")}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ContactLinks phone={l.phone} wa={wa(l.phone, hello)} waLabel={c.lead.whatsapp} callLabel={c.lead.call} />
          {l.patientId && (
            <Link href={`/patients/${l.patientId}`} className="btn-outline text-sm"><ArrowUpRight className="size-4" />{c.lead.openPatient}</Link>
          )}
          {manage && l.stage !== "converted" && (
            <>
              <form action={convertLeadAction}>
                <input type="hidden" name="leadId" value={l.id} />
                <input type="hidden" name="book" value="1" />
                <button className="btn-primary text-sm"><CalendarPlus className="size-4" />{c.lead.convertBook}</button>
              </form>
              <form action={convertLeadAction}>
                <input type="hidden" name="leadId" value={l.id} />
                <button className="btn-outline text-sm"><UserCheck className="size-4" />{c.lead.convert}</button>
              </form>
            </>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {manage && (
            <Section title={c.lead.logTitle}>
              <ActionForm action={logActivityAction} submitLabel={c.lead.log} pendingLabel={t.common.loading} errors={c.errors} className="grid gap-3 p-5 sm:grid-cols-2">
                <input type="hidden" name="leadId" value={l.id} />
                <div>
                  <label className="label" htmlFor="type">{c.lead.type}</label>
                  <select id="type" name="type" className="input" defaultValue="call">
                    {(["call", "whatsapp", "note", "visit"] as const).map((k) => <option key={k} value={k}>{c.activityTypes[k]}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="outcome">{c.lead.outcome}</label>
                  <select id="outcome" name="outcome" className="input" defaultValue="">
                    <option value="">—</option>
                    {ACTIVITY_OUTCOMES.map((k) => <option key={k} value={k}>{c.outcomes[k]}</option>)}
                  </select>
                </div>
                <div className="sm:col-span-2"><label className="label" htmlFor="body">{c.lead.note}</label><textarea id="body" name="body" className="input min-h-16" maxLength={2000} /></div>
              </ActionForm>
            </Section>
          )}

          <Section title={c.lead.timeline}>
            <ol className="relative space-y-4 p-5 before:absolute before:inset-y-5 before:start-[1.55rem] before:w-px before:bg-line">
              {l.firstMessage && (
                <li className="relative flex gap-3">
                  <span className="z-10 mt-1 size-3 shrink-0 rounded-full bg-emerald-500 ring-4 ring-white" />
                  <div className="rounded-xl bg-emerald-50 px-3 py-2 text-sm">{l.firstMessage}</div>
                </li>
              )}
              {activity.map(({ a, by }) => (
                <li key={a.id} className="relative flex gap-3">
                  <span className={cn("z-10 mt-1 size-3 shrink-0 rounded-full ring-4 ring-white", a.type === "stage" ? "bg-violet-500" : a.type === "system" ? "bg-stone-300" : "bg-brand-500")} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">
                      <span className="font-medium">{c.activityTypes[a.type] ?? a.type}</span>
                      {a.outcome && <span className="ms-2 badge bg-stone-100 text-stone-700">{c.outcomes[a.outcome] ?? a.outcome}</span>}
                      {describe(a) && <span className="ms-2 text-muted">{describe(a)}</span>}
                    </p>
                    {a.body && <p className="mt-0.5 whitespace-pre-wrap text-sm text-ink/80">{a.body}</p>}
                    <p className="text-[11px] text-muted">{formatDateTime(a.createdAt, tz, locale)}{by ? ` · ${by}` : ""}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Section>
        </div>

        <div className="space-y-6">
          {manage && !closed && (
            <Section title={c.lead.stage}>
              <div className="flex flex-wrap gap-2 p-5">
                {OPEN_STAGES.filter((s) => s !== l.stage).map((s) => (
                  <form key={s} action={moveLeadAction}>
                    <input type="hidden" name="leadId" value={l.id} />
                    <input type="hidden" name="stage" value={s} />
                    <button className="btn-outline px-3 py-1.5 text-xs">{c.stages[s]}</button>
                  </form>
                ))}
              </div>
              <ActionForm action={setLeadStageAction} submitLabel={c.lead.markLost} pendingLabel={t.common.loading} errors={c.errors} className="grid gap-3 border-t border-line p-5">
                <input type="hidden" name="leadId" value={l.id} />
                <input type="hidden" name="stage" value="lost" />
                <div>
                  <label className="label" htmlFor="lostReason">{c.lead.lostReason}</label>
                  <select id="lostReason" name="lostReason" className="input" required defaultValue="">
                    <option value="" disabled>{c.leads.pick}</option>
                    {lostReasonsFor(ctx.settings.specialties).map((r) => <option key={r} value={r}>{c.lostReasons[r] ?? r}</option>)}
                  </select>
                </div>
              </ActionForm>
            </Section>
          )}

          <Section title={c.lead.tasks}>
            {tasks.length === 0 ? (
              <p className="px-5 py-6 text-center text-sm text-muted">{c.lead.noTasks}</p>
            ) : (
              <ul className="divide-y divide-line">
                {tasks.map((k) => (
                  <li key={k.id} className="flex items-center gap-3 px-5 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{k.title}</p>
                      <p className={cn("text-xs", k.dueAt < new Date() ? "font-semibold text-red-600" : "text-muted")}>{c.taskTypes[k.type] ?? k.type} · {formatDateTime(k.dueAt, tz, locale)}</p>
                    </div>
                    {manage && (
                      <form action={completeTaskAction}>
                        <input type="hidden" name="taskId" value={k.id} />
                        <button className="btn-outline px-2.5 py-1 text-xs">{c.tasks.markDone}</button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {manage && !closed && (
              <ActionForm action={createTaskAction} submitLabel={c.lead.add} pendingLabel={t.common.loading} errors={c.errors} className="grid gap-3 border-t border-line p-5">
                <input type="hidden" name="leadId" value={l.id} />
                <div><label className="label" htmlFor="title">{c.lead.title}</label><input id="title" name="title" className="input" required minLength={2} maxLength={200} defaultValue={locale === "ar" ? `كلّم ${firstName}` : `Call ${firstName}`} /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label" htmlFor="ttype">{c.lead.type}</label>
                    <select id="ttype" name="type" className="input" defaultValue="call">
                      {(["call", "whatsapp", "follow_up", "other"] as const).map((k) => <option key={k} value={k}>{c.taskTypes[k]}</option>)}
                    </select>
                  </div>
                  <div><label className="label" htmlFor="due">{c.lead.due}</label><input id="due" name="due" type="datetime-local" className="input" required defaultValue={tomorrow} /></div>
                </div>
              </ActionForm>
            )}
          </Section>
        </div>
      </div>
    </div>
  );
}
