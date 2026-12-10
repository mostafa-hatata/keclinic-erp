import { en as d } from "@/content/en";
import { pageMeta } from "@/lib/meta";
import { BlogIndex } from "@/components/blog/blog-index";

export const metadata = pageMeta(d, "/blog", d.blog.meta);
export default function Page() {
  return <BlogIndex d={d} />;
}
