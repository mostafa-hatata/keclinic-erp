import { en as d } from "@/content/en";
import { pageMeta } from "@/lib/meta";
import { SpecialtyDetailPage } from "@/components/pages/specialty-detail";

export const metadata = pageMeta(d, "/specialties/aesthetics", d.aesthetics.meta);
export default function Page() {
  return <SpecialtyDetailPage d={d} slug="aesthetics" />;
}
