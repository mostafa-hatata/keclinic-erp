import { and, asc, eq, isNull } from "drizzle-orm";
import { Check, Clock, KeyRound, Minus, UserPlus, UsersRound } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { PageHeader, Section } from "@/components/ui/page-header";
import { DOCTOR_COLORS, colorOf } from "@/lib/colors";
import { getI18n } from "@/lib/i18n";
import { ASSIGNABLE_ROLES, can, hasRole } from "@/lib/permissions";
import { DEFAULT_HOURS, hhmm } from "@/lib/slots";
import { cn } from "@/lib/utils";
import { freelanceDict } from "@/lib/dict-freelance";
import { cancelInvite } from "@/server/actions/freelance";
import { addStaff, removeStaff, resetStaffPassword, saveWorkingHours, updateStaff } from "@/server/actions/team";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Team" };

export default async function TeamPage() {
  const [ctx, { t, m, f, locale }] = await Promise.all([requirePermission("team", "read"), getI18n()]);
  const fl = freelanceDict[locale];
  const tm = f.team;
  const manage = can(ctx.role, "team", "manage");
  const [members, hours, invites] = await Promise.all([
    db
      .select({
        userId: schema.member.userId,
        role: schema.member.role,
        name: schema.user.name,
        email: schema.user.email,
        p: schema.staffProfile,
      })
      .from(schema.member)
      .innerJoin(schema.user, eq(schema.user.id, schema.member.userId))
      .leftJoin(schema.staffProfile, and(eq(schema.staffProfile.userId, schema.member.userId), eq(schema.staffProfile.organizationId, schema.member.organizationId)))
      .where(eq(schema.member.organizationId, ctx.orgId))
      .orderBy(asc(schema.member.createdAt)),
    db
      .select()
      .from(schema.workingHours)
      .where(and(eq(schema.workingHours.organizationId, ctx.orgId), isNull(schema.workingHours.workplaceId)))
      .orderBy(asc(schema.workingHours.startMinute)),
    db
      .select({ id: schema.clinicInvite.id, name: schema.user.name, email: schema.user.email, role: schema.clinicInvite.role })
      .from(schema.clinicInvite)
      .innerJoin(schema.user, eq(schema.user.id, schema.clinicInvite.doctorUserId))
      .where(and(eq(schema.clinicInvite.organizationId, ctx.orgId), eq(schema.clinicInvite.status, "pending"))),
  ]);
  const errors = { ...m.errors, ...f.errors, ...fl.errors };
  const roleLabel = (r: string) => r.split(",").map((x) => f.roles[x.trim()] ?? x).join(" + ");
  const dayText = (userId: string, d: number) =>
    hours
      .filter((h) => h.userId === userId && h.weekday === d)
      .map((h) => `${hhmm(h.startMinute)}-${hhmm(h.endMinute)}`)
      .join(", ");
  const perms: [string, (r: string) => boolean][] = [
    [t.nav.patients, (r) => can(r, "patient", "read")],
    [`${m.nav.calendar} (${f.desk.allDoctors})`, (r) => can(r, "appointment", "read_all")],
    [m.nav.invoices, (r) => can(r, "billing", "collect")],
    [m.nav.expenses, (r) => can(r, "billing", "manage")],
    [m.nav.reports, (r) => can(r, "report", "read")],
    [m.nav.stock, (r) => can(r, "inventory", "manage")],
    [tm.title, (r) => can(r, "team", "manage")],
    [t.nav.settings, (r) => can(r, "settings", "update")],
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={tm.title} subtitle={`${tm.subtitle} · ${tm.members(members.length)}`} icon={UsersRound} />

      <div className="grid gap-4 lg:grid-cols-2">
        {members.map((mb) => {
          const owner = hasRole(mb.role, "owner");
          const bookable = mb.p?.bookable ?? hasRole(mb.role, "doctor");
          const hasHours = hours.some((h) => h.userId === mb.userId);
          const canEdit = manage || mb.userId === ctx.user.id;
          return (
            <section key={mb.userId} className="card space-y-3 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className={cn("grid size-11 place-items-center rounded-2xl text-sm font-bold text-white", colorOf(mb.p?.color).dot)}>
                    {mb.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("")}
                  </span>
                  <div>
                    <p className="font-semibold">
                      {mb.name} {mb.userId === ctx.user.id && <span className="text-xs text-muted">({tm.you})</span>}
                    </p>
                    <p className="text-xs text-muted" dir="ltr">{mb.email}</p>
                    {mb.p?.title && <p className="text-xs text-muted">{mb.p.title}</p>}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="badge bg-brand-50 text-brand-800">{roleLabel(mb.role)}</span>
                  {bookable && <span className="badge bg-emerald-50 text-emerald-700">{tm.bookable}</span>}
                  {Number(mb.p?.commissionPercent ?? 0) > 0 && <span className="badge bg-amber-50 text-amber-800">{tm.commission} {Number(mb.p!.commissionPercent)}%</span>}
                </div>
              </div>

              {bookable && (
                <p className="flex items-center gap-1.5 text-xs text-muted">
                  <Clock className="size-3.5" />
                  {hasHours
                    ? tm.days.map((d, i) => (dayText(mb.userId, i) ? `${d} ${dayText(mb.userId, i)}` : null)).filter(Boolean).join(" · ")
                    : tm.defaultHours}
                </p>
              )}

              {manage && (
                <details className="rounded-xl border border-line p-3">
                  <summary className="cursor-pointer text-sm font-medium">{tm.edit}</summary>
                  <ActionForm action={updateStaff} submitLabel={t.common.save} pendingLabel={t.common.loading} errors={errors} className="mt-3 grid gap-3 sm:grid-cols-2">
                    <input type="hidden" name="userId" value={mb.userId} />
                    {!owner && (
                      <div className="sm:col-span-2">
                        <label className="label">{tm.role}</label>
                        <select name="role" className="input" defaultValue={mb.role}>
                          {ASSIGNABLE_ROLES.map((r) => <option key={r} value={r}>{f.roles[r]} · {f.roleHints[r]}</option>)}
                        </select>
                      </div>
                    )}
                    <div><label className="label">{tm.jobTitle}</label><input name="title" className="input" defaultValue={mb.p?.title ?? ""} maxLength={80} /></div>
                    <div><label className="label">{tm.phone}</label><input name="phone" className="input" dir="ltr" defaultValue={mb.p?.phone ?? ""} maxLength={20} /></div>
                    <div><label className="label">{tm.commission}</label><input name="commissionPercent" type="number" min={0} max={100} step="0.5" className="input" defaultValue={Number(mb.p?.commissionPercent ?? 0)} /></div>
                    <div>
                      <label className="label">{tm.color}</label>
                      <select name="color" className="input" defaultValue={mb.p?.color ?? "teal"}>
                        {Object.keys(DOCTOR_COLORS).map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="bookable" defaultChecked={bookable} />{tm.bookable}</label>
                    <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="bookableOnline" defaultChecked={mb.p?.bookableOnline ?? true} />{tm.bookableOnline}</label>
                  </ActionForm>
                </details>
              )}

              {bookable && canEdit && (
                <details className="rounded-xl border border-line p-3">
                  <summary className="cursor-pointer text-sm font-medium">{tm.hours}</summary>
                  <p className="mt-2 text-xs text-muted">{tm.hoursHint}</p>
                  <ActionForm action={saveWorkingHours} submitLabel={t.common.save} pendingLabel={t.common.loading} errors={errors} className="mt-3 grid gap-2">
                    <input type="hidden" name="userId" value={mb.userId} />
                    {[6, 0, 1, 2, 3, 4, 5].map((d) => (
                      <div key={d} className="grid grid-cols-[90px_1fr] items-center gap-2">
                        <span className="text-sm">{tm.days[d]}</span>
                        <input
                          name={`d${d}`}
                          className="input py-1.5"
                          dir="ltr"
                          placeholder={DEFAULT_HOURS[d]!.map((h) => `${hhmm(h.start)}-${hhmm(h.end)}`).join(", ")}
                          defaultValue={dayText(mb.userId, d)}
                          maxLength={80}
                        />
                      </div>
                    ))}
                  </ActionForm>
                </details>
              )}

              {manage && !owner && mb.userId !== ctx.user.id && (
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <details className="rounded-xl border border-line p-3">
                    <summary className="flex cursor-pointer items-center gap-1.5 text-sm font-medium"><KeyRound className="size-4" />{tm.resetPassword}</summary>
                    <ActionForm action={resetStaffPassword} submitLabel={t.common.save} pendingLabel={t.common.loading} errors={errors} className="mt-3 grid gap-2">
                      <input type="hidden" name="userId" value={mb.userId} />
                      <input name="password" type="text" className="input" minLength={10} maxLength={128} required dir="ltr" autoComplete="off" />
                    </ActionForm>
                  </details>
                  <form action={removeStaff}>
                    <input type="hidden" name="userId" value={mb.userId} />
                    <button className="btn-ghost text-xs text-red-700">{tm.remove}</button>
                  </form>
                </div>
              )}
            </section>
          );
        })}
      </div>

      {manage && (
        <Section title={<span className="flex items-center gap-2"><UserPlus className="size-4 text-brand-600" />{tm.add}</span>}>
          <ActionForm action={addStaff} submitLabel={tm.add} pendingLabel={t.common.loading} errors={errors} notices={["invite_sent"]} className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
            <div><label className="label" htmlFor="st-name">{tm.name}</label><input id="st-name" name="name" className="input" required minLength={2} maxLength={80} /></div>
            <div><label className="label" htmlFor="st-email">{tm.email}</label><input id="st-email" name="email" type="email" className="input" dir="ltr" required maxLength={120} /></div>
            <div>
              <label className="label" htmlFor="st-pass">{tm.password}</label>
              <input id="st-pass" name="password" type="text" className="input" dir="ltr" minLength={10} maxLength={128} autoComplete="off" />
              <p className="mt-1 text-xs text-muted">{tm.passwordHint}</p>
            </div>
            <div>
              <label className="label" htmlFor="st-role">{tm.role}</label>
              <select id="st-role" name="role" className="input" defaultValue="doctor">
                {ASSIGNABLE_ROLES.map((r) => <option key={r} value={r}>{f.roles[r]} · {f.roleHints[r]}</option>)}
              </select>
            </div>
            <div><label className="label" htmlFor="st-title">{tm.jobTitle}</label><input id="st-title" name="title" className="input" maxLength={80} /></div>
            <div><label className="label" htmlFor="st-com">{tm.commission}</label><input id="st-com" name="commissionPercent" type="number" min={0} max={100} step="0.5" className="input" defaultValue={0} /></div>
            <div><label className="label" htmlFor="st-phone">{tm.phone}</label><input id="st-phone" name="phone" className="input" dir="ltr" maxLength={20} /></div>
            <div>
              <label className="label" htmlFor="st-color">{tm.color}</label>
              <select id="st-color" name="color" className="input" defaultValue="sky">
                {Object.keys(DOCTOR_COLORS).map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="flex flex-col justify-end gap-2 pb-1">
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="bookable" />{tm.bookable}</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="bookableOnline" defaultChecked />{tm.bookableOnline}</label>
            </div>
          </ActionForm>
        </Section>
      )}

      {invites.length > 0 && (
        <Section title={fl.team.pending}>
          <p className="px-5 pt-3 text-xs text-muted">{fl.team.pendingHint}</p>
          <ul className="divide-y divide-line">
            {invites.map((iv) => (
              <li key={iv.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <span>
                  <span className="font-medium">{iv.name}</span> <span className="text-xs text-muted" dir="ltr">{iv.email}</span>
                  <span className="badge ms-2 bg-amber-50 text-amber-800">{roleLabel(iv.role)}</span>
                </span>
                {manage && (
                  <form action={cancelInvite}>
                    <input type="hidden" name="id" value={iv.id} />
                    <button className="btn-ghost text-xs text-red-700">{fl.team.cancel}</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title={tm.perms}>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr><th></th>{(["owner", "admin", "doctor", "nurse", "reception", "accountant"] as const).map((r) => <th key={r}>{f.roles[r]}</th>)}</tr>
            </thead>
            <tbody>
              {perms.map(([label, test]) => (
                <tr key={label}>
                  <td className="font-medium">{label}</td>
                  {(["owner", "admin", "doctor", "nurse", "reception", "accountant"] as const).map((r) => (
                    <td key={r}>{test(r) ? <Check className="size-4 text-emerald-600" /> : <Minus className="size-4 text-zinc-300" />}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
