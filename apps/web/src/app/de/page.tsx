import { de as d } from "@/content/de";
import { pageMeta } from "@/lib/meta";
import { HomePage } from "@/components/pages/home";

export const metadata = pageMeta(d, "/");
export default function Page() {
  return <HomePage d={d} />;
}
