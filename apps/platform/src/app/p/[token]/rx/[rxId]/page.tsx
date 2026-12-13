import Link from "next/link";
import { notFound } from "next/navigation";
import { BellOff, CheckCircle2 } from "lucide-react";
import { renderSVG } from "uqr";
import { DocSheetActions } from "@/components/care/sheet-actions";
import { RxSheet } from "@/components/care/sheets";
import { careDictionaries } from "@/lib/dict-care";
import { noShowRxDict } from "@/lib/dict-noshow-rx";
import { getI18n } from "@/lib/i18n";
import { formatNumber } from "@/lib/utils";
import { stopRxRemindersFromPortal } from "@/server/actions/noshow-rx";
import { loadRx } from "@/server/care";
import { portalContext } from "@/server/portal-page";
import { pendingReminders, prescriptionFor, verifyUrl } from "@/server/rx";

export const metadata = { title: "Prescription", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export const dynamic = "force-dynamic";

export default async function PortalRxPage({ params, searchParams }: { params: Promise<{ token: string; rxId: string }>; searchParams: Promise<{ stopped?: string }> }) {
  const [{ token, rxId }, { locale }, sp] = await Promise.all([params, getI18n(), searchParams]);
  const ctx = await portalContext(token);
  const rx = await loadRx(ctx.p.organizationId, ctx.p.id, rxId);
  if (!rx) notFound();
  const d = careDictionaries[locale];
  const nd = noShowRxDict[locale].rx;
  const record = await prescriptionFor(ctx.p.organizationId, ctx.p.id, rxId);
  const left = record ? await pendingReminders(record.id) : 0;
  const qr = record ? { svg: renderSVG(verifyUrl(record.code), { border: 1, ecc: "M" }), caption: `${nd.number} ${formatNumber(record.number, locale)}\n${nd.scan}` } : undefined;
  return (
    <main className="min-h-dvh space-y-4 bg-zinc-50 p-4 print:bg-white print:p-0">
      <DocSheetActions printLabel={d.print}>
        <Link href={`/p/${token}`} className="btn-outline">{d.back}</Link>
        {left > 0 && (
          <form action={stopRxRemindersFromPortal}>
            <input type="hidden" name="token" value={token} />
            <input type="hidden" name="rxId" value={rxId} />
            <button className="btn-outline"><BellOff className="size-4" />{nd.stopFromPortal}</button>
          </form>
        )}
      </DocSheetActions>
      {sp.stopped && <p className="mx-auto flex max-w-2xl items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2 text-sm text-emerald-800 print:hidden"><CheckCircle2 className="size-4" />{nd.stopped}</p>}
      <RxSheet rx={rx} d={d} locale={locale} qr={qr} />
    </main>
  );
}
