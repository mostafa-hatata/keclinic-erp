import type { Locale } from "@/lib/locale";
import Link from "next/link";
import { and, desc, eq, gte, notExists, sql } from "drizzle-orm";
import { ClipboardList, FileText, Pill, Star } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { careDictionaries } from "@/lib/dict-care";
import { formatDate } from "@/lib/utils";
import { rateVisit } from "@/server/actions/portal-care";
import { listDocuments, listRx } from "@/server/care";
import { PortalForm } from "./portal-form";

/** Portal sections: pre-visit form invite, rate recent visits, and the patient's prescriptions and reports. */
export async function PortalCare({ token, patientId, orgId, tz, locale, hasUpcoming }: { token: string; patientId: string; orgId: string; tz: string; locale: Locale; hasUpcoming: boolean }) {
  const d = careDictionaries[locale];
  const [toRate, rx, docs, [pending]] = await Promise.all([
    db
      .select({ id: schema.appointment.id, startsAt: schema.appointment.startsAt, ar: schema.service.nameAr, en: schema.service.nameEn, doctor: schema.user.name })
      .from(schema.appointment)
      .leftJoin(schema.service, eq(schema.service.id, schema.appointment.serviceId))
      .leftJoin(schema.user, eq(schema.user.id, schema.appointment.providerUserId))
      .where(
        and(
          eq(schema.appointment.patientId, patientId),
          eq(schema.appointment.organizationId, orgId),
          eq(schema.appointment.status, "completed"),
          gte(schema.appointment.startsAt, new Date(Date.now() - 30 * 86_400_000)),
          notExists(db.select({ x: sql`1` }).from(schema.visitFeedback).where(eq(schema.visitFeedback.appointmentId, schema.appointment.id))),
        ),
      )
      .orderBy(desc(schema.appointment.startsAt))
      .limit(2),
    listRx(orgId, patientId, 10),
    listDocuments(orgId, patientId, false),
    db.select({ n: sql<number>`count(*)::int` }).from(schema.intakeForm).where(and(eq(schema.intakeForm.patientId, patientId), sql`${schema.intakeForm.reviewedAt} is null`)),
  ]);
  const fd = (x: Date) => formatDate(x, tz, locale);

  return (
    <>
      {hasUpcoming && !pending?.n && (
        <Link href={`/p/${token}/intake`} className="card flex items-center gap-4 border-sky-200 bg-sky-50/60 p-5 hover:bg-sky-50">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-sky-600 text-white"><ClipboardList className="size-5" /></span>
          <span>
            <span className="block font-semibold">{d.intake.cta}</span>
            <span className="text-sm text-muted">{d.intake.ctaHint}</span>
          </span>
        </Link>
      )}

      {toRate.map((v) => (
        <section key={v.id} className="card space-y-3 p-5">
          <h2 className="flex items-center gap-2 font-semibold"><Star className="size-4 fill-amber-400 text-amber-400" />{d.feedback.portalTitle}</h2>
          <p className="text-sm text-muted">{[(locale === "ar" ? v.ar : v.en), v.doctor, fd(v.startsAt)].filter(Boolean).join(" · ")}</p>
          <PortalForm action={rateVisit} submitLabel={d.feedback.send} errors={d.errors} className="space-y-3">
            <input type="hidden" name="token" value={token} />
            <input type="hidden" name="appointmentId" value={v.id} />
            <fieldset className="grid grid-cols-5 gap-1.5">
              <legend className="sr-only">{d.feedback.portalTitle}</legend>
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n} className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border border-line p-2 text-center text-[11px] leading-tight text-muted transition has-[:checked]:border-amber-400 has-[:checked]:bg-amber-50 has-[:checked]:text-amber-900">
                  <input type="radio" name="rating" value={n} required className="sr-only" />
                  <span className="flex" dir="ltr">{Array.from({ length: n }, (_, i) => <Star key={i} className="size-3 fill-amber-400 text-amber-400" />)}</span>
                  {d.feedback.stars[n - 1]}
                </label>
              ))}
            </fieldset>
            <textarea name="comment" rows={2} maxLength={1000} placeholder={d.feedback.comment} className="input" />
            <p className="text-xs text-muted">{d.feedback.portalHint}</p>
          </PortalForm>
        </section>
      ))}

      {(rx.length > 0 || docs.length > 0) && (
        <section className="card space-y-3 p-5">
          <h2 className="flex items-center gap-2 font-semibold"><Pill className="size-4 text-brand-600" />{d.portal.myRx}</h2>
          <ul className="divide-y divide-line text-sm">
            {rx.map((r) => (
              <li key={r.rxId}>
                <Link href={`/p/${token}/rx/${r.rxId}`} className="flex items-center justify-between gap-3 py-2 hover:text-brand-700">
                  <span className="flex min-w-0 items-center gap-2"><Pill className="size-3.5 shrink-0 text-emerald-600" /><span className="truncate">{r.drugs.join(" · ")}</span></span>
                  <span className="shrink-0 text-xs text-muted">{fd(r.at)}</span>
                </Link>
              </li>
            ))}
            {docs.map((doc) => (
              <li key={doc.id}>
                <Link href={`/p/${token}/doc/${doc.id}`} className="flex items-center justify-between gap-3 py-2 hover:text-brand-700">
                  <span className="flex items-center gap-2"><FileText className="size-3.5 text-sky-600" />{d.docs.kinds[doc.kind]}</span>
                  <span className="shrink-0 text-xs text-muted">{fd(doc.createdAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
