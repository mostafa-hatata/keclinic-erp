import Link from "next/link";
import { redirect } from "next/navigation";
import { and, asc, desc, eq, inArray, isNull, isNotNull, or } from "drizzle-orm";
import { HeartPulse } from "lucide-react";
import { db, SPECIALTIES, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { Section } from "@/components/ui/page-header";
import { secretaryDict } from "@/lib/dict-secretary";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { cn, formatDateTime } from "@/lib/utils";
import { deleteFollowupRule, reviewFollowup, saveFollowupRule } from "@/server/actions/secretary";
import { ensureFollowupRules } from "@/server/secretary/followups";
import { secretarySettings } from "@/server/secretary/usage";
import { requireClinic } from "@/server/tenant";
import { SecretaryHeader } from "../_bits";

export const metadata = { title: "Post-visit follow-ups" };

const tone: Record<string, string> = {
  ok: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  concern: "bg-amber-50 text-amber-800 ring-amber-200",
  urgent: "bg-red-50 text-red-700 ring-red-200",
  none: "bg-zinc-50 text-zinc-600 ring-zinc-200",
};

export default async function FollowupsPage() {
  const [ctx, { locale }] = await Promise.all([requireClinic(), getI18n()]);
  if (!ctx.features.has("ai_secretary")) redirect("/secretary");
  if (!can(ctx.role, "medical", "read") && !can(ctx.role, "appointment", "read_all")) redirect("/dashboard");
  const d = secretaryDict[locale];
  const f = d.follow;
  const tz = ctx.settings.timezone;
  const manage = can(ctx.role, "settings", "update");
  const allDoctors = can(ctx.role, "appointment", "read_all");
  await ensureFollowupRules(ctx.orgId);
  const F = schema.followupSend;
  const mine = allDoctors ? undefined : or(eq(F.doctorUserId, ctx.user.id), isNull(F.doctorUserId));
  const base = () =>
    db
      .select({ f: F, patient: schema.patient.fullName, service: schema.service.nameAr, serviceEn: schema.service.nameEn, doctor: schema.user.name })
      .from(F)
      .innerJoin(schema.patient, eq(schema.patient.id, F.patientId))
      .innerJoin(schema.appointment, eq(schema.appointment.id, F.appointmentId))
      .leftJoin(schema.service, eq(schema.service.id, schema.appointment.serviceId))
      .leftJoin(schema.user, eq(schema.user.id, F.doctorUserId));
  const [flagged, recent, rules, settings] = await Promise.all([
    base().where(and(eq(F.organizationId, ctx.orgId), inArray(F.replyFlag, ["concern", "urgent"]), isNull(F.reviewedAt), mine)).orderBy(desc(F.repliedAt)).limit(50),
    base().where(and(eq(F.organizationId, ctx.orgId), eq(F.status, "sent"), isNotNull(F.sentAt), mine)).orderBy(desc(F.sentAt)).limit(30),
    manage ? db.select().from(schema.followupRule).where(eq(schema.followupRule.organizationId, ctx.orgId)).orderBy(asc(schema.followupRule.specialty), asc(schema.followupRule.afterDays)) : Promise.resolve([]),
    secretarySettings(ctx.orgId),
  ]);
  const svc = (r: { service: string | null; serviceEn: string | null }) => (locale === "ar" ? r.service : r.serviceEn) ?? "";
  const specialtyName = (k: string | null) => (k ? (SPECIALTIES.find((s) => s.key === k)?.[locale === "ar" ? "nameAr" : "nameEn"] ?? k) : f.allSpecialties);

  return (
    <div className="space-y-6">
      <SecretaryHeader ctx={ctx} locale={locale} />
      {!settings.followUps && <p className="rounded-xl bg-amber-50 px-4 py-2 text-sm text-amber-900 ring-1 ring-amber-200">{f.off}</p>}

      <Section title={<span className="flex items-center gap-2"><HeartPulse className="size-4 text-red-600" />{f.flagged}</span>}>
        <p className="px-5 pt-3 text-sm text-muted">{f.flaggedHint}</p>
        {flagged.length === 0 ? (
          <p className="p-5 text-sm text-muted">{f.none}</p>
        ) : (
          <ul className="divide-y divide-line">
            {flagged.map((r) => (
              <li key={r.f.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <span className={cn("badge ring-1", tone[r.f.replyFlag ?? "none"])}>{f.status[(r.f.replyFlag ?? "none") as keyof typeof f.status]}</span>
                <div className="min-w-0 flex-1">
                  <Link href={`/patients/${r.f.patientId}`} className="font-medium hover:underline">{r.patient}</Link>
                  <span className="ms-2 text-xs text-muted">{svc(r)}{r.doctor ? ` · ${r.doctor}` : ""}</span>
                  <p className="text-sm" dir="auto">{r.f.replySummary}</p>
                </div>
                <span className="text-xs text-muted">{r.f.repliedAt ? formatDateTime(r.f.repliedAt, tz, locale) : ""}</span>
                <form action={reviewFollowup}>
                  <input type="hidden" name="id" value={r.f.id} />
                  <button className="btn-outline px-3 py-1.5 text-xs">{f.reviewed}</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={f.recent}>
        {recent.length === 0 ? (
          <p className="p-5 text-sm text-muted">—</p>
        ) : (
          <ul className="divide-y divide-line">
            {recent.map((r) => (
              <li key={r.f.id} className="flex flex-wrap items-center gap-3 px-5 py-2.5 text-sm">
                <span className={cn("badge ring-1", tone[r.f.replyFlag ?? "none"])}>{f.status[(r.f.replyFlag ?? "none") as keyof typeof f.status]}</span>
                <span className="font-medium">{r.patient}</span>
                <span className="text-muted">{svc(r)}</span>
                <span className="flex-1 truncate text-muted" dir="auto">{r.f.replySummary ?? ""}</span>
                <span className="text-xs text-muted">{f.sentOn} {r.f.sentAt ? formatDateTime(r.f.sentAt, tz, locale) : ""}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {manage && (
        <Section title={f.rules}>
          <p className="px-5 pt-3 text-sm text-muted">{f.rulesHint}</p>
          <div className="space-y-3 p-5">
            {[...rules, null].map((r) => (
              <div key={r?.id ?? "new"} className="rounded-xl p-3 ring-1 ring-line">
                <ActionForm action={saveFollowupRule} submitLabel={r ? f.save : f.add} pendingLabel="…" errors={d.errors} success="✓" className="grid gap-3 sm:grid-cols-[8rem_12rem_1fr]">
                  {r && <input type="hidden" name="id" value={r.id} />}
                  <label className="text-xs text-muted">
                    {f.afterDays}
                    <input name="afterDays" type="number" min={1} max={60} defaultValue={r?.afterDays ?? 1} className="input mt-1" />
                  </label>
                  <label className="text-xs text-muted">
                    {f.specialty}
                    <select name="specialty" defaultValue={r?.specialty ?? ""} className="input mt-1">
                      <option value="">{f.allSpecialties}</option>
                      {SPECIALTIES.map((s) => <option key={s.key} value={s.key}>{specialtyName(s.key)}</option>)}
                    </select>
                  </label>
                  <label className="text-xs text-muted sm:row-span-2">
                    {f.message}
                    <textarea name="message" rows={3} defaultValue={r?.message ?? ""} className="input mt-1" dir="auto" required maxLength={1000} />
                  </label>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={r?.active ?? true} className="size-4 accent-brand-500" />{f.active}</label>
                </ActionForm>
                {r && (
                  <form action={deleteFollowupRule} className="mt-1">
                    <input type="hidden" name="id" value={r.id} />
                    <button className="text-xs text-red-700 hover:underline">{f.remove}</button>
                  </form>
                )}
              </div>
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}
