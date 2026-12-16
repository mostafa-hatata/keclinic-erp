import { TabsNav } from "@/components/ui/tabs-nav";
import { workflowDict } from "@/lib/dict-workflow";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { requireFeature } from "@/server/tenant";

export default async function InventoryLayout({ children }: { children: React.ReactNode }) {
  const [ctx, { m, locale }] = await Promise.all([requireFeature("inventory"), getI18n()]);
  const tabs = [
    { href: "/inventory", label: m.stock.products, exact: true },
    { href: "/inventory/vials", label: workflowDict[locale].nav.vials },
    { href: "/inventory/movements", label: m.stock.movements },
    ...(can(ctx.role, "inventory", "manage") ? [{ href: "/inventory/purchases", label: m.nav.purchases }] : []),
  ];
  return (
    <div className="space-y-6">
      <TabsNav id="inv-tabs" tabs={tabs} />
      {children}
    </div>
  );
}
