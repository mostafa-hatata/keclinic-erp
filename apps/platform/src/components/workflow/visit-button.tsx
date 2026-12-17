import Link from "next/link";
import { Stethoscope } from "lucide-react";
import { todayIn } from "@/lib/time";
import { cn } from "@/lib/utils";
import { startVisit } from "@/server/actions/desk";

/**
 * The way into the doctor screen (/visit/<appointment id>). For a booking today that hasn't started,
 * it reads "Start visit" and moves it to "In session" on the way; otherwise it just opens the screen.
 * Render it only for people who can read medical records.
 */
export function VisitButton({
  a,
  tz,
  canStart,
  l,
  size = "sm",
  primary,
  className,
}: {
  a: { id: string; status: string; startsAt: Date };
  tz: string;
  /** may change the booking's status (appointment:update) */
  canStart: boolean;
  l: { open: string; start: string };
  size?: "sm" | "md" | "badge";
  primary?: boolean;
  className?: string;
}) {
  if (a.status === "cancelled" || a.status === "no_show") return null;
  const startable = canStart && (a.status === "booked" || a.status === "confirmed" || a.status === "arrived") && todayIn(tz, a.startsAt) === todayIn(tz);
  const cls = cn(
    size === "badge"
      ? "badge gap-1 bg-brand-50 text-brand-800 hover:bg-brand-100"
      : cn(primary || startable ? "btn-primary" : "btn-outline", size === "sm" ? "px-3 py-1.5 text-xs" : "w-full"),
    className,
  );
  const icon = <Stethoscope className={size === "badge" ? "size-3" : "size-4"} />;
  if (!startable) {
    return <Link href={`/visit/${a.id}`} className={cls}>{icon}{l.open}</Link>;
  }
  return (
    <form action={startVisit} className={size === "md" ? "w-full" : undefined}>
      <input type="hidden" name="id" value={a.id} />
      <button className={cls}>{icon}{l.start}</button>
    </form>
  );
}
