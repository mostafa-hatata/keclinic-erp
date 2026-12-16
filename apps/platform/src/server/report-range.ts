import "server-only";
import { addDays, isDateString, todayIn, zonedToUtc } from "@/lib/time";

/** ?from=YYYY-MM-DD&to=YYYY-MM-DD in the clinic's time zone; defaults to this month. */
export function reportRange(sp: { from?: string | null; to?: string | null }, tz: string) {
  const today = todayIn(tz);
  const fromDay = sp.from && isDateString(sp.from) ? sp.from : `${today.slice(0, 7)}-01`;
  const toDay = sp.to && isDateString(sp.to) && sp.to >= fromDay ? sp.to : today;
  return { fromDay, toDay, from: zonedToUtc(fromDay, tz), to: zonedToUtc(addDays(toDay, 1), tz) };
}
