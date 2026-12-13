import { TabsNav } from "@/components/ui/tabs-nav";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { requireFeature } from "@/server/tenant";
import { paymentsDict } from "@/lib/dict-payments";

export default async function FinanceLayout({ children }: { children: React.ReactNode }) {
  const [ctx, { m, f, locale }] = await Promise.all([requireFeature("billing"), getI18n()]);
  const tabs = [
    { href: "/finance/invoices", label: m.nav.invoices },
    { href: "/finance/cash", label: m.nav.cash },
    { href: "/finance/online", label: paymentsDict[locale].nav },
    ...(can(ctx.role, "billing", "manage") ? [{ href: "/finance/expenses", label: m.nav.expenses }] : []),
    ...(can(ctx.role, "report", "read") && ctx.features.has("reports") ? [{ href: "/finance/reports", label: m.nav.reports }] : []),
    ...(can(ctx.role, "report", "read") ? [{ href: "/finance/commissions", label: f.nav.commissions }] : []),
  ];
  return (
    <div className="space-y-6">
      <TabsNav id="finance-tabs" tabs={tabs} />
      {children}
    </div>
  );
}
