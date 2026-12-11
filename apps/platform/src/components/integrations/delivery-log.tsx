import { intlTag } from "@/lib/locale";
import type { Locale } from "@/lib/locale";
import { RotateCcw } from "lucide-react";
import { integrationsDict } from "@/lib/dict-integrations";
import { cn } from "@/lib/utils";
import { retryDeliveries } from "@/server/actions/webhooks";
import { recentEvents } from "@/server/integrations/stats";

const tone: Record<string, string> = {
  sent: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  pending: "bg-zinc-100 text-zinc-600 ring-zinc-200",
  skipped: "bg-zinc-50 text-zinc-500 ring-zinc-200",
  failed: "bg-amber-50 text-amber-800 ring-amber-200",
  dead: "bg-red-50 text-red-700 ring-red-200",
};

/** Last events sent to one connection (KeChat, KePixel or a clinic webhook), with a resend button. */
export async function DeliveryLog({ connectionId, locale, timezone, manage }: { connectionId: string; locale: Locale; timezone: string; manage: boolean }) {
  const d = integrationsDict[locale].log;
  const rows = await recentEvents(connectionId, 12);
  const fmt = new Intl.DateTimeFormat(intlTag(locale), { timeZone: timezone, day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  const anyFailed = rows.some((r) => r.status === "failed" || r.status === "dead");
  return (
    <details className="group rounded-2xl ring-1 ring-line" open={anyFailed}>
      <summary className="flex cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-sm font-medium">
        {d.title}
        {anyFailed && manage && (
          <form action={retryDeliveries}>
            <input type="hidden" name="id" value={connectionId} />
            <button className="btn-ghost px-2.5 py-1 text-xs"><RotateCcw className="size-3.5" />{d.retry}</button>
          </form>
        )}
      </summary>
      {rows.length === 0 ? (
        <p className="border-t border-line px-4 py-3 text-sm text-muted">{d.empty}</p>
      ) : (
        <div className="overflow-x-auto border-t border-line">
          <table className="w-full text-sm">
            <thead className="text-xs text-muted">
              <tr><th className="px-4 py-2 text-start font-medium">{d.when}</th><th className="px-4 py-2 text-start font-medium">{d.event}</th><th className="px-4 py-2 text-start font-medium">{d.state}</th><th className="px-4 py-2 text-start font-medium">{d.tries}</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-line/60">
                  <td className="whitespace-nowrap px-4 py-2 text-muted">{fmt.format(r.createdAt)}</td>
                  <td className="px-4 py-2">{d.events[r.type] ?? r.type}</td>
                  <td className="px-4 py-2">
                    <span className={cn("badge ring-1", tone[r.status] ?? tone.pending)}>{d.status[r.status] ?? r.status}</span>
                    {r.lastError && r.status !== "sent" && <span className="ms-2 text-xs text-muted" dir="ltr">{r.lastError.slice(0, 60)}</span>}
                  </td>
                  <td className="px-4 py-2 tabular-nums text-muted">{r.attempts}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </details>
  );
}
