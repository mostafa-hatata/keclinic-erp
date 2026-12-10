import Link from "next/link";
import { notFound } from "next/navigation";
import { DocSheetActions } from "@/components/care/sheet-actions";
import { RxSheet } from "@/components/care/sheets";
import { careDictionaries } from "@/lib/dict-care";
import { getI18n } from "@/lib/i18n";
import { loadRx } from "@/server/care";
import { portalContext } from "@/server/portal-page";

export const metadata = { title: "Prescription", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export const dynamic = "force-dynamic";

export default async function PortalRxPage({ params }: { params: Promise<{ token: string; rxId: string }> }) {
  const [{ token, rxId }, { locale }] = await Promise.all([params, getI18n()]);
  const ctx = await portalContext(token);
  const rx = await loadRx(ctx.p.organizationId, ctx.p.id, rxId);
  if (!rx) notFound();
  const d = careDictionaries[locale];
  return (
    <main className="min-h-dvh space-y-4 bg-zinc-50 p-4 print:bg-white print:p-0">
      <DocSheetActions printLabel={d.print}><Link href={`/p/${token}`} className="btn-outline">{d.back}</Link></DocSheetActions>
      <RxSheet rx={rx} d={d} locale={locale} />
    </main>
  );
}
