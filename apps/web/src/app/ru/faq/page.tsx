import { ru as d } from "@/content/ru";
import { pageMeta } from "@/lib/meta";
import { FaqPage } from "@/components/pages/faq";

export const metadata = pageMeta(d, "/faq", d.faqPage.meta);
export default function Page() {
  return <FaqPage d={d} />;
}
