import { notFound } from "next/navigation";
import { BadgeCheck, Clock, CreditCard, Hourglass, Landmark, ShieldCheck, Store, XCircle } from "lucide-react";
import { PublicShell } from "@/components/public-shell";
import { paymentsDict } from "@/lib/dict-payments";
import { getI18n } from "@/lib/i18n";
import { intlTag } from "@/lib/locale";
import { formatMoney } from "@/lib/utils";
import { payWithFawry, payWithPaymob, sendInstapayProof } from "@/server/actions/payments";
import { linkByToken } from "@/server/payments/links";
import { CopyText, InstapayForm, PayButton } from "./pay-forms";

export const metadata = { title: "Pay", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** The patient's payment page, opened from a link the clinic or the WhatsApp assistant sent. */
export default async function PayPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ m?: string; back?: string }> }) {
  const [{ token }, sp, { t, f, locale }] = await Promise.all([params, searchParams, getI18n()]);
  const ctx = await linkByToken(token);
  if (!ctx) notFound();
  const d = paymentsDict[locale];
  const { link, clinic } = ctx;
  const amount = formatMoney(link.amount, link.currency, locale);
  const shell = (children: React.ReactNode) => (
    <PublicShell clinic={clinic.name} langLabel={t.common.language} footer={f.booking.poweredBy}>
      <section className="card p-5">
        <p className="text-sm text-muted">{link.description}</p>
        <p className="mt-1 text-3xl font-bold tabular-nums">{amount}</p>
        <p className="mt-1 text-xs text-muted">{ctx.patient.fullName}</p>
      </section>
      {children}
    </PublicShell>
  );
  const box = (icon: React.ReactNode, title: string, hint: string, tone: string) =>
    shell(
      <section className={`card flex items-start gap-3 p-6 ${tone}`}>
        {icon}
        <div>
          <p className="text-lg font-semibold">{title}</p>
          <p className="mt-1 text-sm text-muted">{hint}</p>
        </div>
      </section>,
    );

  if (link.status === "paid") return box(<BadgeCheck className="size-7 shrink-0 text-emerald-600" />, d.pay.paidTitle, d.pay.paidHint, "");
  if (link.status === "pending_review") return box(<Hourglass className="size-7 shrink-0 text-amber-600" />, d.pay.reviewTitle, d.pay.reviewHint, "");
  if (link.status === "expired") return box(<Clock className="size-7 shrink-0 text-zinc-500" />, d.pay.expiredTitle, d.pay.expiredHint, "");
  if (link.status === "cancelled") return box(<XCircle className="size-7 shrink-0 text-zinc-500" />, d.pay.cancelledTitle, d.pay.expiredHint, "");
  if (!ctx.providers.length) return box(<Store className="size-7 shrink-0 text-zinc-500" />, d.pay.noMethods, clinic.phone ?? "", "");

  const until = new Intl.DateTimeFormat(intlTag(locale), { dateStyle: "medium", timeStyle: "short", timeZone: clinic.timezone }).format(link.expiresAt);
  const paymob = ctx.providers.find((a) => a.provider === "paymob");
  const fawry = ctx.providers.find((a) => a.provider === "fawry");
  const ip = ctx.providers.find((a) => a.provider === "instapay");

  return shell(
    <>
      {sp.back === "paymob" && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{d.pay.back}</p>}
      <p className="text-sm text-muted">{d.pay.expires} {until}</p>
      <h1 className="text-lg font-semibold">{d.pay.choose}</h1>

      {paymob && (
        <section className="card space-y-3 p-5">
          <h2 className="flex items-center gap-2 font-semibold"><CreditCard className="size-5 text-brand-600" />{d.pay.paymob}</h2>
          <p className="text-sm text-muted">{d.pay.paymobHint}</p>
          <PayButton action={payWithPaymob} token={token} label={`${d.pay.go} · ${amount}`} errors={d.errors} />
        </section>
      )}

      {fawry && (
        <section className="card space-y-3 p-5">
          <h2 className="flex items-center gap-2 font-semibold"><Store className="size-5 text-amber-500" />{d.pay.fawry}</h2>
          {ctx.fawryRef ? (
            <div className="space-y-2 rounded-xl bg-amber-50 p-4">
              <p className="text-sm">{d.pay.fawryCode}</p>
              <p className="flex items-center gap-2 text-3xl font-bold tracking-widest tabular-nums" dir="ltr">{ctx.fawryRef}<CopyText text={ctx.fawryRef} label={d.pay.copy} /></p>
              <p className="text-sm text-muted">{d.pay.fawryHow}</p>
            </div>
          ) : (
            <>
              <p className="text-sm text-muted">{d.pay.fawryHint}</p>
              <PayButton action={payWithFawry} token={token} label={d.pay.fawryCode} errors={d.errors} className="btn-outline w-full py-3 text-base" />
            </>
          )}
        </section>
      )}

      {ip && (
        <section className="card space-y-4 p-5">
          <h2 className="flex items-center gap-2 font-semibold"><Landmark className="size-5 text-purple-700" />{d.pay.instapay}</h2>
          <p className="text-sm text-muted">{d.pay.instapayHint}</p>
          <dl className="space-y-2 rounded-xl bg-purple-50/60 p-4 text-sm">
            <dt className="text-muted">{d.pay.sendTo}</dt>
            {ip.config.ipa && <dd className="flex items-center justify-between gap-2"><span className="font-semibold" dir="ltr">{ip.config.ipa}</span><CopyText text={ip.config.ipa} label={d.pay.copy} /></dd>}
            {ip.config.phone && <dd className="flex items-center justify-between gap-2"><span className="font-semibold" dir="ltr">{ip.config.phone}</span><CopyText text={ip.config.phone} label={d.pay.copy} /></dd>}
            {ip.config.accountName && <dd>{d.pay.accountName}: <b>{ip.config.accountName}</b></dd>}
            <dd className="font-semibold tabular-nums">{d.pay.amount}: {amount}</dd>
          </dl>
          {ip.config.link && <a href={ip.config.link} target="_blank" rel="noopener noreferrer" className="btn-outline w-full">{d.pay.openApp}</a>}
          <InstapayForm action={sendInstapayProof} token={token} l={d.pay} errors={d.errors} />
        </section>
      )}

      <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted"><ShieldCheck className="size-3.5" />{d.pay.secure}</p>
    </>,
  );
}
