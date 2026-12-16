import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, gt, ne } from "drizzle-orm";
import { CalendarCheck2, CalendarPlus, CheckCircle2, FileUp, Package, Phone, Receipt, ShieldCheck } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { PublicShell } from "@/components/public-shell";
import { getI18n } from "@/lib/i18n";
import { cn, formatDate, formatDateTime, formatMoney } from "@/lib/utils";
import { cancelFromPortal } from "@/server/actions/public";
import { publicClinic } from "@/server/booking";
import { CancelButton } from "./cancel-button";
import { ConfirmButton } from "./confirm-button";
import { confirmFromPortal } from "@/server/actions/noshow-rx";
import { noShowRxDict } from "@/lib/dict-noshow-rx";
import { PortalCare } from "@/components/care/portal-care";
import { careDictionaries } from "@/lib/dict-care";
import { paymentsDict } from "@/lib/dict-payments";
import { workflowDict } from "@/lib/dict-workflow";

export const metadata = { title: "My visits", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export const dynamic = "force-dynamic";

export default async function PortalPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ booked?: string; cancelled?: string; intake?: string; rated?: string; moved?: string; confirmed?: string }> }) {
  const [{ token }, sp, { t, m, f, locale }] = await Promise.all([params, searchParams, getI18n()]);
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) notFound();
  const [p] = await db.select().from(schema.patient).where(eq(schema.patient.portalToken, token)).limit(1);
  if (!p) notFound();
  const [org] = await db
    .select({ name: schema.organization.name, slug: schema.organization.slug, settings: schema.clinicSettings })
    .from(schema.organization)
    .innerJoin(schema.clinicSettings, eq(schema.clinicSettings.organizationId, schema.organization.id))
    .where(eq(schema.organization.id, p.organizationId))
    .limit(1);
  if (!org || org.settings.plan === "suspended") notFound();
  const clinic = org.slug ? await publicClinic(org.slug) : null;
  const tz = org.settings.timezone;
  const cur = org.settings.currency;

  const [visits, packages, invoices, payLinks] = await Promise.all([
    db
      .select({ a: schema.appointment, serviceAr: schema.service.nameAr, serviceEn: schema.service.nameEn, doctor: schema.user.name })
      .from(schema.appointment)
      .leftJoin(schema.service, eq(schema.service.id, schema.appointment.serviceId))
      .leftJoin(schema.user, eq(schema.user.id, schema.appointment.providerUserId))
      .where(and(eq(schema.appointment.patientId, p.id), eq(schema.appointment.organizationId, p.organizationId)))
      .orderBy(desc(schema.appointment.startsAt))
      .limit(60),
    db.select().from(schema.patientPackage).where(and(eq(schema.patientPackage.patientId, p.id), eq(schema.patientPackage.organizationId, p.organizationId))).orderBy(desc(schema.patientPackage.purchasedAt)),
    db
      .select()
      .from(schema.invoice)
      .where(and(eq(schema.invoice.patientId, p.id), eq(schema.invoice.organizationId, p.organizationId), ne(schema.invoice.status, "void")))
      .orderBy(desc(schema.invoice.issuedAt))
      .limit(30),
    db
      .select({ token: schema.paymentLink.token, amount: schema.paymentLink.amount, currency: schema.paymentLink.currency, description: schema.paymentLink.description })
      .from(schema.paymentLink)
      .where(and(eq(schema.paymentLink.patientId, p.id), eq(schema.paymentLink.organizationId, p.organizationId), eq(schema.paymentLink.status, "pending"), gt(schema.paymentLink.expiresAt, new Date())))
      .orderBy(desc(schema.paymentLink.createdAt))
      .limit(5),
  ]);
  const pt = f.portal;
  const cd = careDictionaries[locale];
  const nr = noShowRxDict[locale];
  const now = new Date();
  const upcoming = visits.filter((v) => v.a.startsAt >= now && (v.a.status === "booked" || v.a.status === "confirmed")).reverse();
  const past = visits.filter((v) => v.a.status === "completed").slice(0, 10);
  const balance = invoices.reduce((s, i) => s + (Number(i.total) - Number(i.paid)), 0);
  const svc = (v: (typeof visits)[number]) => (locale === "ar" ? v.serviceAr : v.serviceEn) ?? "—";

  return (
    <PublicShell clinic={org.name} langLabel={t.common.language} footer={f.booking.poweredBy}>
      {sp.booked && <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-emerald-800"><CheckCircle2 className="size-5 shrink-0" />{pt.booked}</p>}
      {sp.cancelled && <p className="rounded-xl bg-zinc-100 p-4 text-zinc-700">{pt.cancelled}</p>}
      {sp.confirmed && <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-emerald-800"><CheckCircle2 className="size-5 shrink-0" />{nr.portal.thanks}</p>}
      {payLinks.map((l) => (
        <Link key={l.token} href={`/pay/${l.token}`} className="flex items-center justify-between gap-3 rounded-xl bg-amber-50 p-4 text-amber-900 ring-1 ring-amber-200">
          <span><span className="block font-semibold">{paymentsDict[locale].pay.title}: {formatMoney(l.amount, l.currency, locale)}</span><span className="text-sm">{l.description}</span></span>
          <span className="btn-primary px-3 py-1.5 text-xs">{paymentsDict[locale].pay.go}</span>
        </Link>
      ))}
      {(sp.intake || sp.rated || sp.moved) && (
        <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-emerald-800"><CheckCircle2 className="size-5 shrink-0" />{sp.intake ? cd.intake.thanks : sp.rated ? cd.feedback.thanks : cd.reschedule.done}</p>
      )}

      <section className="card p-5">
        <h1 className="text-2xl font-bold">{pt.hello(p.fullName.split(/\s+/)[0]!)}</h1>
        <p className="text-muted">{pt.subtitle}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {clinic?.open && org.slug && <Link href={`/book/${org.slug}`} className="btn-primary"><CalendarPlus className="size-4" />{pt.bookAgain}</Link>}
          {org.settings.phone && <a href={`tel:${org.settings.phone}`} className="btn-outline"><Phone className="size-4" />{pt.call}</a>}
          <Link href={`/p/${token}/upload`} className="btn-outline"><FileUp className="size-4" />{workflowDict[locale].uploads.portalTitle}</Link>
        </div>
      </section>

      <section className="card space-y-3 p-5">
        <h2 className="flex items-center gap-2 font-semibold"><CalendarCheck2 className="size-4 text-brand-600" />{pt.upcoming}</h2>
        {upcoming.length === 0 && <p className="text-sm text-muted">{pt.none}</p>}
        <ul className="space-y-2">
          {upcoming.map((v) => (
            <li key={v.a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line p-3">
              <div>
                <p className="font-medium">{formatDateTime(v.a.startsAt, tz, locale)}</p>
                <p className="text-sm text-muted">{svc(v)}{v.doctor ? ` · ${v.doctor}` : ""}</p>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                {v.a.status === "booked" && <ConfirmButton action={confirmFromPortal} token={token} id={v.a.id} label={nr.portal.confirm} error={m.errors.default} />}
                {v.a.status === "confirmed" && <span className="badge bg-emerald-50 text-emerald-800">{nr.portal.confirmed}</span>}
                {v.a.providerUserId && v.a.startsAt.getTime() - now.getTime() > 2 * 3_600_000 && (
                  <Link href={`/p/${token}/reschedule/${v.a.id}`} className="btn-ghost px-2 py-1 text-xs text-brand-700">{cd.reschedule.button}</Link>
                )}
                <CancelButton action={cancelFromPortal} token={token} id={v.a.id} label={pt.cancel} errors={{ ...m.errors, ...f.errors }} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <PortalCare token={token} patientId={p.id} orgId={p.organizationId} tz={tz} locale={locale} hasUpcoming={upcoming.length > 0} />

      {packages.length > 0 && (
        <section className="card space-y-3 p-5">
          <h2 className="flex items-center gap-2 font-semibold"><Package className="size-4 text-brand-600" />{pt.packages}</h2>
          <ul className="space-y-2">
            {packages.map((k) => {
              const left = k.sessionsTotal - k.sessionsUsed;
              return (
                <li key={k.id} className="rounded-xl border border-line p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium">{k.name}</p>
                    <span className={cn("badge", left > 0 && k.status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-600")}>{pt.left(left)}</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-100"><div className="h-full rounded-full bg-brand-500" style={{ width: `${(k.sessionsUsed / Math.max(1, k.sessionsTotal)) * 100}%` }} /></div>
                  {k.expiresAt && <p className="mt-1 text-xs text-muted">{pt.expires} {formatDate(k.expiresAt, tz, locale)}</p>}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="card space-y-3 p-5">
        <h2 className="flex items-center gap-2 font-semibold"><Receipt className="size-4 text-brand-600" />{pt.invoices}</h2>
        <p className={cn("rounded-xl p-3 text-sm font-medium", balance > 0 ? "bg-amber-50 text-amber-900" : "bg-emerald-50 text-emerald-800")}>
          {balance > 0 ? `${pt.balance}: ${formatMoney(balance, cur, locale, true)}` : pt.noBalance}
        </p>
        <ul className="divide-y divide-line text-sm">
          {invoices.map((i) => (
            <li key={i.id} className="flex items-center justify-between py-2">
              <span>#{i.number} · {formatDate(i.issuedAt, tz, locale)}</span>
              <span className="tabular-nums">{formatMoney(i.total, cur, locale, true)} <span className="text-xs text-muted">({m.invoices.statuses[i.status]})</span></span>
            </li>
          ))}
        </ul>
      </section>

      {past.length > 0 && (
        <section className="card space-y-3 p-5">
          <h2 className="font-semibold">{pt.past}</h2>
          <ul className="divide-y divide-line text-sm">
            {past.map((v) => (
              <li key={v.a.id} className="flex justify-between py-2"><span>{svc(v)}</span><span className="text-muted">{formatDate(v.a.startsAt, tz, locale)}</span></li>
            ))}
          </ul>
        </section>
      )}

      <p className="flex items-center justify-center gap-1.5 text-xs text-muted"><ShieldCheck className="size-3.5" />{pt.keepPrivate}</p>
    </PublicShell>
  );
}
