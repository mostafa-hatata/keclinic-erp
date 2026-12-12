import { intlTag } from "@/lib/locale";
import type { ClinicProfile, Weekday } from "@keclinic/db/schema";

/** The week as clinics in Egypt and Saudi Arabia count it. */
export const WEEKDAYS: Weekday[] = ["sat", "sun", "mon", "tue", "wed", "thu", "fri"];

/** "09:00" → "9:00 ص" / "9:00 AM" */
export function formatHour(hhmm: string, locale: string) {
  const [h, m] = hhmm.split(":").map(Number);
  const d = new Date(Date.UTC(2026, 0, 1, h, m));
  return new Intl.DateTimeFormat(intlTag(locale), { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(d);
}

/** Days grouped for display: consecutive days with the same hours share a line. */
export function hoursLines(hours: ClinicProfile["hours"], dayName: Record<Weekday, string>, locale: string, closed: string) {
  const lines: { days: string; text: string }[] = [];
  let start = 0;
  const key = (d: Weekday) => (hours?.[d] ? `${hours[d]!.open}-${hours[d]!.close}` : "x");
  for (let i = 1; i <= WEEKDAYS.length; i++) {
    if (i < WEEKDAYS.length && key(WEEKDAYS[i]!) === key(WEEKDAYS[start]!)) continue;
    const a = WEEKDAYS[start]!;
    const b = WEEKDAYS[i - 1]!;
    const h = hours?.[a];
    lines.push({ days: a === b ? dayName[a] : `${dayName[a]} - ${dayName[b]}`, text: h ? `${formatHour(h.open, locale)} - ${formatHour(h.close, locale)}` : closed });
    start = i;
  }
  return lines;
}
