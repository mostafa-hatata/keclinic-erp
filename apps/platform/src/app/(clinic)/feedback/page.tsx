import Link from "next/link";
import { and, desc, eq, gte } from "drizzle-orm";
import { Check, MessageSquareHeart, Star } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { PageHeader, Section } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { ratingSummary } from "@/lib/care";
import { careDictionaries } from "@/lib/dict-care";
import { getI18n } from "@/lib/i18n";
import { cn, formatDateTime, formatNumber } from "@/lib/utils";
import { markFeedbackHandled } from "@/server/actions/care";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Patient ratings" };

function Stars({ n, className }: { n: number; className?: string }) {
  return (
    <span className={cn("inline-flex", className)} aria-label={`${n}/5`}>
      {[1, 2, 3, 4, 5].map((i) => <Star key={i} className={cn("size-4", i <= Math.round(n) ? "fill-amber-400 text-amber-400" : "text-zinc-300")} />)}
    </span>
  );
}

export default async function FeedbackPage() {
  const [ctx, { locale }] = await Promise.all([requirePermission("report", "read"), getI18n()]);
  const d = careDictionaries[locale];
  const tz = ctx.settings.timezone;
  const since = new Date(Date.now() - 90 * 86_400_000);
  const rows = await db
    .select({ f: schema.visitFeedback, patient: schema.patient.fullName, doctor: schema.user.name, serviceAr: schema.service.nameAr, serviceEn: schema.service.nameEn })
    .from(schema.visitFeedback)
    .innerJoin(schema.patient, eq(schema.patient.id, schema.visitFeedback.patientId))
    .innerJoin(schema.appointment, eq(schema.appointment.id, schema.visitFeedback.appointmentId))
    .leftJoin(schema.service, eq(schema.service.id, schema.appointment.serviceId))
    .leftJoin(schema.user, eq(schema.user.id, schema.visitFeedback.providerUserId))
    .where(and(eq(schema.visitFeedback.organizationId, ctx.orgId), gte(schema.visitFeedback.createdAt, since)))
    .orderBy(desc(schema.visitFeedback.createdAt))
    .limit(500);
  const all = ratingSummary(rows.map((r) => r.f.rating));
  const unhappy = rows.filter((r) => r.f.rating <= 3 && !r.f.handledAt);
  const byDoctor = [...new Set(rows.map((r) => r.doctor ?? "—"))]
    .map((name) => ({ name, ...ratingSummary(rows.filter((r) => (r.doctor ?? "—") === name).map((r) => r.f.rating)) }))
    .sort((a, b) => b.avg - a.avg);

  const Item = ({ r }: { r: (typeof rows)[number] }) => (
    <li className="flex flex-wrap items-start justify-between gap-3 border-t border-line px-5 py-3 first:border-t-0">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2">
          <Stars n={r.f.rating} />
          <Link href={`/patients/${r.f.patientId}`} className="font-medium hover:text-brand-700">{r.patient}</Link>
          <span className="text-xs text-muted">{[r.doctor, locale === "ar" ? r.serviceAr : r.serviceEn].filter(Boolean).join(" · ")}</span>
        </p>
        <p className={cn("mt-1 text-sm", !r.f.comment && "text-muted")}>{r.f.comment ?? d.feedback.noComment}</p>
        <p className="text-xs text-muted">{formatDateTime(r.f.createdAt, tz, locale)}</p>
      </div>
      {r.f.rating <= 3 &&
        (r.f.handledAt ? (
          <span className="badge gap-1 bg-emerald-50 text-emerald-700"><Check className="size-3" />{d.feedback.handled}</span>
        ) : (
          <form action={markFeedbackHandled}>
            <input type="hidden" name="id" value={r.f.id} />
            <button className="btn-outline py-1 text-xs">{d.feedback.markHandled}</button>
          </form>
        ))}
    </li>
  );

  return (
    <div className="space-y-6">
      <PageHeader title={d.feedback.title} subtitle={d.feedback.subtitle} icon={MessageSquareHeart} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={d.feedback.avg} value={all.avg} decimals={1} locale={locale} icon={Star} tone={all.avg >= 4.5 ? "good" : all.avg >= 3.5 ? "info" : all.n ? "bad" : "info"} hint={d.feedback.period} />
        <StatCard label={d.feedback.count} value={all.n} locale={locale} icon={MessageSquareHeart} />
        <StatCard label={d.feedback.promoters} value={all.promoters} locale={locale} icon={Check} hint={d.feedback.promotersHint} tone={all.promoters >= 50 ? "good" : "info"} />
        <StatCard label={d.feedback.unhappy} value={unhappy.length} locale={locale} icon={MessageSquareHeart} tone={unhappy.length ? "bad" : "good"} />
      </div>

      {unhappy.length > 0 && (
        <Section title={d.feedback.unhappy} className="border-red-200">
          <ul>{unhappy.map((r) => <Item key={r.f.id} r={r} />)}</ul>
        </Section>
      )}

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Section title={d.feedback.byDoctor}>
          {byDoctor.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted">{d.none}</p>
          ) : (
            <ul>
              {byDoctor.map((x) => (
                <li key={x.name} className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 first:border-t-0">
                  <span className="font-medium">{x.name}</span>
                  <span className="flex items-center gap-2 text-sm tabular-nums"><Stars n={x.avg} />{formatNumber(x.avg, locale)} <span className="text-xs text-muted">({formatNumber(x.n, locale)})</span></span>
                </li>
              ))}
            </ul>
          )}
        </Section>
        <Section title={d.feedback.latest}>
          {rows.length === 0 ? <p className="px-5 py-8 text-center text-sm text-muted">{d.none}</p> : <ul>{rows.slice(0, 50).map((r) => <Item key={r.f.id} r={r} />)}</ul>}
        </Section>
      </div>
    </div>
  );
}
