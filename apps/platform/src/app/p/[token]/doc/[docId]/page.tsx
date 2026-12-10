import Link from "next/link";
import { notFound } from "next/navigation";
import { DocSheetActions } from "@/components/care/sheet-actions";
import { DocSheet } from "@/components/care/sheets";
import { careDictionaries } from "@/lib/dict-care";
import { getI18n } from "@/lib/i18n";
import { loadDocument } from "@/server/care";
import { portalContext } from "@/server/portal-page";

export const metadata = { title: "Medical document", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export const dynamic = "force-dynamic";

export default async function PortalDocPage({ params }: { params: Promise<{ token: string; docId: string }> }) {
  const [{ token, docId }, { locale }] = await Promise.all([params, getI18n()]);
  const ctx = await portalContext(token);
  const data = await loadDocument(ctx.p.organizationId, ctx.p.id, docId);
  if (!data || data.doc.voidedAt) notFound();
  const d = careDictionaries[locale];
  return (
    <main className="min-h-dvh space-y-4 bg-zinc-50 p-4 print:bg-white print:p-0">
      <DocSheetActions printLabel={d.print}><Link href={`/p/${token}`} className="btn-outline">{d.back}</Link></DocSheetActions>
      <DocSheet data={data} d={d} locale={locale} />
    </main>
  );
}
