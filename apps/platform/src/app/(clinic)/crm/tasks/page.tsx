import Link from "next/link";
import { and, asc, desc, eq, gt, lt, lte } from "drizzle-orm";
import { ListChecks } from "lucide-react";
import { ACTIVITY_OUTCOMES, db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { ContactLinks, Pill } from "@/components/crm/bits";
import { EmptyState, PageHeader } from "@/components/ui/page-header";
import { dayRange, todayIn } from "@/lib/time";
import { cn, formatDateTime } from "@/lib/utils";
import { completeTaskAction, createTaskAction } from "@/server/actions/crm";
import { getCrm, localInput } from "@/server/crm";
import { lookupPatients, lookupProviders } from "@/server/lookups";

export const metadata = { title: "Follow-ups" };

const FILTERS = ["overdue", "today", "upcoming", "done"] as const;
type F = (typeof FILTERS)[number];

export default async function TasksPage({ searchParams }: { searchParams: Promise<{ f?: string; who?: string }> }) {
  const [{ ctx, c, t, locale, manage, wa }, sp] = await Promise.all([getCrm(), searchParams]);
  const tz = ctx.settings.timezone;
  const f: F = (FILTERS as readonly string[]).includes(sp.f ?? "") ? (sp.f as F) : "today";
  const mine = sp.who !== "all";
  const now = new Date();
  const { end } = dayRange(todayIn(tz), tz);
  const T = schema.crmTask;
  const when =
    f === "overdue" ? and(eq(T.status, "open"), lt(T.dueAt, now))
    : f === "today" ? and(eq(T.status, "open"), lte(T.dueAt, end))
    : f === "upcoming" ? and(eq(T.status, "open"), gt(T.dueAt, end))
    : eq(T.status, "done");

  const [rows, patients, people] = await Promise.all([
    db
      .select({ t: T, leadName: schema.crmLead.fullName, leadPhone: schema.crmLead.phone, patientName: schema.patient.fullName, patientPhone: schema.patient.phone, owner: schema.user.name })
      .from(T)
      .leftJoin(schema.crmLead, eq(schema.crmLead.id, T.leadId))
      .leftJoin(schema.patient, eq(schema.patient.id, T.patientId))
      .leftJoin(schema.user, eq(schema.user.id, T.assignedUserId))
      .where(and(eq(T.organizationId, ctx.orgId), when, mine ? eq(T.assignedUserId, ctx.user.id) : undefined))
      .orderBy(f === "done" ? desc(T.completedAt) : asc(T.dueAt))
      .limit(300),
    manage ? lookupPatients(ctx.orgId) : Promise.resolve([]),
    manage ? lookupProviders(ctx.orgId) : Promise.resolve([]),
  ]);
  const href = (k: Record<string, string>) => `/crm/tasks?${new URLSearchParams({ f, who: mine ? "mine" : "all", ...k })}`;

  return (
    <div className="space-y-6">
      <PageHeader title={c.tasks.title} subtitle={c.tasks.subtitle} icon={ListChecks} />

      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-xl bg-black/[0.04] p-1 text-sm">
          {FILTERS.map((k) => (
            <Link key={k} href={href({ f: k })} className={cn("rounded-lg px-3 py-1.5", f === k ? "bg-white shadow-sm" : "text-muted")}>{c.tasks[k]}</Link>
          ))}
        </div>
        <div className="inline-flex rounded-xl bg-black/[0.04] p-1 text-sm">
          <Link href={href({ who: "mine" })} className={cn("rounded-lg px-3 py-1.5", mine ? "bg-white shadow-sm" : "text-muted")}>{c.tasks.mine}</Link>
          <Link href={href({ who: "all" })} className={cn("rounded-lg px-3 py-1.5", !mine ? "bg-white shadow-sm" : "text-muted")}>{c.tasks.all}</Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <section className="card overflow-hidden">
          {rows.length === 0 ? (
            <EmptyState icon={ListChecks} title={c.tasks.empty} />
          ) : (
            <ul className="divide-y divide-line">
              {rows.map(({ t: k, leadName, leadPhone, patientName, patientPhone, owner }) => {
                const phone = leadPhone ?? patientPhone;
                const name = leadName ?? patientName;
                const link = k.leadId ? `/crm/leads/${k.leadId}` : k.patientId ? `/patients/${k.patientId}` : null;
                return (
                  <li key={k.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">
                        {link ? <Link href={link} className="hover:text-brand-700">{name ?? k.title}</Link> : k.title}
                        <span className="ms-2 badge bg-stone-100 text-stone-700">{k.leadId ? c.tasks.lead : k.patientId ? c.tasks.patient : c.taskTypes.other}</span>
                      </p>
                      <p className="text-xs text-muted">{c.taskTypes[k.type] ?? k.type}{k.title !== name ? ` · ${k.title}` : ""} · {owner ?? c.tasks.unassigned}</p>
                      <p className={cn("text-xs", k.status === "open" && k.dueAt < now ? "font-semibold text-red-600" : "text-muted")}>
                        {formatDateTime(k.status === "done" && k.completedAt ? k.completedAt : k.dueAt, tz, locale)}
                        {k.outcome && <span className="ms-2"><Pill tone="done">{c.outcomes[k.outcome] ?? k.outcome}</Pill></span>}
                      </p>
                    </div>
                    {phone && <ContactLinks phone={phone} wa={wa(phone)} waLabel={c.lead.whatsapp} callLabel={c.lead.call} />}
                    {manage && k.status === "open" && (
                      <form action={completeTaskAction} className="flex items-center gap-1.5">
                        <input type="hidden" name="taskId" value={k.id} />
                        <select name="outcome" className="input h-8 w-32 py-0 text-xs" defaultValue="" aria-label={c.tasks.outcome}>
                          <option value="">{c.tasks.outcome}</option>
                          {ACTIVITY_OUTCOMES.map((o) => <option key={o} value={o}>{c.outcomes[o]}</option>)}
                        </select>
                        <button className="btn-primary px-2.5 py-1 text-xs">{c.tasks.markDone}</button>
                        <button name="status" value="cancelled" className="btn-ghost px-2 py-1 text-xs">{c.tasks.cancel}</button>
                      </form>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {manage && (
          <section className="card h-fit p-5">
            <h2 className="mb-4 font-semibold">{c.tasks.add}</h2>
            <ActionForm action={createTaskAction} submitLabel={t.common.save} pendingLabel={t.common.loading} errors={c.errors} className="grid gap-3">
              <div>
                <label className="label" htmlFor="patientId">{c.tasks.patient}</label>
                <select id="patientId" name="patientId" className="input" defaultValue="">
                  <option value="">—</option>
                  {patients.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.phone}</option>)}
                </select>
              </div>
              <div><label className="label" htmlFor="title">{c.lead.title}</label><input id="title" name="title" className="input" required minLength={2} maxLength={200} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label" htmlFor="type">{c.lead.type}</label>
                  <select id="type" name="type" className="input" defaultValue="call">
                    {(["call", "whatsapp", "follow_up", "review", "other"] as const).map((k) => <option key={k} value={k}>{c.taskTypes[k]}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="assignedUserId">{c.tasks.assigned}</label>
                  <select id="assignedUserId" name="assignedUserId" className="input" defaultValue={ctx.user.id}>
                    {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
              </div>
              <div><label className="label" htmlFor="due">{c.lead.due}</label><input id="due" name="due" type="datetime-local" className="input" required defaultValue={localInput(new Date(Date.now() + 3_600_000), tz)} /></div>
            </ActionForm>
          </section>
        )}
      </div>
    </div>
  );
}
