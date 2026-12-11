import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq, sql } from "drizzle-orm";
import { ArrowLeft, ArrowRight, Bot, CalendarDays, ExternalLink, MapPin, Pin, Phone, Receipt, Stethoscope, Trash2, Users } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { Section } from "@/components/ui/page-header";
import { ActivityPill, Kpi, PlanBadge } from "@/components/admin/ui";
import { activityLevel, daysSince } from "@/lib/admin-metrics";
import { env } from "@/lib/env";
import { aiUsage, getAdminI18n, listClinics, recentAudit } from "@/server/admin";
import {
  adminAddNote,
  adminDeleteNote,
  adminExtendTrial,
  adminPinNote,
  adminResetFeatures,
  adminSetFeature,
  adminSetPlan,
  adminSetPlanType,
} from "@/server/actions/admin";
import { FEATURES, PLAN_FEATURES } from "@/server/plans";

export const dynamic = "force-dynamic";

export default async function AdminClinic({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, i18n, clinics, ai] = await Promise.all([params, getAdminI18n(), listClinics(), aiUsage()]);
  const { a, n, d, dt, money, usd, list, dir } = i18n;
  const c = clinics.find((x) => x.id === id);
  if (!c) notFound();
  const k = a.clinic;

  const [team, connections, notes, log, [usage], [settings]] = await Promise.all([
    db.execute(sql`
      select u.id, u.name, u.email, m.role, m.created_at, (select max(s.updated_at) from session s where s.user_id = u.id) as last_seen
      from member m join "user" u on u.id = m.user_id where m.organization_id = ${id} order by m.created_at
    `) as unknown as Promise<{ id: string; name: string; email: string; role: string; created_at: Date; last_seen: Date | null }[]>,
    db
      .select({ provider: schema.integrationConnection.provider, status: schema.integrationConnection.status, accountName: schema.integrationConnection.accountName, lastSyncAt: schema.integrationConnection.lastSyncAt })
      .from(schema.integrationConnection)
      .where(eq(schema.integrationConnection.organizationId, id)),
    db.select().from(schema.adminNote).where(eq(schema.adminNote.organizationId, id)).orderBy(desc(schema.adminNote.pinned), desc(schema.adminNote.createdAt)),
    recentAudit({ orgId: id, limit: 15 }),
    db.execute(sql`
      select (select count(*)::int from appointment where organization_id = ${id}) as appointments,
        (select count(*)::int from invoice where organization_id = ${id} and status <> 'void') as invoices,
        (select coalesce(sum(amount), 0)::float from payment where organization_id = ${id} and received_at >= now() - interval '30 days') as collected30,
        (select count(*)::int from service where organization_id = ${id}) as services,
        (select count(*)::int from branch where organization_id = ${id}) as branches
    `) as unknown as Promise<{ appointments: number; invoices: number; collected30: number; services: number; branches: number }[]>,
    db.select({ timezone: schema.clinicSettings.timezone, profile: schema.clinicSettings.profile }).from(schema.clinicSettings).where(eq(schema.clinicSettings.organizationId, id)),
  ]);
  const aiMonth = ai.get(id);
  const lvl = activityLevel(c.lastActive);
  const base = new Set<string>(PLAN_FEATURES[c.plan]);
  const Back = dir === "rtl" ? ArrowRight : ArrowLeft;
  const bookingUrl = c.slug && c.onlineBooking ? `${env.appUrl}/book/${c.slug}` : null;

  return (
    <div className="space-y-6">
      <Link href="/admin/clinics" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <Back className="size-4" />
        {k.back}
      </Link>

      <div className="card relative overflow-hidden p-6">
        <div aria-hidden className="absolute -top-24 -end-24 size-64 rounded-full bg-brand-100 blur-3xl" />
        <div className="relative flex flex-wrap items-start gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-200 to-brand-400 text-xl font-bold text-night">{c.name.trim().charAt(0)}</span>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold tracking-tight">{c.name}</h1>
            <p className="mt-1 text-sm text-muted">
              {[a.countries[c.country], c.city, c.kind === "solo" ? a.kind.solo : list(c.specialties.map((s) => a.specialties[s] ?? s)), k.joined(d(c.createdAt))].filter(Boolean).join(" · ")}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <PlanBadge plan={c.plan} label={a.plans[c.plan]} />
              <span className="badge bg-zinc-100 text-zinc-700">{a.planType[c.planType]}</span>
              <ActivityPill level={lvl} label={c.lastActive ? `${a.activity[lvl]} · ${a.common.daysAgo(n(daysSince(c.lastActive) ?? 0))}` : a.activity.never} />
              <span className={`badge ${c.onboardedAt ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>{c.onboardedAt ? k.onboarded : k.notOnboarded}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            {c.phone && (
              <a href={`https://wa.me/${c.phone.replace(/\D/g, "")}`} target="_blank" rel="noopener" className="btn-outline h-9 px-3" dir="ltr">
                <Phone className="size-4" />
                {c.phone}
              </a>
            )}
            {c.ownerEmail && (
              <a href={`mailto:${c.ownerEmail}`} className="btn-outline h-9 px-3" dir="ltr">{c.ownerEmail}</a>
            )}
            {bookingUrl && (
              <a href={bookingUrl} target="_blank" rel="noopener" className="btn-outline h-9 px-3">
                <ExternalLink className="size-4" />
                {k.bookingPage}
              </a>
            )}
          </div>
        </div>
        {c.plan === "suspended" && <p className="relative mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{k.suspendedNote}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label={k.patients} value={n(c.patients)} icon={Users} />
        <Kpi label={k.appts30} value={n(c.appts30)} hint={`${k.appointments}: ${n(usage?.appointments ?? 0)}`} icon={CalendarDays} tone="info" />
        <Kpi label={k.collected30} value={money(usage?.collected30 ?? 0, c.currency)} hint={`${k.invoices}: ${n(usage?.invoices ?? 0)}`} icon={Receipt} tone="good" />
        <Kpi label={k.aiThisMonth} value={usd(aiMonth?.usd ?? 0)} hint={`${a.usage.calls}: ${n(aiMonth?.calls ?? 0)}`} icon={Bot} tone="warn" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Section title={k.subscription}>
            <div className="grid gap-5 p-5 sm:grid-cols-2">
              <div className="space-y-4">
                <form action={adminSetPlan} className="space-y-1.5">
                  <input type="hidden" name="orgId" value={c.id} />
                  <label className="text-xs font-semibold text-muted">{k.plan}</label>
                  <div className="flex gap-2">
                    <select name="plan" defaultValue={c.plan} className="input py-2">
                      {(["trial", "starter", "pro", "suspended"] as const).map((p) => <option key={p} value={p}>{a.plans[p]}</option>)}
                    </select>
                    <button className="btn-dark px-4">{a.common.save}</button>
                  </div>
                </form>
                {c.kind === "clinic" && (
                  <form action={adminSetPlanType} className="space-y-1.5">
                    <input type="hidden" name="orgId" value={c.id} />
                    <label className="text-xs font-semibold text-muted">{k.planType}</label>
                    <div className="flex gap-2">
                      <select name="planType" defaultValue={c.planType} className="input py-2">
                        {(["fixed", "flex"] as const).map((p) => <option key={p} value={p}>{a.planType[p]}</option>)}
                      </select>
                      <button className="btn-dark px-4">{a.common.save}</button>
                    </div>
                  </form>
                )}
                <div className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2.5">
                  <div>
                    <p className="text-xs font-semibold text-muted">{k.trialEnds}</p>
                    <p className="text-sm">{c.trialEndsAt ? d(c.trialEndsAt) : k.noEnd}</p>
                  </div>
                  <form action={adminExtendTrial}>
                    <input type="hidden" name="orgId" value={c.id} />
                    <button className="btn-outline h-9 px-3 text-xs">{k.extend}</button>
                  </form>
                </div>
              </div>
              <div className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-br from-night to-ink p-5 text-white">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-white/50">{k.monthly}</p>
                  <p className="mt-2 text-3xl font-bold tabular-nums">{money(c.price.total, c.price.currency)}<span className="text-sm font-normal text-white/50">{a.common.perMonth}</span></p>
                  <p className="mt-1 text-xs text-white/50">{k.monthlyHint}</p>
                  {c.price.ai > 0 && <p className="mt-2 text-xs text-brand-200">{a.revenue.aiCol}: {money(c.price.ai, c.price.currency)}</p>}
                </div>
                <form action={adminSetPlan}>
                  <input type="hidden" name="orgId" value={c.id} />
                  <input type="hidden" name="plan" value={c.plan === "suspended" ? "trial" : "suspended"} />
                  <button className={`btn h-9 w-full text-xs ${c.plan === "suspended" ? "bg-emerald-500 text-white hover:bg-emerald-600" : "bg-white/10 text-red-300 hover:bg-red-500/20"}`}>
                    {c.plan === "suspended" ? k.reactivate : k.suspend}
                  </button>
                </form>
              </div>
            </div>
          </Section>

          <Section
            title={k.features}
            action={
              <form action={adminResetFeatures}>
                <input type="hidden" name="orgId" value={c.id} />
                <button className="text-xs font-semibold text-brand-700 hover:underline">{k.resetFeatures}</button>
              </form>
            }
          >
            <div className="p-5">
              <p className="mb-3 text-xs text-muted">{k.featuresHint}</p>
              <div className="flex flex-wrap gap-2">
                {FEATURES.map((f) => {
                  const o = c.overrides.find((x) => x.feature === f);
                  const on = c.features.has(f);
                  return (
                    <form key={f} action={adminSetFeature}>
                      <input type="hidden" name="orgId" value={c.id} />
                      <input type="hidden" name="feature" value={f} />
                      <input type="hidden" name="enabled" value={String(!on)} />
                      <button
                        aria-pressed={on}
                        title={o ? "override" : base.has(f) ? "plan" : ""}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${on ? "bg-emerald-50 text-emerald-800 hover:bg-emerald-100" : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200"} ${o ? "ring-2 ring-current/40" : ""}`}
                      >
                        <span className={`size-1.5 rounded-full ${on ? "bg-emerald-500" : "bg-zinc-400"}`} />
                        {a.features[f] ?? f}
                      </button>
                    </form>
                  );
                })}
              </div>
            </div>
          </Section>

          <Section title={`${k.team} · ${n(team.length)}`}>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr><th>{k.name}</th><th>{k.role}</th><th>{k.joinedCol}</th><th>{k.lastSeen}</th></tr>
                </thead>
                <tbody>
                  {team.map((u) => (
                    <tr key={u.id}>
                      <td><p className="font-medium">{u.name}</p><p className="text-xs text-muted" dir="ltr">{u.email}</p></td>
                      <td className="text-sm">{list(u.role.split(",").map((r) => a.roles[r.trim()] ?? r))}</td>
                      <td className="text-xs text-muted">{d(new Date(u.created_at))}</td>
                      <td className="text-xs text-muted">{u.last_seen ? dt(new Date(u.last_seen)) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <Section title={k.log}>
            {log.length === 0 ? (
              <p className="p-6 text-center text-sm text-muted">{k.noLog}</p>
            ) : (
              <ul className="divide-y divide-line">
                {log.map((l) => (
                  <li key={l.id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
                    <span className="flex min-w-0 items-baseline gap-2">
                      <span className="truncate font-medium">{a.actions[l.action] ?? <span className="font-mono text-xs" dir="ltr">{l.action}</span>}</span>
                      <span className="truncate text-xs text-muted">{l.user_name ?? l.user_email ?? ""}</span>
                    </span>
                    <span className="shrink-0 text-xs text-muted">{dt(l.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>

        <div className="space-y-6">
          <Section title={k.notes}>
            <div className="space-y-3 p-5">
              <p className="text-xs text-muted">{k.notesHint}</p>
              <form action={adminAddNote} className="space-y-2">
                <input type="hidden" name="orgId" value={c.id} />
                <textarea name="body" required maxLength={4000} rows={3} placeholder={k.notePlaceholder} className="input resize-y" />
                <button className="btn-primary h-9 w-full text-xs">{k.addNote}</button>
              </form>
              <ul className="space-y-2">
                {notes.map((note) => (
                  <li key={note.id} className={`rounded-xl border px-3 py-2.5 text-sm ${note.pinned ? "border-brand-200 bg-brand-50" : "border-line"}`}>
                    <p className="whitespace-pre-wrap">{note.body}</p>
                    <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-muted">
                      <span>{dt(note.createdAt)}</span>
                      <span className="flex items-center gap-1">
                        <form action={adminPinNote}>
                          <input type="hidden" name="id" value={note.id} />
                          <input type="hidden" name="pinned" value={String(!note.pinned)} />
                          <button title={note.pinned ? k.unpin : k.pin} className={`grid size-7 place-items-center rounded-lg hover:bg-black/5 ${note.pinned ? "text-brand-700" : ""}`}><Pin className="size-3.5" /></button>
                        </form>
                        <form action={adminDeleteNote}>
                          <input type="hidden" name="id" value={note.id} />
                          <button title={a.common.delete} className="grid size-7 place-items-center rounded-lg hover:bg-red-50 hover:text-red-600"><Trash2 className="size-3.5" /></button>
                        </form>
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </Section>

          <Section title={k.contact}>
            <dl className="divide-y divide-line text-sm">
              {[
                [k.phone, c.phone],
                [k.email, c.ownerEmail],
                [k.city, c.city],
                [k.timezone, settings?.timezone],
                [k.branches, n((usage?.branches ?? 0) + 1)],
                [k.services, n(usage?.services ?? 0)],
                [k.bookingPage, bookingUrl ? <a key="b" href={bookingUrl} target="_blank" rel="noopener" className="text-brand-700 hover:underline" dir="ltr">/book/{c.slug}</a> : k.bookingOff],
                [a.clinic.contact, settings?.profile?.address ? <span key="addr" className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{settings.profile.address}</span> : null],
              ]
                .filter(([, v]) => v)
                .map(([label, v], i) => (
                  <div key={i} className="flex items-center justify-between gap-3 px-5 py-2.5">
                    <dt className="text-muted">{label}</dt>
                    <dd className="truncate text-end font-medium">{v}</dd>
                  </div>
                ))}
            </dl>
          </Section>

          <Section title={k.integrations}>
            <div className="p-5">
              {connections.length === 0 ? (
                <p className="text-sm text-muted">{k.noIntegrations}</p>
              ) : (
                <ul className="space-y-2">
                  {connections.map((x, i) => (
                    <li key={i} className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-medium capitalize">{x.provider}{x.accountName ? <span className="ms-1 text-xs font-normal text-muted">· {x.accountName}</span> : null}</span>
                      <span className={`badge ${x.status === "active" ? "bg-emerald-50 text-emerald-700" : x.status === "error" ? "bg-red-50 text-red-700" : "bg-zinc-100 text-zinc-600"}`}>{x.status}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Section>

          <div className="card flex items-center gap-3 p-4 text-xs text-muted">
            <Stethoscope className="size-4 shrink-0 text-brand-600" />
            <span dir="ltr" className="truncate font-mono">{c.id}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
