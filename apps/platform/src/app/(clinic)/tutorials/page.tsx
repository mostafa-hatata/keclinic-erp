import { getI18n } from "@/lib/i18n";
import { tutorialsDict } from "@/lib/dict-tutorials";
import { TutorialGrid } from "./grid";

export const metadata = { title: "Video tutorials" };

export default async function TutorialsPage() {
  const { locale } = await getI18n();
  const d = tutorialsDict[locale];
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{d.title}</h1>
        <p className="mt-1 text-sm text-muted">{d.sub}</p>
      </div>
      <TutorialGrid locale={locale} />
    </div>
  );
}
