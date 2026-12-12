import { ru as d } from "@/content/ru";
import { why } from "@/content/why";
import { pageMeta } from "@/lib/meta";
import { WhyPage } from "@/components/pages/why";

export const metadata = pageMeta(d, "/why-keclinic", why.ru.meta);
export default function Page() {
  return <WhyPage d={d} />;
}
