import { ar as d } from "@/content/ar";
import { why } from "@/content/why";
import { pageMeta } from "@/lib/meta";
import { WhyPage } from "@/components/pages/why";

export const metadata = pageMeta(d, "/why-keclinic", why.ar.meta);
export default function Page() {
  return <WhyPage d={d} />;
}
