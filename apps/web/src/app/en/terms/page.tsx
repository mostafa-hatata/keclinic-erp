import { en as d } from "@/content/en";
import { pageMeta } from "@/lib/meta";
import { LegalPage } from "@/components/pages/legal";
import { legal } from "@/content/legal";

export const metadata = pageMeta(d, "/terms", { title: `${legal.en.terms.title} · KeClinic`, description: legal.en.terms.intro });
export default function Page() {
  return <LegalPage d={d} kind="terms" />;
}
