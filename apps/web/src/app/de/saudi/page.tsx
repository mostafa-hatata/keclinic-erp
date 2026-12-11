import { de as d } from "@/content/de";
import { pageMeta } from "@/lib/meta";
import { MarketPage } from "@/components/pages/market";

export const metadata = pageMeta(d, "/saudi", d.market.sa.meta);
export default function Page() {
  return <MarketPage d={d} market="sa" />;
}
