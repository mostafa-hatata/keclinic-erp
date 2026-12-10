import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Pill } from "lucide-react";
import { DocSheetActions } from "@/components/care/sheet-actions";
import { RxSheet } from "@/components/care/sheets";
import { careDictionaries } from "@/lib/dict-care";
import { getI18n } from "@/lib/i18n";
import { loadRx } from "@/server/care";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Prescription" };

export default async function RxPrintPage({ params }: { params: Promise<{ id: string; rxId: string }> }) {
  const [ctx, { locale }, { id, rxId }] = await Promise.all([requirePermission("medical", "read"), getI18n(), params]);
  const d = careDictionaries[locale];
  const rx = await loadRx(ctx.orgId, id, rxId);
  if (!rx) notFound();
  return (
    <div className="space-y-4">
      <DocSheetActions printLabel={d.print}>
        <Link href={`/patients/${id}`} className="btn-outline"><ArrowRight className="size-4 ltr:rotate-180" />{d.back}</Link>
        <Link href={`/patients/${id}/rx`} className="btn-outline"><Pill className="size-4" />{d.rx.new}</Link>
      </DocSheetActions>
      <RxSheet rx={rx} d={d} locale={locale} />
    </div>
  );
}
