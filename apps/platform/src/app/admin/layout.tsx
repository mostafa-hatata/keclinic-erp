import { AdminShell, type AdminNavGroup } from "@/components/admin/admin-shell";
import { ADMIN_LOCALES } from "@/lib/admin-metrics";
import { LOCALE_NAMES } from "@/lib/dict-admin";
import { env } from "@/lib/env";
import { getAdminI18n } from "@/server/admin";
import { requireSuperAdmin } from "@/server/tenant";

export const metadata = { title: { default: "Admin", template: "%s · KeClinic Admin" } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [s, { a, locale, dir }] = await Promise.all([requireSuperAdmin(), getAdminI18n()]);
  const groups: AdminNavGroup[] = [
    {
      label: a.nav.groups.business,
      items: [
        { href: "/admin", label: a.nav.overview, icon: "overview" },
        { href: "/admin/clinics", label: a.nav.clinics, icon: "clinics" },
        { href: "/admin/users", label: a.nav.users, icon: "users" },
        { href: "/admin/revenue", label: a.nav.revenue, icon: "revenue" },
      ],
    },
    {
      label: a.nav.groups.product,
      items: [
        { href: "/admin/usage", label: a.nav.usage, icon: "usage" },
        { href: "/admin/features", label: a.nav.features, icon: "features" },
        { href: "/admin/announcements", label: a.nav.announcements, icon: "announcements" },
      ],
    },
    {
      label: a.nav.groups.platform,
      items: [
        { href: "/admin/activity", label: a.nav.activity, icon: "activity" },
        { href: "/admin/system", label: a.nav.system, icon: "system" },
      ],
    },
  ];
  return (
    <div dir={dir} lang={locale}>
      <AdminShell
        groups={groups}
        user={{ name: s.user.name, email: s.user.email, image: s.user.image }}
        labels={{ title: a.title, sub: a.brandSub, signOut: a.common.signOut, language: a.common.language, openApp: a.nav.openApp, openSite: a.nav.openSite, menu: a.title }}
        locale={locale}
        locales={ADMIN_LOCALES.map((code) => ({ code, name: LOCALE_NAMES[code] }))}
        appUrl={env.appUrl}
        siteUrl={env.siteUrl}
      >
        {children}
      </AdminShell>
    </div>
  );
}
