import { ar as d } from "@/content/ar";
import { pageMeta } from "@/lib/meta";
import { LegalPage } from "@/components/pages/legal";
import { legal } from "@/content/legal";

export const metadata = pageMeta(d, "/terms", { title: `${legal.ar.terms.title} · KeClinic`, description: legal.ar.terms.intro });
export default function Page() {
  return <LegalPage d={d} kind="terms" />;
}
