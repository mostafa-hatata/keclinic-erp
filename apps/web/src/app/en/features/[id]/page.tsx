import { en as d } from "@/content/en";
import { pageMeta } from "@/lib/meta";
import { features, type FeatureId } from "@/content/features";
import { featurePages } from "@/content/feature-pages";
import { FeatureDetailPage } from "@/components/pages/feature-detail";

export const dynamicParams = false;
export function generateStaticParams() {
  return features.map((f) => ({ id: f.id }));
}

type P = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: P) {
  const { id } = await params;
  const c = featurePages[id as FeatureId].en;
  return pageMeta(d, `/features/${id}`, { title: c.title, description: c.description });
}

export default async function Page({ params }: P) {
  const { id } = await params;
  return <FeatureDetailPage d={d} id={id as FeatureId} />;
}
