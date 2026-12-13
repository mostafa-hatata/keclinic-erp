import { SECRETARY_PRICES } from "@/lib/pricing-secretary";
import { secretaryDict } from "@/lib/dict-secretary";
import { intlTag, pick } from "@/lib/locale";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { BriefcaseMedical, Check, Rocket, CreditCard, FileText, Gift, MessageCircle, Puzzle, Sparkles, WalletCards } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { AiSettingsCard } from "@/components/medical/medical-record";
import { PageHeader, Section } from "@/components/ui/page-header";
import { accountDict } from "@/lib/dict-account";
import { roleHas } from "@/lib/freelance";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { PRICES, formatPrice, marketingQuote } from "@/lib/pricing";
import { marketingDict } from "@/lib/dict-marketing";
import { FREELANCE_PRICES } from "@/lib/pricing-freelance";
import { MARKETING_FEATURES, OPTIONAL_MODULES } from "@/server/plans";
import { requireClinic } from "@/server/tenant";
import { PlanPicker } from "../settings/plan-picker";

export const metadata = { title: "Plan & billing" };

export default async function BillingPage() {
  const [ctx, { t, locale }] = await Promise.all([requireClinic(), getI18n()]);
  const a = accountDict[locale];
  const b = a.billing;
  if (!can(ctx.role, "settings", "update")) {
    return (
      <div className="max-w-3xl space-y-6">
        <PageHeader title={b.title} icon={WalletCards} />
        <p className="card p-6 text-sm text-muted">{b.noAccess}</p>
      </div>
    );
  }
  const s = t.settings;
  const country = ctx.settings.country;
  const pr = PRICES[country];
  const fp = FREELANCE_PRICES[country];
  const money = (n: number) => formatPrice(n, country, locale);
  const nf = new Intl.NumberFormat(intlTag(locale));
  const members = await db.select({ role: schema.member.role }).from(schema.member).where(eq(schema.member.organizationId, ctx.orgId));
  const doctors = Math.max(1, members.filter((m) => roleHas(m.role, "doctor")).length);
  const enabled = OPTIONAL_MODULES.filter((m) => ctx.features.has(m));
  const aiOn = ctx.features.has("ai_assistant");
  const planCost = ctx.planType === "fixed" ? pr.fixed : pr.flexCore + enabled.reduce((sum, m) => sum + pr.modules[m], 0);
  const aiCost = aiOn ? pr.aiPerDoctor * doctors : 0;
  const mktOn = MARKETING_FEATURES.filter((k) => ctx.features.has(k));
  const mktQuote = marketingQuote(country, mktOn);
  const mktCost = mktQuote.total;
  const md = marketingDict[locale];
  const secOn = ctx.features.has("ai_secretary");
  const sec = SECRETARY_PRICES[country];
  const sd = secretaryDict[locale];
  const estimate = planCost + aiCost + mktCost + (secOn ? sec.monthly : 0);
  const iAmDoctor = ctx.memberships.some((m) => roleHas(m.role, "doctor"));
  const prices = {
    fixed: `${money(pr.fixed)}${a.common.perMonth}`,
    flex: `${pick(locale, { ar: "من", en: "from", ru: "от", de: "ab" })} ${money(pr.flexCore)}${a.common.perMonth}`,
    modules: Object.fromEntries(Object.entries(pr.modules).map(([k, v]) => [k, money(v)])) as Record<string, string>,
    note: b.compare,
  };

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader title={b.title} subtitle={b.sub} icon={WalletCards} />

      <section className="card relative overflow-hidden p-6">
        <div aria-hidden className="absolute -top-20 -end-20 size-60 rounded-full bg-emerald-100 blur-3xl" />
        <div className="relative grid gap-6 md:grid-cols-[1fr_auto]">
          <div>
            <p className="flex items-center gap-2 text-lg font-bold"><Gift className="size-5 text-emerald-600" />{b.freeBanner}</p>
            <p className="mt-2 max-w-xl text-sm text-muted">{b.freeBody}</p>
          </div>
          <div className="flex gap-3">
            <div className="rounded-2xl border border-line bg-surface px-5 py-4">
              <p className="text-xs text-muted">{b.today}</p>
              <p className="mt-1 text-3xl font-bold text-emerald-700 tabular-nums">{money(0)}</p>
            </div>
            <div className="rounded-2xl border border-line bg-surface px-5 py-4">
              <p className="text-xs text-muted">{b.afterLaunch}</p>
              <p className="mt-1 text-3xl font-bold tabular-nums text-muted line-through decoration-2">{money(estimate)}</p>
              <p className="mt-1 max-w-48 text-[11px] text-muted">{b.estimateHint}</p>
            </div>
          </div>
        </div>
      </section>

      <Section title={<span className="flex items-center gap-2"><Puzzle className="size-4 text-brand-600" />{b.plan}</span>}>
        <div className="space-y-4 p-5">
          <p className="text-sm text-muted">{b.planHint}</p>
          <PlanPicker
            type={ctx.planType}
            enabled={enabled}
            modules={OPTIONAL_MODULES}
            editable
            prices={prices}
            labels={{ ...s.planPick, save: t.common.save, saving: t.common.loading, saved: s.saved, error: t.common.error }}
          />
        </div>
      </Section>

      <Section title={<span className="flex items-center gap-2"><BriefcaseMedical className="size-4 text-brand-600" />{b.freelance}</span>}>
        <div className="grid gap-5 p-5 md:grid-cols-[1fr_auto]">
          <div>
            <p className="text-sm text-muted">{b.freelanceBody}</p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {b.freelancePoints.map((pt) => (
                <li key={pt} className="flex items-start gap-2 text-sm"><Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />{pt}</li>
              ))}
            </ul>
            <p className="mt-4 rounded-xl bg-brand-50 px-3 py-2 text-xs text-brand-800">{b.freelanceCovered}</p>
          </div>
          <div className="flex min-w-48 flex-col items-start gap-2 rounded-2xl border border-line p-4 md:items-center md:text-center">
            <p className="text-2xl font-bold text-muted line-through decoration-2">{money(fp.monthly)}<span className="text-sm font-medium">{a.common.perMonth}</span></p>
            <p className="text-xs text-muted line-through">{b.perYear(money(fp.yearly))}</p>
            <span className="badge bg-emerald-50 text-emerald-700">{a.common.freeNow}</span>
            <Link href={iAmDoctor ? "/doctor" : "/team"} className="btn-outline mt-2 w-full text-xs">{iAmDoctor ? b.openHub : b.inviteDoctor}</Link>
          </div>
        </div>
      </Section>

      <div className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold"><Sparkles className="size-4.5 text-violet-600" />{b.addons}</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <AiSettingsCard ctx={ctx} locale={locale} editable />
            <p className="px-1 text-xs text-muted">{b.doctors(nf.format(doctors))}</p>
          </div>
          <section className="card p-5">
            <h3 className="flex items-center gap-2 font-semibold"><MessageCircle className="size-4.5 text-emerald-600" />{b.whatsapp}</h3>
            <p className="mt-2 text-sm text-muted">{b.whatsappBody}</p>
            <div className="mt-3 rounded-xl bg-emerald-50/70 p-3 text-sm dark:bg-emerald-500/10">
              <p className="font-medium">{sd.nav}</p>
              <p className="text-xs text-muted">{sd.offer.price(money(sec.monthly), nf.format(sec.included), new Intl.NumberFormat(intlTag(locale), { style: "currency", currency: sec.currency, maximumFractionDigits: 2 }).format(sec.extra))}</p>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/integrations/kechat" className="btn-outline text-xs">{b.connectWhatsapp}</Link>
              <Link href="/secretary" className="btn-outline text-xs">{sd.nav}</Link>
            </div>
          </section>
          <section className="card p-5 md:col-span-2">
            <h3 className="flex items-center gap-2 font-semibold"><Rocket className="size-4.5 text-brand-600" />{md.hub.title}</h3>
            <p className="mt-2 text-sm text-muted">{mktOn.length ? md.hub.monthly(money(mktCost)) : md.hub.sub}</p>
            {mktOn.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-2">
                {mktOn.map((k) => <li key={k} className="badge bg-brand-50 text-brand-800">{md.tools[k].name} · {money(pr.marketing[k])}</li>)}
              </ul>
            )}
            {mktQuote.saved > 0 && <p className="mt-2 text-sm text-emerald-700">{md.hub.discountNow(locale === "ar" ? `${Math.round((mktQuote.saved / mktQuote.sum) * 100).toLocaleString("ar-EG")}٪` : `${Math.round((mktQuote.saved / mktQuote.sum) * 100)}%`, money(mktQuote.saved))}</p>}
            <Link href="/marketing" className="btn-outline mt-4 text-xs">{md.hub.open}</Link>
          </section>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Section title={<span className="flex items-center gap-2"><FileText className="size-4 text-brand-600" />{b.invoices}</span>}>
          <p className="p-5 text-sm text-muted">{b.noInvoices}</p>
        </Section>
        <Section title={<span className="flex items-center gap-2"><CreditCard className="size-4 text-brand-600" />{b.payment}</span>}>
          <div className="p-5">
            <span className="badge mb-2 bg-zinc-100 text-zinc-700">{a.common.soon}</span>
            <p className="text-sm text-muted">{b.paymentSoon}</p>
          </div>
        </Section>
      </div>
    </div>
  );
}
