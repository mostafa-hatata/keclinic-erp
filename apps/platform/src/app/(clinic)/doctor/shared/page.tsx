import { intlTag } from "@/lib/locale";
import Link from "next/link";
import { FolderLock } from "lucide-react";
import { EmptyState, PageHeader, Section } from "@/components/ui/page-header";
import { freelanceDict } from "@/lib/dict-freelance";
import { getI18n } from "@/lib/i18n";
import { activeSharesFor, requireDoctorHub } from "@/server/doctor";

export const metadata = { title: "Shared records" };

export default async function SharedPage() {
  const [{ ctx }, { locale }] = await Promise.all([requireDoctorHub(), getI18n()]);
  const d = freelanceDict[locale].shared;
  const rows = await activeSharesFor(ctx.user.id);
  const date = (x: Date) => new Intl.DateTimeFormat(intlTag(locale), { dateStyle: "medium" }).format(x);
  return (
    <div className="space-y-6">
      <PageHeader title={d.title} subtitle={d.subtitle} icon={FolderLock} />
      <Section>
        {rows.length === 0 ? (
          <EmptyState icon={FolderLock} title={d.empty} />
        ) : (
          <ul className="divide-y divide-line">
            {rows.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <span>
                  <span className="font-medium">{r.patient}</span>
                  <span className="block text-xs text-muted">{d.from} {r.clinic} · {d.until} {date(r.expiresAt)}</span>
                </span>
                <Link href={`/doctor/shared/${r.id}`} className="btn-outline">{d.view}</Link>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
