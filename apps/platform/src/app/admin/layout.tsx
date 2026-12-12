import { AdminShell, type AdminNavGroup } from "@/components/admin/admin-shell";
import { ADMIN_LOCALES } from "@/lib/admin-metrics";
import { LOCALE_NAMES } from "@/lib/dict-admin";
import { env } from "@/lib/env";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Eye } from "lucide-react";
import { NoAccess } from "@/components/admin/no-access";
import { asAdminLocale } from "@/lib/admin-metrics";
import { adminT } from "@/lib/dict-admin";
import { getAdminI18n } from "@/server/admin";
import { getAdminAccess } from "@/server/tenant";

export const metadata = { title: { default: "Admin", template: "%s · KeClinic Admin" } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const access = await getAdminAccess();
  if (!access.session) redirect("/sign-in");
  if (!access.role) {
    const locale = asAdminLocale((await cookies()).get("lang")?.value);
    const t = adminT(locale).noAccess;
    return (
      <div dir={locale === "ar" ? "rtl" : "ltr"} lang={locale}>
        <NoAccess title={t.title} body={t.body(access.session.user.email)} google={t.google} other={t.other} adminUrl={env.adminUrl} />
      </div>
    );
  }
  const s = access.session;
  const { a, locale, dir } = await getAdminI18n();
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
        ...(access.role === "owner" ? [{ href: "/admin/team", label: a.nav.team, icon: "team" as const }] : []),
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
        {access.role === "viewer" && (
          <p className="mb-5 flex items-center gap-2 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-sm text-sky-800">
            <Eye className="size-4 shrink-0" />
            {a.viewOnly}
          </p>
        )}
        {children}
      </AdminShell>
    </div>
  );
}
