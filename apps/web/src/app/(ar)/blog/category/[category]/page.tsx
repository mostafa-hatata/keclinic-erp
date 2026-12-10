import { notFound } from "next/navigation";
import { ar as d } from "@/content/ar";
import { categories, categoryKeys, type CategoryKey } from "@/content/blog";
import { pageMeta } from "@/lib/meta";
import { BlogIndex } from "@/components/blog/blog-index";

export const dynamicParams = false;
export function generateStaticParams() {
  return categoryKeys.map((category) => ({ category }));
}

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }) {
  const c = categories[(await params).category as CategoryKey];
  if (!c) return {};
  return pageMeta(d, `/blog/category/${(await params).category}`, { title: d.blog.categoryMeta(c.ar.name), description: c.ar.description });
}

export default async function Page({ params }: { params: Promise<{ category: string }> }) {
  const key = (await params).category as CategoryKey;
  if (!categories[key]) notFound();
  return <BlogIndex d={d} category={key} />;
}
