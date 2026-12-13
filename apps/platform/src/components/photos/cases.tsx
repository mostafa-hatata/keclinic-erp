import Link from "next/link";
import { and, asc, desc, eq } from "drizzle-orm";
import { Columns2, ExternalLink, Globe, MessageCircle, PenLine, Trash2, Undo2 } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { Pill } from "@/components/extra/pill";
import { Section } from "@/components/ui/page-header";
import { insightsDict } from "@/lib/dict-insights";
import type { Locale } from "@/lib/dictionaries";
import { medDictionaries } from "@/lib/dict-medical";
import { can } from "@/lib/permissions";
import { formatDate } from "@/lib/utils";
import { sendConsent } from "@/server/actions/extra";
import { addCase, askPublishConsent, deleteCase, setCasePublished, withdrawCaseConsent } from "@/server/actions/photos";
import { listCases, type CaseRow } from "@/server/photos";
import type { ClinicContext } from "@/server/tenant";

const CONSENT_TONE = { none: "draft", pending: "pending", signed: "signed", withdrawn: "rejected", void: "void" } as const;

/** One before/after case with its consent and publishing controls. */
export function CaseCard({ c, ctx, locale, showPatient }: { c: CaseRow; ctx: ClinicContext; locale: Locale; showPatient?: boolean }) {
  const t = insightsDict[locale].photos;
  const r = ctx.role;
  const img = (photoId: string) => `/api/patients/${c.patientId}/photos/${photoId}`;
  const canPublish = can(r, "settings", "update");
  return (
    <li className="overflow-hidden rounded-xl border border-line bg-white">
      <div className="grid grid-cols-2 gap-px bg-line">
        {(["before", "after"] as const).map((k) => (
          <a key={k} href={img(k === "before" ? c.beforePhotoId : c.afterPhotoId)} target="_blank" rel="noopener" className="relative block bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img(k === "before" ? c.beforePhotoId : c.afterPhotoId)} alt={t[k]} loading="lazy" className="aspect-[4/5] w-full object-cover" />
            <span className="absolute start-1.5 top-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold text-white">{t[k]}</span>
          </a>
        ))}
      </div>
      <div className="space-y-2.5 p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-medium">{c.title}</p>
            {showPatient ? (
              <Link href={`/patients/${c.patientId}`} className="text-xs text-muted hover:text-brand-700">{c.patientName}</Link>
            ) : (
              <p className="text-xs text-muted">{formatDate(c.createdAt, ctx.settings.timezone, locale)}</p>
            )}
          </div>
          {c.published && c.consent === "signed" ? <Pill status="done" label={t.published} className="shrink-0 whitespace-nowrap" /> : <Pill status={CONSENT_TONE[c.consent]} label={t.consent[c.consent]} className="shrink-0 whitespace-nowrap" />}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(c.consent === "none" || c.consent === "void") && can(r, "patient", "update") && (
            <form action={askPublishConsent}>
              <input type="hidden" name="id" value={c.id} />
              <button className="btn-outline px-2.5 py-1 text-xs"><PenLine className="size-3.5" />{t.askConsent}</button>
            </form>
          )}
          {c.consent === "pending" && c.consentToken && (
            <>
              <a href={`/s/${c.consentToken}`} target="_blank" rel="noopener noreferrer" className="btn-outline px-2.5 py-1 text-xs"><PenLine className="size-3.5" />{t.signHere}</a>
              <form action={sendConsent} target="_blank">
                <input type="hidden" name="id" value={c.consentFormId ?? ""} />
                <button className="btn-outline px-2.5 py-1 text-xs"><MessageCircle className="size-3.5" />{t.sendConsent}</button>
              </form>
            </>
          )}
          {c.consent === "signed" && canPublish && ctx.features.has("mkt_website") && (
            <ActionForm action={setCasePublished} submitLabel={c.published ? t.unpublish : t.publish} pendingLabel={t.saving} errors={{ ...t.errors, default: t.errors.invalid! }} className="contents">
              <input type="hidden" name="id" value={c.id} />
              <input type="hidden" name="on" value={c.published ? "0" : "1"} />
            </ActionForm>
          )}
          {c.consent === "signed" && canPublish && !ctx.features.has("mkt_website") && (
            <p className="text-xs text-muted">
              {t.needsSite} <Link href="/marketing#mkt_website" className="font-medium text-brand-700 hover:underline">{t.openSite}</Link>
            </p>
          )}
          {(c.consent === "pending" || c.consent === "signed") && can(r, "patient", "update") && (
            <form action={withdrawCaseConsent}>
              <input type="hidden" name="id" value={c.id} />
              <button className="btn-ghost px-2 py-1 text-xs text-red-700" title={t.withdrawConfirm}><Undo2 className="size-3.5" />{t.withdraw}</button>
            </form>
          )}
          {can(r, "patient", "delete") && (
            <form action={deleteCase} className="ms-auto">
              <input type="hidden" name="id" value={c.id} />
              <button className="btn-ghost px-2 py-1 text-xs" aria-label={t.remove} title={t.remove}><Trash2 className="size-3.5" /></button>
            </form>
          )}
        </div>
      </div>
    </li>
  );
}

