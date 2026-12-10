import { en as d } from "@/content/en";
import { pageMeta } from "@/lib/meta";
import { FeaturesPage } from "@/components/pages/features";

export const metadata = pageMeta(d, "/features", d.features.meta);
export default function Page() {
  return <FeaturesPage d={d} />;
}
