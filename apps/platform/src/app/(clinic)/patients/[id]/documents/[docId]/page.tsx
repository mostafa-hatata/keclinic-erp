import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Ban } from "lucide-react";
import { DocSheetActions } from "@/components/care/sheet-actions";
import { DocSheet } from "@/components/care/sheets";
import { careDictionaries } from "@/lib/dict-care";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { voidDocument } from "@/server/actions/care";
import { loadDocument } from "@/server/care";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Medical document" };

export default async function DocumentPrintPage({ params }: { params: Promise<{ id: string; docId: string }> }) {
  const [ctx, { locale }, { id, docId }] = await Promise.all([requirePermission("medical", "read"), getI18n(), params]);
  const d = careDictionaries[locale];
  const data = await loadDocument(ctx.orgId, id, docId);
  if (!data) notFound();
  return (
    <div className="space-y-4">
      <DocSheetActions printLabel={d.print}>
        <Link href={`/patients/${id}/documents`} className="btn-outline"><ArrowRight className="size-4 ltr:rotate-180" />{d.back}</Link>
        {!data.doc.voidedAt && can(ctx.role, "medical", "write") && (
          <form action={voidDocument}>
            <input type="hidden" name="id" value={docId} />
            <button className="btn-ghost text-red-700"><Ban className="size-4" />{d.docs.void}</button>
          </form>
        )}
      </DocSheetActions>
      <DocSheet data={data} d={d} locale={locale} />
    </div>
  );
}
