import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { AlertTriangle, ArrowRight, Pill, Star, Trash2 } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { KeepForm } from "@/components/care/keep-form";
import { PageHeader, Section } from "@/components/ui/page-header";
import { careDictionaries } from "@/lib/dict-care";
import { getI18n } from "@/lib/i18n";
import { formatDate } from "@/lib/utils";
import { createPrescription, deleteRxFavorite } from "@/server/actions/care";
import { listRx } from "@/server/care";
import { requirePermission } from "@/server/tenant";
import { keChatReady } from "@/server/no-show";
import { noShowRxDict } from "@/lib/dict-noshow-rx";

export const metadata = { title: "Prescription" };

export default async function NewRxPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ fav?: string }> }) {
  const [ctx, { locale }, { id }, sp] = await Promise.all([requirePermission("medical", "write"), getI18n(), params, searchParams]);
  const d = careDictionaries[locale];
  const [[p], [profile], favorites, previous] = await Promise.all([
    db.select().from(schema.patient).where(and(eq(schema.patient.id, id), eq(schema.patient.organizationId, ctx.orgId))).limit(1),
    db.select({ allergies: schema.medicalProfile.allergies }).from(schema.medicalProfile).where(and(eq(schema.medicalProfile.patientId, id), eq(schema.medicalProfile.organizationId, ctx.orgId))).limit(1),
    db.select().from(schema.rxFavorite).where(and(eq(schema.rxFavorite.organizationId, ctx.orgId), eq(schema.rxFavorite.userId, ctx.user.id))).orderBy(desc(schema.rxFavorite.createdAt)),
    listRx(ctx.orgId, id, 10),
  ]);
  const [waReady, nd] = [await keChatReady(ctx.orgId), noShowRxDict[locale]];
  if (!p) notFound();
  const fav = favorites.find((f) => f.id === sp.fav);
  const prefill = fav?.items ?? [];
  const rows = Math.max(5, prefill.length + 2);
  const allergies = profile?.allergies ?? [];
  const tz = ctx.settings.timezone;

  return (
    <div className="space-y-6">
      <PageHeader title={`${d.rx.new} · ${p.fullName}`} icon={Pill}>
        <Link href={`/patients/${id}`} className="btn-outline"><ArrowRight className="size-4 rtl:rotate-0 ltr:rotate-180" />{d.back}</Link>
      </PageHeader>

      {allergies.length > 0 && (
        <p className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-800"><AlertTriangle className="size-4" />{d.rx.allergiesLine}: {allergies.join("، ")}</p>
      )}

      {favorites.length > 0 && (
        <Section title={d.rx.favorites}>
          <ul className="flex flex-wrap gap-2 p-4">
            {favorites.map((f) => (
              <li key={f.id} className="flex items-center gap-1 rounded-full bg-brand-50 ps-3 pe-1 py-1 text-sm ring-1 ring-brand-100">
                <Star className="size-3.5 text-amber-500" />
                <Link href={`?fav=${f.id}`} className="font-medium hover:text-brand-700">{f.name}</Link>
                <span className="text-xs text-muted">({f.items.length})</span>
                <form action={deleteRxFavorite}>
                  <input type="hidden" name="id" value={f.id} />
                  <button className="btn-ghost px-1 py-0.5" aria-label={d.rx.deleteFavorite}><Trash2 className="size-3.5 text-zinc-400" /></button>
                </form>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title={d.rx.title}>
        <KeepForm key={fav?.id ?? "blank"} action={createPrescription} submitLabel={d.rx.issue} pendingLabel={d.saving} errors={d.errors} className="space-y-4 p-5">
          <input type="hidden" name="patientId" value={id} />
          <div className="space-y-2">
            <div className="hidden grid-cols-[2fr_1fr_1fr_1fr] gap-2 text-xs font-medium text-muted sm:grid">
              <span>{d.rx.drug}</span><span>{d.rx.dose}</span><span>{d.rx.frequency}</span><span>{d.rx.duration}</span>
            </div>
            {Array.from({ length: rows }, (_, i) => {
              const l = prefill[i];
              return (
                <div key={i} className="grid gap-2 sm:grid-cols-[2fr_1fr_1fr_1fr]">
                  <input name="drug" className="input" dir="auto" placeholder={d.rx.drug} defaultValue={l?.drug} aria-label={d.rx.drug} />
                  <input name="dose" className="input" placeholder={d.rx.dose} defaultValue={l?.dose} aria-label={d.rx.dose} />
                  <input name="frequency" className="input" placeholder={d.rx.frequency} defaultValue={l?.frequency} aria-label={d.rx.frequency} />
                  <input name="duration" className="input" placeholder={d.rx.duration} defaultValue={l?.duration} aria-label={d.rx.duration} />
                </div>
              );
            })}
          </div>
          <label className="block space-y-1 text-sm"><span className="font-medium">{d.rx.notes}</span><textarea name="notes" rows={2} className="input" /></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1 text-sm"><span className="font-medium">{d.rx.followUp}</span><input type="date" name="followUp" className="input" /></label>
            <label className="block space-y-1 text-sm"><span className="font-medium">{d.rx.saveAs}</span><input name="saveAs" className="input" placeholder={d.rx.saveAsHint} /></label>
          </div>
          <div className="space-y-2 rounded-xl bg-emerald-50/60 p-3 text-sm ring-1 ring-emerald-100">
            {waReady ? (
              <>
                <label className="flex items-center gap-2"><input type="checkbox" name="sendWhatsApp" defaultChecked={Boolean(p.phone)} disabled={!p.phone} className="size-4" />{nd.rx.sendOnCreate}</label>
                <label className="flex items-center gap-2"><input type="checkbox" name="reminders" disabled={!p.phone} className="size-4" />{nd.rx.reminders}</label>
                {!p.phone && <p className="text-xs text-muted">{nd.rx.noPhone}</p>}
              </>
            ) : (
              <p className="flex flex-wrap items-center justify-between gap-2 text-muted">{nd.rx.needsKeChat}<Link href="/integrations/kechat" className="btn-outline px-2 py-1 text-xs">{nd.risk.connectKeChat}</Link></p>
            )}
          </div>
          {allergies.length > 0 && (
            <label className="flex items-center gap-2 text-sm text-red-800"><input type="checkbox" name="confirmAllergy" className="size-4" />{d.rx.confirmAllergy}</label>
          )}
        </KeepForm>
      </Section>

      {previous.length > 0 && (
        <Section title={d.rx.recent}>
          <ul>
            {previous.map((r) => (
              <li key={r.rxId} className="border-t border-line first:border-t-0">
                <Link href={`/patients/${id}/rx/${r.rxId}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-brand-50/40">
                  <span className="truncate text-sm">{r.drugs.join(" · ")}</span>
                  <span className="shrink-0 text-xs text-muted">{formatDate(r.at, tz, locale)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}
