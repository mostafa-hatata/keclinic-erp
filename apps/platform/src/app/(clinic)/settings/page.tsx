import { SPECIALTIES } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { addSpecialty, setOnlineBooking, updateClinic } from "@/server/actions/clinic";
import { db, schema } from "@keclinic/db";
import { eq } from "drizzle-orm";
import { Globe } from "lucide-react";
import { env } from "@/lib/env";
import { OPTIONAL_MODULES } from "@/server/plans";
import { requirePermission } from "@/server/tenant";
import { AiSettingsCard } from "@/components/medical/medical-record";
import { PRICES, formatPrice } from "@/lib/pricing";
import { PlanPicker } from "./plan-picker";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const [ctx, { t, f, locale }] = await Promise.all([requirePermission("settings", "read"), getI18n()]);
  const s = t.settings;
  const editable = can(ctx.role, "settings", "update");
  const missing = SPECIALTIES.filter((sp) => !ctx.settings.specialties.includes(sp.key));
  const [org] = await db.select({ slug: schema.organization.slug }).from(schema.organization).where(eq(schema.organization.id, ctx.orgId)).limit(1);
  const bookingUrl = org?.slug ? `${env.appUrl}/book/${org.slug}` : null;
  const ob = f.settings;
  const pr = PRICES[ctx.settings.country];
  const money = (n: number) => formatPrice(n, ctx.settings.country, locale);
  const perMonth = locale === "ar" ? "/شهر" : "/mo";
  const prices = {
    fixed: `${money(pr.fixed)}${perMonth}`,
    flex: `${locale === "ar" ? "من" : "from"} ${money(pr.flexCore)}${perMonth}`,
    modules: Object.fromEntries(Object.entries(pr.modules).map(([k, v]) => [k, money(v)])) as Record<string, string>,
    note: locale === "ar" ? "دي الأسعار بعد الإطلاق الكامل. دلوقتي كله مجاني، ومش هنطلب منك أي دفع قبل ما نبلغك بوقت كافي." : "These are the prices after full launch. Everything is free now, and we won't ask for any payment without telling you well in advance.",
  };
  const name = (sp: (typeof SPECIALTIES)[number]) => (locale === "ar" ? sp.nameAr : sp.nameEn);

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold">{s.title}</h1>

      <section className="card p-5">
        <h2 className="mb-4 font-semibold">{s.clinic}</h2>
        <fieldset disabled={!editable}>
          <ActionForm action={updateClinic} submitLabel={t.common.save} pendingLabel={t.common.loading} errors={{ default: t.common.error }} className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-3"><label className="label" htmlFor="name">{t.onboarding.clinicName}</label><input className="input" id="name" name="name" defaultValue={ctx.clinicName} required minLength={2} maxLength={80} /></div>
            <div><label className="label" htmlFor="city">{t.onboarding.city}</label><input className="input" id="city" name="city" defaultValue={ctx.settings.city ?? ""} maxLength={60} /></div>
            <div><label className="label" htmlFor="phone">{t.onboarding.phone}</label><input className="input" id="phone" name="phone" dir="ltr" defaultValue={ctx.settings.phone ?? ""} maxLength={20} /></div>
            <div><span className="label">{t.onboarding.country}</span><p className="py-2.5 text-sm">{ctx.settings.country === "EG" ? t.onboarding.egypt : t.onboarding.saudi} · {ctx.settings.currency}</p></div>
          </ActionForm>
        </fieldset>
      </section>

      <section className="card p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-semibold">{s.plan}</h2>
          <span className="badge bg-brand-50 text-brand-700">{s.plans[ctx.plan]}</span>
        </div>
        <PlanPicker
          type={ctx.planType}
          enabled={OPTIONAL_MODULES.filter((m) => ctx.features.has(m))}
          modules={OPTIONAL_MODULES}
          editable={editable}
          prices={prices}
          labels={{ ...s.planPick, save: t.common.save, saving: t.common.loading, saved: s.saved, error: t.common.error }}
        />
      </section>

      <AiSettingsCard ctx={ctx} locale={locale} editable={editable} />

      {ctx.features.has("online_booking") && bookingUrl && (
        <section className="card space-y-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-semibold"><Globe className="size-4 text-brand-600" />{ob.title}</h2>
            <span className={ctx.settings.onlineBooking ? "badge bg-emerald-50 text-emerald-700" : "badge bg-zinc-100 text-zinc-600"}>{ctx.settings.onlineBooking ? ob.on : ob.off}</span>
          </div>
          <p className="text-sm text-muted">{ob.hint}</p>
          <div>
            <p className="label">{ob.link}</p>
            <a href={bookingUrl} target="_blank" rel="noreferrer" className="block break-all rounded-lg bg-zinc-50 px-3 py-2 text-sm text-brand-700" dir="ltr">{bookingUrl}</a>
          </div>
          {editable && (
            <form action={setOnlineBooking}>
              <input type="hidden" name="on" value={String(!ctx.settings.onlineBooking)} />
              <button className={ctx.settings.onlineBooking ? "btn-outline" : "btn-primary"}>{ctx.settings.onlineBooking ? ob.turnOff : ob.turnOn}</button>
            </form>
          )}
        </section>
      )}

      {editable && missing.length > 0 && (
        <section className="card p-5">
          <h2 className="mb-4 font-semibold">{t.services.addSpecialty}</h2>
          <div className="flex flex-wrap gap-2">
            {missing.map((sp) => (
              <form key={sp.key} action={addSpecialty}>
                <input type="hidden" name="specialty" value={sp.key} />
                <button className="btn-outline text-xs">+ {name(sp)}</button>
              </form>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
