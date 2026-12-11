import { de as d } from "@/content/de";
import { pageMeta } from "@/lib/meta";
import { MarketPage } from "@/components/pages/market";

export const metadata = pageMeta(d, "/egypt", d.market.eg.meta);
export default function Page() {
  return <MarketPage d={d} market="eg" />;
}
