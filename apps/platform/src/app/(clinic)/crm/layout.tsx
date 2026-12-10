import { TabsNav } from "@/components/ui/tabs-nav";
import { getCrm } from "@/server/crm";

export default async function CrmLayout({ children }: { children: React.ReactNode }) {
  const { c, manage } = await getCrm();
  const tabs = [
    { href: "/crm", label: c.nav.overview, exact: true },
    { href: "/crm/leads", label: c.nav.leads },
    { href: "/crm/tasks", label: c.nav.tasks },
    { href: "/crm/recalls", label: c.nav.recalls },
    { href: "/crm/segments", label: c.nav.segments },
    { href: "/crm/campaigns", label: c.nav.campaigns },
    ...(manage ? [{ href: "/crm/rules", label: c.nav.rules }] : []),
  ];
  return (
    <div className="space-y-6">
      <TabsNav id="crm-tabs" tabs={tabs} />
      {children}
    </div>
  );
}