/** Before/after cases on the patient page, and a form to pair two record photos into a new case. */
export async function PatientCases({ ctx, patientId, locale }: { ctx: ClinicContext; patientId: string; locale: Locale }) {
  if (!can(ctx.role, "medical", "read")) return null;
  const t = insightsDict[locale].photos;
  const md = medDictionaries[locale];
  const [cases, photos, services] = await Promise.all([
    listCases(ctx.orgId, { patientId }),
    db
      .select({ id: schema.patientPhoto.id, phase: schema.patientPhoto.phase, caption: schema.patientPhoto.caption, takenAt: schema.patientPhoto.takenAt })
      .from(schema.patientPhoto)
      .where(and(eq(schema.patientPhoto.patientId, patientId), eq(schema.patientPhoto.organizationId, ctx.orgId)))
      .orderBy(desc(schema.patientPhoto.takenAt))
      .limit(60),
    db
      .select({ id: schema.service.id, nameAr: schema.service.nameAr, nameEn: schema.service.nameEn })
      .from(schema.service)
      .where(and(eq(schema.service.organizationId, ctx.orgId), eq(schema.service.active, true)))
      .orderBy(asc(schema.service.nameAr))
      .limit(200),
  ]);
  const usable = photos.filter((p) => p.phase !== "xray");
  const canWrite = can(ctx.role, "medical", "write");
  if (cases.length === 0 && (!canWrite || usable.length === 0)) return null;

  const picker = (name: string, label: string, prefer: string) => {
    const first = usable.find((p) => p.phase === prefer) ?? usable[0];
    return (
      <fieldset className="col-span-full">
        <legend className="label">{label}</legend>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {usable.map((p) => (
            <label key={p.id} className="relative shrink-0 cursor-pointer">
              <input type="radio" name={name} value={p.id} defaultChecked={p.id === first?.id} required className="peer sr-only" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/patients/${patientId}/photos/${p.id}`} alt={p.caption ?? md.phases[p.phase]} loading="lazy" className="size-20 rounded-lg object-cover opacity-70 ring-brand-600 transition peer-checked:opacity-100 peer-checked:ring-2 peer-focus-visible:ring-2" />
              <span className="absolute inset-x-1 bottom-1 truncate rounded bg-black/60 px-1 text-center text-[10px] text-white">{md.phases[p.phase]} · {formatDate(p.takenAt, ctx.settings.timezone, locale)}</span>
            </label>
          ))}
        </div>
      </fieldset>
    );
  };

  return (
    <Section
      title={<span className="flex items-center gap-2"><Columns2 className="size-4 text-brand-600" />{t.section}</span>}
      action={can(ctx.role, "settings", "update") && ctx.features.has("mkt_website") ? <Link href="/marketing/website" className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"><Globe className="size-3.5" />{insightsDict[locale].photos.site.show}<ExternalLink className="size-3" /></Link> : undefined}
    >
      {cases.length === 0 ? (
        <p className="px-5 py-4 text-sm text-muted">{t.empty}</p>
      ) : (
        <ul className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
          {cases.map((c) => <CaseCard key={c.id} c={c} ctx={ctx} locale={locale} />)}
        </ul>
      )}
      {canWrite && (
        <details className="group border-t border-line">
          <summary className="cursor-pointer list-none px-5 py-2.5 text-sm font-medium text-brand-700 hover:bg-brand-50/40">+ {t.add}</summary>
          <div className="px-5 pb-4">
            {usable.length < 2 ? (
              <p className="text-sm text-muted">{t.needPhotos}</p>
            ) : (
              <ActionForm action={addCase} submitLabel={t.save} pendingLabel={t.saving} errors={{ ...t.errors, default: t.errors.invalid! }} className="grid gap-3 sm:grid-cols-2">
                <input type="hidden" name="patientId" value={patientId} />
                {picker("beforePhotoId", t.pickBefore, "before")}
                {picker("afterPhotoId", t.pickAfter, "after")}
                <label>
                  <span className="label">{t.treatment}</span>
                  <input name="title" className="input" required maxLength={120} placeholder={t.treatmentHint} />
                </label>
                <label>
                  <span className="label">{t.service}</span>
                  <select name="serviceId" className="input" defaultValue="">
                    <option value="">{t.noService}</option>
                    {services.map((s) => <option key={s.id} value={s.id}>{locale === "ar" ? s.nameAr : s.nameEn}</option>)}
                  </select>
                </label>
                <label className="col-span-full">
                  <span className="label">{t.caption}</span>
                  <input name="caption" className="input" maxLength={240} />
                </label>
                <p className="col-span-full text-xs text-muted">{t.photoNote}</p>
              </ActionForm>
            )}
          </div>
        </details>
      )}
    </Section>
  );
}
