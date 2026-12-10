import { ar as d } from "@/content/ar";
import { pageMeta } from "@/lib/meta";
import { LegalPage } from "@/components/pages/legal";
import { legal } from "@/content/legal";

export const metadata = pageMeta(d, "/privacy", { title: `${legal.ar.privacy.title} · KeClinic`, description: legal.ar.privacy.intro });
export default function Page() {
  return <LegalPage d={d} kind="privacy" />;
}
