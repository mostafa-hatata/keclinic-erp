import Link from "next/link";
import { ArrowLeft, ArrowRight, CreditCard, Landmark, ReceiptText, Store, Wallet } from "lucide-react";
import { ActionForm } from "@/components/action-form";
import { PageHeader } from "@/components/ui/page-header";
import { paymentsDict } from "@/lib/dict-payments";
import { getI18n } from "@/lib/i18n";
import { PROVIDERS_BY_COUNTRY, type Country } from "@/lib/payments";
import { can } from "@/lib/permissions";
import { saveRulesAction, savePaymentAccount } from "@/server/actions/payments";
import { paymentAccounts, paymentRules } from "@/server/payments/accounts";
import { hookUrl } from "@/server/payments/providers";
import { requireClinic } from "@/server/tenant";

export const metadata = { title: "Online payments" };

const SIGNUP = { paymob: "https://paymob.com", fawry: "https://fawry.com/fawrypay", instapay: "https://www.instapay.eg" };

export default async function PaymentSettingsPage() {
  const [ctx, { t, locale }] = await Promise.all([requireClinic(), getI18n()]);
  const d = paymentsDict[locale];
  const s = d.settings;
  const Back = locale === "ar" ? ArrowRight : ArrowLeft;
  const country = ctx.settings.country as Country;
  const manage = can(ctx.role, "settings", "update");
  const [accounts, rules] = await Promise.all([paymentAccounts(ctx.orgId), paymentRules(ctx.orgId)]);
  const acc = (p: string) => accounts.find((a) => a.provider === p);
  const offered = PROVIDERS_BY_COUNTRY[country];
  const set = (v: string | undefined) => (v ? "••••••••" : "");
  const errors = d.errors;

  const Head = ({ icon: Icon, title, hint, provider }: { icon: typeof CreditCard; title: string; hint: string; provider: keyof typeof SIGNUP }) => (
    <div className="space-y-1">
      <h2 className="flex items-center gap-2 font-semibold"><Icon className="size-5 text-brand-600" />{title}</h2>
      <p className="text-sm text-muted">{hint}</p>
      {acc(provider)?.lastError && <p className="text-xs text-red-700">{s.lastError}: <span dir="ltr">{acc(provider)!.lastError}</span></p>}
      {provider !== "instapay" && <a href={SIGNUP[provider]} target="_blank" rel="noopener noreferrer" className="text-xs text-brand-700 hover:underline">{s.signup}</a>}
    </div>
  );
  const Enabled = ({ on }: { on: boolean }) => (
    <label className="col-span-full flex items-center gap-2 text-sm font-medium"><input type="checkbox" name="enabled" defaultChecked={on} className="size-4" />{s.enabled}</label>
  );
  const Hook = ({ provider }: { provider: "paymob" | "fawry" }) =>
    acc(provider) ? (
      <div className="col-span-full rounded-xl bg-zinc-50 p-3 text-xs">
        <p className="font-medium">{s.webhook}</p>
        <p className="mt-1 break-all font-mono" dir="ltr">{hookUrl(provider, acc(provider)!.hookToken)}</p>
        <p className="mt-1 text-muted">{s.webhookHint}</p>
      </div>
    ) : null;

  return (
    <div className="space-y-6">
      <Link href="/integrations" className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink"><Back className="size-4" />{t.common.back}</Link>
      <PageHeader title={s.title} subtitle={s.subtitle} icon={Wallet}>
        <Link href="/finance/online" className="btn-outline"><ReceiptText className="size-4" />{d.page.title}</Link>
      </PageHeader>
      <fieldset disabled={!manage} className="space-y-6">
        {offered.includes("paymob") && (
          <section className="card space-y-4 p-5">
            <Head icon={CreditCard} title={s.paymob.t} hint={s.paymob.h} provider="paymob" />
            <ActionForm action={savePaymentAccount} submitLabel={s.save} pendingLabel="…" errors={errors} success={s.saved} className="grid gap-3 sm:grid-cols-2">
              <input type="hidden" name="provider" value="paymob" />
              <Enabled on={acc("paymob")?.enabled ?? true} />
              <div><label className="label">{s.paymob.publicKey}</label><input name="publicKey" className="input font-mono" dir="ltr" defaultValue={acc("paymob")?.config.publicKey ?? ""} placeholder={country === "SA" ? "sau_pk_test_…" : "egy_pk_test_…"} /></div>
              <div><label className="label">{s.paymob.ids}</label><input name="integrationIds" className="input font-mono" dir="ltr" defaultValue={(acc("paymob")?.config.integrationIds ?? []).join(", ")} placeholder="123456, 234567" /><p className="mt-1 text-xs text-muted">{s.paymob.idsHint}</p></div>
              <div><label className="label">{s.paymob.secretKey}</label><input name="secretKey" type="password" className="input font-mono" dir="ltr" autoComplete="off" placeholder={set(acc("paymob")?.secrets.secretKey) || "egy_sk_…"} /><p className="mt-1 text-xs text-muted">{s.keep}</p></div>
              <div><label className="label">{s.paymob.hmac}</label><input name="hmacSecret" type="password" className="input font-mono" dir="ltr" autoComplete="off" placeholder={set(acc("paymob")?.secrets.hmacSecret)} /></div>
              <Hook provider="paymob" />
            </ActionForm>
          </section>
        )}
        {offered.includes("fawry") && (
          <section className="card space-y-4 p-5">
            <Head icon={Store} title={s.fawry.t} hint={s.fawry.h} provider="fawry" />
            <ActionForm action={savePaymentAccount} submitLabel={s.save} pendingLabel="…" errors={errors} success={s.saved} className="grid gap-3 sm:grid-cols-2">
              <input type="hidden" name="provider" value="fawry" />
              <Enabled on={acc("fawry")?.enabled ?? true} />
              <div><label className="label">{s.fawry.merchantCode}</label><input name="merchantCode" className="input font-mono" dir="ltr" defaultValue={acc("fawry")?.config.merchantCode ?? ""} /></div>
              <div><label className="label">{s.fawry.secureKey}</label><input name="secureKey" type="password" className="input font-mono" dir="ltr" autoComplete="off" placeholder={set(acc("fawry")?.secrets.secureKey)} /><p className="mt-1 text-xs text-muted">{s.keep}</p></div>
              <label className="col-span-full flex items-center gap-2 text-sm"><input type="checkbox" name="sandbox" defaultChecked={acc("fawry")?.config.sandbox ?? false} className="size-4" />{s.fawry.sandbox}</label>
              <Hook provider="fawry" />
            </ActionForm>
          </section>
        )}
        {offered.includes("instapay") && (
          <section className="card space-y-4 p-5">
            <Head icon={Landmark} title={s.instapay.t} hint={s.instapay.h} provider="instapay" />
            <ActionForm action={savePaymentAccount} submitLabel={s.save} pendingLabel="…" errors={errors} success={s.saved} className="grid gap-3 sm:grid-cols-2">
              <input type="hidden" name="provider" value="instapay" />
              <Enabled on={acc("instapay")?.enabled ?? true} />
              <div><label className="label">{s.instapay.ipa}</label><input name="ipa" className="input" dir="ltr" defaultValue={acc("instapay")?.config.ipa ?? ""} placeholder="clinic@instapay" /></div>
              <div><label className="label">{s.instapay.phone}</label><input name="phone" className="input" dir="ltr" inputMode="tel" defaultValue={acc("instapay")?.config.phone ?? ""} placeholder="01xxxxxxxxx" /></div>
              <div><label className="label">{s.instapay.accountName}</label><input name="accountName" className="input" defaultValue={acc("instapay")?.config.accountName ?? ""} /></div>
              <div><label className="label">{s.instapay.link}</label><input name="link" className="input" dir="ltr" defaultValue={acc("instapay")?.config.link ?? ""} placeholder="https://ipn.eg/S/…" /></div>
              <label className="col-span-full flex items-center gap-2 text-sm"><input type="checkbox" name="autoConfirm" defaultChecked={acc("instapay")?.config.autoConfirm ?? false} className="size-4" />{s.instapay.autoConfirm}</label>
            </ActionForm>
          </section>
        )}
        <section className="card space-y-4 p-5">
          <div className="space-y-1">
            <h2 className="font-semibold">{s.rules.t}</h2>
            <p className="text-sm text-muted">{s.rules.h}</p>
          </div>
          <ActionForm action={saveRulesAction} submitLabel={s.save} pendingLabel="…" errors={errors} success={s.saved} className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">{s.rules.mode}</label>
              <select name="depositMode" className="input" defaultValue={rules.depositMode ?? "none"}>
                <option value="none">{s.rules.none}</option>
                <option value="fixed">{s.rules.fixed}</option>
                <option value="percent">{s.rules.percent}</option>
              </select>
            </div>
            <div><label className="label">{s.rules.value}</label><input name="depositValue" type="number" min={0} step="1" className="input" defaultValue={rules.depositValue ?? 0} /></div>
            <div><label className="label">{s.rules.bookingHours}</label><input name="bookingLinkHours" type="number" min={0.25} max={72} step="0.25" className="input" defaultValue={rules.bookingLinkHours ?? 2} /></div>
            <div><label className="label">{s.rules.linkHours}</label><input name="linkHours" type="number" min={1} max={720} className="input" defaultValue={rules.linkHours ?? 24} /></div>
            <label className="col-span-full flex items-center gap-2 text-sm"><input type="checkbox" name="cancelUnpaid" defaultChecked={rules.cancelUnpaid ?? false} className="size-4" />{s.rules.cancelUnpaid}</label>
            <label className="col-span-full flex items-center gap-2 text-sm"><input type="checkbox" name="sellPackagesOnline" defaultChecked={rules.sellPackagesOnline ?? false} className="size-4" />{s.rules.sellPackages}</label>
          </ActionForm>
        </section>
      </fieldset>
    </div>
  );
}
