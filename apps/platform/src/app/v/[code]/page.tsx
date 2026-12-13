import { AlertTriangle, BadgeCheck, CheckCircle2, ShieldCheck, XCircle } from "lucide-react";
import { PublicShell } from "@/components/public-shell";
import { noShowRxDict } from "@/lib/dict-noshow-rx";
import { getI18n } from "@/lib/i18n";
import { formatDate, formatDateTime, formatNumber } from "@/lib/utils";
import { dispenseRx } from "@/server/actions/noshow-rx";
import { verifyLookup } from "@/server/rx";
import { DispenseForm } from "./dispense-form";

export const metadata = { title: "Prescription check", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export const dynamic = "force-dynamic";

/** The page behind the prescription QR: the pharmacy checks it is real and marks it dispensed. */
export default async function VerifyRxPage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ done?: string }> }) {
  const [{ code }, sp, { t, f, locale }] = await Promise.all([params, searchParams, getI18n()]);
  const v = noShowRxDict[locale].verify;
  const nd = noShowRxDict[locale].rx;
  const r = await verifyLookup(code);
  if (!r) {
    return (
      <PublicShell clinic="KeClinic" langLabel={t.common.language} footer={f.booking.poweredBy}>
        <section className="card flex items-center gap-3 p-6 text-red-800"><XCircle className="size-6 shrink-0" /><p className="font-semibold">{v.notFound}</p></section>
      </PublicShell>
    );
  }
  const tz = r.timezone;
  const old = Date.now() - r.rx.issuedAt.getTime() > 30 * 86_400_000;
  const names = r.patient.trim().split(/\s+/);
  const patient = names.length > 1 ? `${names[0]} ${names[names.length - 1]![0]}.` : names[0];
  const status = r.voided
    ? { cls: "bg-red-50 text-red-800", icon: XCircle, text: v.voided }
    : r.rx.dispensedAt
      ? { cls: sp.done ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900", icon: sp.done ? CheckCircle2 : AlertTriangle, text: `${sp.done ? v.done : v.dispensed} · ${v.dispensedAt(formatDateTime(r.rx.dispensedAt, tz, locale), r.rx.dispensedBy ?? "")}` }
      : { cls: "bg-emerald-50 text-emerald-800", icon: BadgeCheck, text: v.valid };
  const Icon = status.icon;
  return (
    <PublicShell clinic={r.clinic} langLabel={t.common.language} footer={f.booking.poweredBy}>
      <h1 className="text-xl font-bold">{v.title}</h1>
      <p className={`flex items-center gap-2 rounded-xl p-4 font-semibold ${status.cls}`}><Icon className="size-5 shrink-0" />{status.text}</p>
      {old && !r.voided && <p className="flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900"><AlertTriangle className="size-4 shrink-0" />{v.old}</p>}
      <section className="card space-y-4 p-5">
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div><dt className="text-muted">{v.clinic}</dt><dd className="font-medium">{r.clinic}{r.city ? ` · ${r.city}` : ""}</dd></div>
          <div><dt className="text-muted">{v.doctor}</dt><dd className="font-medium">{r.doctor ?? "—"}</dd></div>
          <div><dt className="text-muted">{v.patient}</dt><dd className="font-medium">{patient}</dd></div>
          <div><dt className="text-muted">{v.date}</dt><dd className="font-medium">{formatDate(r.rx.issuedAt, tz, locale)} · {nd.number} {formatNumber(r.rx.number, locale)}</dd></div>
        </dl>
        <div>
          <h2 className="mb-2 text-sm font-semibold text-muted">{v.medicines}</h2>
          <ol className="space-y-2">
            {r.rx.items.map((l, i) => (
              <li key={i} className="rounded-lg border border-line p-3">
                <p className="font-semibold" dir="auto">{l.drug}</p>
                <p className="text-sm text-ink/80">{[l.dose, l.frequency, l.duration].filter(Boolean).join(" · ")}</p>
              </li>
            ))}
          </ol>
        </div>
        {!r.voided && !r.rx.dispensedAt && <DispenseForm action={dispenseRx} code={code} label={v.markDispensed} placeholder={v.pharmacy} error={v.notFound} />}
      </section>
      <p className="flex items-center justify-center gap-1.5 text-xs text-muted"><ShieldCheck className="size-3.5" />{v.note}</p>
    </PublicShell>
  );
}
