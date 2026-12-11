import { de as d } from "@/content/de";
import { why } from "@/content/why";
import { pageMeta } from "@/lib/meta";
import { WhyPage } from "@/components/pages/why";

export const metadata = pageMeta(d, "/why-keclinic", why.de.meta);
export default function Page() {
  return <WhyPage d={d} />;
}
