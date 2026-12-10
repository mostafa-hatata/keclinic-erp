import { en as d } from "@/content/en";
import { why } from "@/content/why";
import { pageMeta } from "@/lib/meta";
import { WhyPage } from "@/components/pages/why";

export const metadata = pageMeta(d, "/why-keclinic", why.en.meta);
export default function Page() {
  return <WhyPage d={d} />;
}
