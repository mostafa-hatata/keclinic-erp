import { en as d } from "@/content/en";
import { pageMeta } from "@/lib/meta";
import { ChangelogPage } from "@/components/pages/changelog";

export const metadata = pageMeta(d, "/changelog", d.changelog.meta);
export default function Page() {
  return <ChangelogPage d={d} />;
}
