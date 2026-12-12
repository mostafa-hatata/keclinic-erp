import { ru as d } from "@/content/ru";
import { pageMeta } from "@/lib/meta";
import { PricingPage } from "@/components/pages/pricing";

export const metadata = pageMeta(d, "/pricing", d.pricing.meta);
export default function Page() {
  return <PricingPage d={d} />;
}
