import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BellOff, BellRing, CheckCircle2, MessageCircle, Pill } from "lucide-react";
import { renderSVG } from "uqr";
import { DocSheetActions } from "@/components/care/sheet-actions";
import { RxSheet } from "@/components/care/sheets";
import { careDictionaries } from "@/lib/dict-care";
import { noShowRxDict } from "@/lib/dict-noshow-rx";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { formatNumber } from "@/lib/utils";
import { sendRx, setRxReminders } from "@/server/actions/noshow-rx";
import { loadRx } from "@/server/care";
import { keChatReady } from "@/server/no-show";
import { pendingReminders, prescriptionFor, verifyUrl } from "@/server/rx";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Prescription" };

export default async function RxPrintPage({ params, searchParams }: { params: Promise<{ id: string; rxId: string }>; searchParams: Promise<{ sent?: string }> }) {
  const [ctx, { locale }, { id, rxId }, sp] = await Promise.all([requirePermission("medical", "read"), getI18n(), params, searchParams]);
  const d = careDictionaries[locale];
  const nd = noShowRxDict[locale].rx;
  const rx = await loadRx(ctx.orgId, id, rxId);
  if (!rx) notFound();
  const [record, waReady] = await Promise.all([prescriptionFor(ctx.orgId, id, rxId), keChatReady(ctx.orgId)]);
  const left = record ? await pendingReminders(record.id) : 0;
  const qr = record ? { svg: renderSVG(verifyUrl(record.code), { border: 1, ecc: "M" }), caption: `${nd.number} ${formatNumber(record.number, locale)}\n${nd.scan}` } : undefined;
  const hidden = (
    <>
      <input type="hidden" name="patientId" value={id} />
      <input type="hidden" name="rxId" value={rxId} />
    </>
  );
  return (
    <div className="space-y-4">
      <DocSheetActions printLabel={d.print}>
        <Link href={`/patients/${id}`} className="btn-outline"><ArrowRight className="size-4 ltr:rotate-180" />{d.back}</Link>
        <Link href={`/patients/${id}/rx`} className="btn-outline"><Pill className="size-4" />{d.rx.new}</Link>
        {rx.patient.phone && (
          <form action={sendRx}>
            {hidden}
            <button className="btn-outline text-emerald-700"><MessageCircle className="size-4" />{waReady ? nd.send : nd.sendViaLink}</button>
          </form>
        )}
        {waReady && rx.patient.phone && can(ctx.role, "medical", "write") && (
          <form action={setRxReminders}>
            {hidden}
            <input type="hidden" name="on" value={left > 0 ? "0" : "1"} />
            <button className="btn-outline">{left > 0 ? <><BellOff className="size-4" />{nd.remindersOff}</> : <><BellRing className="size-4" />{nd.reminders}</>}</button>
          </form>
        )}
      </DocSheetActions>
      {(sp.sent || left > 0) && (
        <div className="mx-auto max-w-2xl space-y-1 print:hidden">
          {sp.sent && <p className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2 text-sm text-emerald-800"><CheckCircle2 className="size-4" />{nd.sent}</p>}
          {left > 0 && <p className="flex items-center gap-2 rounded-xl bg-brand-50 px-4 py-2 text-sm text-brand-800"><BellRing className="size-4" />{nd.remindersOn(formatNumber(left, locale))}</p>}
        </div>
      )}
      {!waReady && <p className="mx-auto max-w-2xl text-xs text-muted print:hidden">{nd.needsKeChat} · <Link href="/integrations/kechat" className="text-brand-700 hover:underline">{noShowRxDict[locale].risk.connectKeChat}</Link></p>}
      <RxSheet rx={rx} d={d} locale={locale} qr={qr} />
    </div>
  );
}
