import { SPECIALTIES } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { addSpecialty, updateClinic } from "@/server/actions/clinic";
import { OPTIONAL_MODULES } from "@/server/plans";
import { requirePermission } from "@/server/tenant";
import { AiSettingsCard } from "@/components/medical/medical-record";
import { PlanPicker } from "./plan-picker";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const [ctx, { t, locale }] = await Promise.all([requirePermission("settings", "read"), getI18n()]);
  const s = t.settings;
  const editable = can(ctx.role, "settings", "update");
  const missing = SPECIALTIES.filter((sp) => !ctx.settings.specialties.includes(sp.key));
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
          labels={{ ...s.planPick, save: t.common.save, saving: t.common.loading, saved: s.saved, error: t.common.error }}
        />
      </section>

      <AiSettingsCard ctx={ctx} locale={locale} editable={editable} />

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
