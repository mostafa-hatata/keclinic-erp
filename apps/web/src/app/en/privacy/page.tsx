import { en as d } from "@/content/en";
import { pageMeta } from "@/lib/meta";
import { LegalPage } from "@/components/pages/legal";
import { legal } from "@/content/legal";

export const metadata = pageMeta(d, "/privacy", { title: `${legal.en.privacy.title} · KeClinic`, description: legal.en.privacy.intro });
export default function Page() {
  return <LegalPage d={d} kind="privacy" />;
}
