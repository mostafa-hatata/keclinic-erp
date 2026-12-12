import Link from "next/link";
import { eq } from "drizzle-orm";
import { Building2, ChevronLeft, ChevronRight, Globe, Languages, Palette, Plug, Settings, Stethoscope, UserRound, UsersRound, WalletCards } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { LanguagePicker } from "@/components/language-picker";
import { ThemePicker } from "@/components/theme-toggle";
import { PageHeader, Section } from "@/components/ui/page-header";
import { accountDict } from "@/lib/dict-account";
import { env } from "@/lib/env";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { getTheme } from "@/lib/theme";
import { setClinicLocale, setMyLocale } from "@/server/actions/account";
import { setOnlineBooking } from "@/server/actions/clinic";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const [ctx, { f, locale }, theme] = await Promise.all([requirePermission("settings", "read"), getI18n(), getTheme()]);
  const a = accountDict[locale];
  const st = a.settings;
  const editable = can(ctx.role, "settings", "update");
  const [org] = await db.select({ slug: schema.organization.slug }).from(schema.organization).where(eq(schema.organization.id, ctx.orgId)).limit(1);
  const bookingUrl = org?.slug ? `${env.appUrl}/book/${org.slug}` : null;
  const ob = f.settings;
  const Arrow = locale === "ar" ? ChevronLeft : ChevronRight;
  const links = [
    { href: "/clinic", icon: Building2, ...st.links.clinic, show: true },
    { href: "/profile", icon: UserRound, ...st.links.profile, show: true },
    { href: "/billing", icon: WalletCards, ...st.links.billing, show: editable },
    { href: "/team", icon: UsersRound, ...st.links.team, show: can(ctx.role, "team", "read") },
    { href: "/services", icon: Stethoscope, ...st.links.services, show: true },
    { href: "/integrations", icon: Plug, ...st.links.integrations, show: true },
  ].filter((l) => l.show);

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title={st.title} subtitle={st.sub} icon={Settings} />

      <Section title={<span className="flex items-center gap-2"><Palette className="size-4 text-brand-600" />{st.appearance}</span>}>
        <div className="space-y-3 p-5">
          <ThemePicker initial={theme} labels={a.theme} />
          <p className="text-xs text-muted">{st.appearanceHint}</p>
        </div>
      </Section>

      <Section title={<span className="flex items-center gap-2"><Languages className="size-4 text-brand-600" />{st.language}</span>}>
        <div className="grid gap-5 p-5 sm:grid-cols-2">
          <div>
            <p className="label">{st.myLanguage}</p>
            <LanguagePicker value={locale} action={setMyLocale} />
          </div>
          <div>
            <p className="label">{st.clinicLanguage}</p>
            <LanguagePicker value={ctx.settings.defaultLocale === "en" ? "en" : "ar"} action={setClinicLocale} disabled={!editable} options={["ar", "en"]} />
            <p className="mt-1.5 text-xs text-muted">{st.clinicLanguageHint}</p>
          </div>
        </div>
      </Section>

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

      <div>
        <h2 className="mb-3 font-semibold">{st.more}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {links.map(({ href, icon: Icon, t, h }) => (
            <Link key={href} href={href} className="card group flex items-center gap-3 p-4 transition hover:border-brand-300">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><Icon className="size-4.5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{t}</span>
                <span className="block truncate text-xs text-muted">{h}</span>
              </span>
              <Arrow className="size-4 text-muted transition group-hover:text-brand-600" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
