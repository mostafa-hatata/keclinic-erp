import { and, asc, eq } from "drizzle-orm";
import { Building2, Clock, LogOut, MapPinned, Plus } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { EmptyState, PageHeader, Section } from "@/components/ui/page-header";
import { DOCTOR_COLORS, colorOf } from "@/lib/colors";
import { freelanceDict } from "@/lib/dict-freelance";
import { roleHas } from "@/lib/freelance";
import { getI18n } from "@/lib/i18n";
import { hhmm } from "@/lib/slots";
import { cn } from "@/lib/utils";
import { archiveWorkplace, leaveClinic, saveWorkplace, saveWorkplaceHours } from "@/server/actions/freelance";
import { requireDoctorHub } from "@/server/doctor";

export const metadata = { title: "My workplaces" };

type Hours = { weekday: number; startMinute: number; endMinute: number; workplaceId: string | null };

export default async function PlacesPage() {
  const [{ ctx, spaces, practice }, { t, m, f, locale }] = await Promise.all([requireDoctorHub(), getI18n()]);
  const fl = freelanceDict[locale];
  const d = fl.places;
  const errors = { ...m.errors, ...f.errors, ...fl.errors };
  const clinics = spaces.filter((w) => !(w.kind === "solo" && roleHas(w.role, "owner")));
  const [places, hours] = practice
    ? await Promise.all([
        db.select().from(schema.doctorWorkplace).where(and(eq(schema.doctorWorkplace.organizationId, practice.orgId), eq(schema.doctorWorkplace.active, true))).orderBy(asc(schema.doctorWorkplace.createdAt)),
        db
          .select({ weekday: schema.workingHours.weekday, startMinute: schema.workingHours.startMinute, endMinute: schema.workingHours.endMinute, workplaceId: schema.workingHours.workplaceId })
          .from(schema.workingHours)
          .where(and(eq(schema.workingHours.organizationId, practice.orgId), eq(schema.workingHours.userId, ctx.user.id)))
          .orderBy(asc(schema.workingHours.startMinute)),
      ])
    : [[], [] as Hours[]];
  const dayText = (wid: string | null, day: number) =>
    hours
      .filter((h) => h.workplaceId === wid && h.weekday === day)
      .map((h) => `${hhmm(h.startMinute)}-${hhmm(h.endMinute)}`)
      .join(", ");

  const HoursForm = ({ wid }: { wid: string | null }) => (
    <details className="rounded-xl border border-line p-3">
      <summary className="flex cursor-pointer items-center gap-1.5 text-sm font-medium"><Clock className="size-4" />{wid ? d.hours : d.homeHours}</summary>
      <p className="mt-2 text-xs text-muted">{d.hoursHint}</p>
      <ActionForm action={saveWorkplaceHours} submitLabel={t.common.save} pendingLabel={t.common.loading} errors={errors} className="mt-3 grid gap-2">
        <input type="hidden" name="workplaceId" value={wid ?? "home"} />
        {[6, 0, 1, 2, 3, 4, 5].map((day) => (
          <div key={day} className="grid grid-cols-[90px_1fr] items-center gap-2">
            <span className="text-sm">{f.team.days[day]}</span>
            <input name={`d${day}`} className="input py-1.5" dir="ltr" defaultValue={dayText(wid, day)} maxLength={80} />
          </div>
        ))}
      </ActionForm>
    </details>
  );

  const PlaceFields = ({ p }: { p?: (typeof places)[number] }) => (
    <>
      {p && <input type="hidden" name="id" value={p.id} />}
      <div><label className="label">{d.name}</label><input name="name" className="input" required minLength={2} maxLength={80} defaultValue={p?.name} /></div>
      <div><label className="label">{d.address}</label><input name="address" className="input" maxLength={160} defaultValue={p?.address ?? ""} /></div>
      <div><label className="label">{d.phone}</label><input name="phone" className="input" dir="ltr" maxLength={20} defaultValue={p?.phone ?? ""} /></div>
      <div>
        <label className="label">{d.pay}</label>
        <select name="pay" className="input" defaultValue={p?.pay ?? "percent"}>
          {(["percent", "per_visit", "own"] as const).map((k) => <option key={k} value={k}>{d.pays[k]}</option>)}
        </select>
      </div>
      <div><label className="label">{d.share}</label><input name="sharePercent" type="number" min={0} max={100} step="0.5" className="input" defaultValue={p ? Number(p.sharePercent) : 50} /></div>
      <div><label className="label">{d.fee}</label><input name="perVisitFee" type="number" min={0} step="1" className="input" defaultValue={p ? Number(p.perVisitFee) : 0} /></div>
      <div>
        <label className="label">{f.team.color}</label>
        <select name="color" className="input" defaultValue={p?.color ?? "sky"}>
          {Object.keys(DOCTOR_COLORS).map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
    </>
  );

  return (
    <div className="space-y-6">
      <PageHeader title={d.title} subtitle={d.subtitle} icon={MapPinned} />

      <Section title={<span className="flex items-center gap-2"><Building2 className="size-4 text-brand-600" />{d.onKeclinic}</span>}>
        <p className="px-5 pt-3 text-xs text-muted">{d.onKeclinicHint}</p>
        {clinics.length === 0 ? (
          <p className="px-5 py-4 text-sm text-muted">{d.empty}</p>
        ) : (
          <ul className="divide-y divide-line">
            {clinics.map((w) => (
              <li key={w.orgId} className="flex items-center justify-between gap-3 px-5 py-3">
                <span className="font-medium">{w.name}</span>
                {!roleHas(w.role, "owner") && (
                  <details className="text-end">
                    <summary className="btn-ghost cursor-pointer list-none px-2 py-1 text-xs text-red-700"><LogOut className="size-3.5" />{d.leave}</summary>
                    <form action={leaveClinic} className="mt-2 flex items-center gap-2">
                      <input type="hidden" name="orgId" value={w.orgId} />
                      <span className="text-xs text-muted">{d.leaveConfirm}</span>
                      <button className="btn-outline border-red-300 px-2 py-1 text-xs text-red-700">{d.leave}</button>
                    </form>
                  </details>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>

      {!practice ? (
        <Section>
          <EmptyState icon={MapPinned} title={d.needPractice}>
            <a href="/onboarding?as=doctor" className="btn-primary">{fl.hub.createPractice}</a>
          </EmptyState>
        </Section>
      ) : (
        <>
          <Section title={practice.name}>
            <div className="p-5"><HoursForm wid={null} /></div>
          </Section>

          <Section title={<span className="flex items-center gap-2"><MapPinned className="size-4 text-brand-600" />{d.outside}</span>}>
            <p className="px-5 pt-3 text-xs text-muted">{d.outsideHint}</p>
            <div className="grid gap-4 p-5 lg:grid-cols-2">
              {places.map((p) => (
                <div key={p.id} className="space-y-3 rounded-2xl border border-line p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={cn("size-3 rounded-full", colorOf(p.color).dot)} />
                      <div>
                        <p className="font-semibold">{p.name}</p>
                        {p.address && <p className="text-xs text-muted">{p.address}</p>}
                      </div>
                    </div>
                    <span className="badge bg-amber-50 text-amber-800">
                      {p.pay === "percent" ? `${Number(p.sharePercent)}%` : p.pay === "per_visit" ? Number(p.perVisitFee) : d.pays.own}
                    </span>
                  </div>
                  <details className="rounded-xl border border-line p-3">
                    <summary className="cursor-pointer text-sm font-medium">{f.team.edit}</summary>
                    <ActionForm action={saveWorkplace} submitLabel={t.common.save} pendingLabel={t.common.loading} errors={errors} className="mt-3 grid gap-3 sm:grid-cols-2">
                      <PlaceFields p={p} />
                    </ActionForm>
                  </details>
                  <HoursForm wid={p.id} />
                  <form action={archiveWorkplace}>
                    <input type="hidden" name="id" value={p.id} />
                    <button className="btn-ghost text-xs text-red-700">{d.archive}</button>
                  </form>
                </div>
              ))}
              {places.length === 0 && <p className="text-sm text-muted">{d.empty}</p>}
            </div>
          </Section>

          <Section title={<span className="flex items-center gap-2"><Plus className="size-4 text-brand-600" />{d.add}</span>}>
            <ActionForm action={saveWorkplace} submitLabel={d.add} pendingLabel={t.common.loading} errors={errors} className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
              <PlaceFields />
            </ActionForm>
          </Section>
        </>
      )}
    </div>
  );
}
