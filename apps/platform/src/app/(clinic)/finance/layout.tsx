import { TabsNav } from "@/components/ui/tabs-nav";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { requireFeature } from "@/server/tenant";

export default async function FinanceLayout({ children }: { children: React.ReactNode }) {
  const [ctx, { m }] = await Promise.all([requireFeature("billing"), getI18n()]);
  const tabs = [
    { href: "/finance/invoices", label: m.nav.invoices },
    { href: "/finance/cash", label: m.nav.cash },
    ...(can(ctx.role, "billing", "manage") ? [{ href: "/finance/expenses", label: m.nav.expenses }] : []),
    ...(can(ctx.role, "report", "read") && ctx.features.has("reports") ? [{ href: "/finance/reports", label: m.nav.reports }] : []),
  ];
  return (
    <div className="space-y-6">
      <TabsNav id="finance-tabs" tabs={tabs} />
      {children}
    </div>
  );
}
