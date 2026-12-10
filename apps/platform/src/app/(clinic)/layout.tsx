import { and, eq, inArray, sql } from "drizzle-orm";
import { db, schema, stockLevels } from "@keclinic/db";
import { Logo } from "@/components/logo";
import { LangToggle } from "@/components/lang-toggle";
import { SidebarNav, type NavGroup } from "@/components/sidebar-nav";
import { SignOutButton } from "@/components/sign-out-button";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { requireClinic } from "@/server/tenant";

export default async function ClinicLayout({ children }: { children: React.ReactNode }) {
  const [ctx, { t, m }] = await Promise.all([requireClinic(), getI18n()]);
  const f = ctx.features;
  const r = ctx.role;
  const daysLeft =
    ctx.plan === "trial" && ctx.settings.trialEndsAt
      ? Math.max(0, Math.ceil((ctx.settings.trialEndsAt.getTime() - Date.now()) / 86_400_000))
      : null;

  const showInventory = f.has("inventory") && can(r, "inventory", "read");
  const showBilling = f.has("billing") && can(r, "billing", "read");
  const [lowStock, [unpaid]] = await Promise.all([
    showInventory ? stockLevels(db, ctx.orgId).then((l) => l.filter((x) => x.low).length) : Promise.resolve(0),
    showBilling
      ? db.select({ n: sql<number>`count(*)::int` }).from(schema.invoice).where(and(eq(schema.invoice.organizationId, ctx.orgId), inArray(schema.invoice.status, ["issued", "partial"])))
      : Promise.resolve([{ n: 0 }]),
  ]);

  const groups: NavGroup[] = [
    {
      items: [
        { href: "/dashboard", label: t.nav.dashboard, icon: "dashboard" },
        ...(f.has("appointments") ? [{ href: "/appointments", label: m.nav.calendar, icon: "appointments" as const }] : []),
        { href: "/patients", label: t.nav.patients, icon: "patients" },
      ],
    },
    ...(showBilling
      ? [
          {
            label: m.groups.finance,
            items: [
              { href: "/finance/invoices", label: m.nav.invoices, icon: "invoices" as const, badge: unpaid?.n },
              { href: "/finance/cash", label: m.nav.cash, icon: "cash" as const },
              ...(can(r, "billing", "manage") ? [{ href: "/finance/expenses", label: m.nav.expenses, icon: "expenses" as const }] : []),
              ...(f.has("reports") && can(r, "report", "read") ? [{ href: "/finance/reports", label: m.nav.reports, icon: "reports" as const }] : []),
            ],
          },
        ]
      : []),
    ...(showInventory
      ? [
          {
            label: m.groups.inventory,
            items: [
              { href: "/inventory", label: m.nav.stock, icon: "stock" as const, badge: lowStock },
              ...(can(r, "inventory", "manage") ? [{ href: "/inventory/purchases", label: m.nav.purchases, icon: "purchases" as const }] : []),
            ],
          },
        ]
      : []),
    {
      label: m.groups.setup,
      items: [
        { href: "/services", label: t.nav.services, icon: "services" },
        ...(f.has("packages") ? [{ href: "/packages", label: m.nav.packages, icon: "packages" as const }] : []),
        { href: "/resources", label: m.nav.resources, icon: "resources" },
        { href: "/settings", label: t.nav.settings, icon: "settings" },
      ],
    },
  ];

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[264px_1fr]">
      <aside className="border-line bg-white/80 p-4 backdrop-blur-xl md:sticky md:top-0 md:flex md:h-dvh md:flex-col md:overflow-y-auto md:border-e">
        <div className="mb-5 flex items-center justify-between md:block">
          <Logo name={t.brand} />
          <div className="relative mt-4 hidden overflow-hidden rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 p-3 text-white shadow-lg shadow-brand-700/20 md:block">
            <div aria-hidden className="dot-pattern absolute inset-0 opacity-20" />
            <p className="relative truncate text-sm font-semibold">{ctx.clinicName}</p>
            <p className="relative text-xs text-white/70">{t.settings.plans[ctx.plan]}</p>
          </div>
        </div>
        <SidebarNav groups={groups} />
        <div className="mt-auto hidden space-y-1 border-t border-line pt-4 md:block">
          <p className="truncate px-3 text-xs text-muted">{ctx.user.email}</p>
          <LangToggle label={t.common.language} />
          <SignOutButton label={t.common.signOut} />
        </div>
      </aside>
      <div className="min-w-0">
        {daysLeft !== null && (
          <div className="no-print bg-gradient-to-l from-amber-50 via-amber-100/70 to-amber-50 px-6 py-2 text-center text-xs font-medium text-amber-800">{t.dashboard.trialLeft(daysLeft)}</div>
        )}
        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
