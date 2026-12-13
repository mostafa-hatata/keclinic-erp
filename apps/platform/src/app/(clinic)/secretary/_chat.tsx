import { cn } from "@/lib/utils";

/** One WhatsApp-style message bubble. Outgoing on the clinic's side, incoming on the patient's. */
export function Bubble({ out, who, body, at, failed, author }: { out: boolean; who: string; body: string; at: string; failed: string | null; author: string }) {
  const text = body.replace(/\[image id=[^\]]+\]\s*(\S+)/g, "📷 $1");
  return (
    <div className={cn("flex", out ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[80%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm shadow-sm",
          out ? (author === "staff" ? "bg-amber-50 ring-1 ring-amber-200 dark:bg-amber-500/10" : "bg-emerald-50 ring-1 ring-emerald-200 dark:bg-emerald-500/10") : "bg-zinc-100 dark:bg-white/10",
        )}
      >
        <p className="mb-0.5 text-[11px] font-medium text-muted">{who}</p>
        <p dir="auto">{text}</p>
        <p className="mt-1 text-end text-[10px] text-muted">
          {at}
          {failed && <span className="ms-2 text-red-600">{failed}</span>}
        </p>
      </div>
    </div>
  );
}
