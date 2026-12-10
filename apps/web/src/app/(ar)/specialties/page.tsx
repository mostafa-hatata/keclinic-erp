import { ar as d } from "@/content/ar";
import { pageMeta } from "@/lib/meta";
import { SpecialtiesPage } from "@/components/pages/specialties";

export const metadata = pageMeta(d, "/specialties", d.specialtiesPage.meta);
export default function Page() {
  return <SpecialtiesPage d={d} />;
}
