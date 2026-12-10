import { CheckCircle2, CircleDashed, CircleDot, Clock, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const map: Record<string, { cls: string; Icon: typeof Clock }> = {
  draft: { cls: "bg-zinc-100 text-zinc-600", Icon: CircleDashed },
  issued: { cls: "bg-amber-50 text-amber-800", Icon: Clock },
  partial: { cls: "bg-sky-50 text-sky-800", Icon: CircleDot },
  paid: { cls: "bg-emerald-50 text-emerald-800", Icon: CheckCircle2 },
  void: { cls: "bg-zinc-100 text-zinc-500 line-through", Icon: XCircle },
  active: { cls: "bg-emerald-50 text-emerald-800", Icon: CircleDot },
  completed: { cls: "bg-zinc-100 text-zinc-600", Icon: CheckCircle2 },
  expired: { cls: "bg-red-50 text-red-700", Icon: XCircle },
  refunded: { cls: "bg-zinc-100 text-zinc-500", Icon: XCircle },
  ordered: { cls: "bg-sky-50 text-sky-800", Icon: Clock },
  received: { cls: "bg-emerald-50 text-emerald-800", Icon: CheckCircle2 },
  cancelled: { cls: "bg-zinc-100 text-zinc-500", Icon: XCircle },
};

/** Status pill with an icon, so state is never shown by color alone. */
export function InvoiceStatus({ status, label }: { status: string; label: string }) {
  const { cls, Icon } = map[status] ?? map.draft!;
  return (
    <span className={cn("badge gap-1", cls)}>
      <Icon className="size-3.5" aria-hidden />
      {label}
    </span>
  );
}
