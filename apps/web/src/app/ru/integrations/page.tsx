import { ru as d } from "@/content/ru";
import { pageMeta } from "@/lib/meta";
import { IntegrationsPage } from "@/components/pages/integrations";

export const metadata = pageMeta(d, "/integrations", d.integrationsPage.meta);
export default function Page() {
  return <IntegrationsPage d={d} />;
}
