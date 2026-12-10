import { notFound } from "next/navigation";
import { ar as d } from "@/content/ar";
import { getPost, posts } from "@/content/blog";
import { pageMeta } from "@/lib/meta";
import { PostPage } from "@/components/blog/post-page";

export const dynamicParams = false;
export function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const p = getPost((await params).slug);
  if (!p) return {};
  return pageMeta(d, `/blog/${p.slug}`, { title: `${p.ar.title} · ${d.brand}`, description: p.ar.description }, { type: "article", publishedTime: p.date, modifiedTime: p.updated });
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const p = getPost((await params).slug);
  if (!p) notFound();
  return <PostPage d={d} p={p} />;
}
