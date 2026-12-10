import { en as d } from "@/content/en";
import { pageMeta } from "@/lib/meta";
import { specialties, specialtySlugs, type SpecialtySlug } from "@/content/specialties";
import { SpecialtyDetailPage } from "@/components/pages/specialty-detail";

export const dynamicParams = false;
export function generateStaticParams() {
  return specialtySlugs.map((slug) => ({ slug }));
}

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P) {
  const { slug } = await params;
  return pageMeta(d, `/specialties/${slug}`, specialties[slug as SpecialtySlug].en.meta);
}

export default async function Page({ params }: P) {
  const { slug } = await params;
  return <SpecialtyDetailPage d={d} slug={slug as SpecialtySlug} />;
}
