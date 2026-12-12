import { MessageCircle } from "lucide-react";
import { ActionForm } from "@/components/action-form";
import type { MarketingDict } from "@/lib/dict-marketing";
import { queueBulk } from "@/server/actions/marketing";

/** WhatsApp button for one patient: opens WhatsApp with the tool's message and records the contact. */
export function WaButton({ kind, patientId, label, sent, text }: { kind: string; patientId: string; label: string; sent?: string | null; text?: string }) {
  const q = new URLSearchParams({ kind, patient: patientId, ...(text ? { text } : {}) });
  return (
    <a href={`/api/marketing/wa?${q}`} target="_blank" rel="noopener noreferrer" className={sent ? "btn-ghost gap-1.5 px-2 py-1 text-xs text-muted" : "btn-outline gap-1.5 border-emerald-300 px-2.5 py-1 text-xs text-emerald-700"}>
      <MessageCircle className="size-3.5" />
      {sent ?? label}
    </a>
  );
}

/** "Send to all via KeChat" for a list of patients, shown only when KeChat is connected. */
export function QueueAll({ kind, ids, d, message }: { kind: string; ids: string[]; d: MarketingDict; message?: string }) {
  if (ids.length === 0) return null;
  return (
    <ActionForm action={queueBulk} submitLabel={d.common.sendAll(String(ids.length))} pendingLabel="…" errors={d.errors} success={d.common.saved} className="flex items-center gap-2">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="ids" value={ids.join(",")} />
      {message && <input type="hidden" name="message" value={message} />}
    </ActionForm>
  );
}
