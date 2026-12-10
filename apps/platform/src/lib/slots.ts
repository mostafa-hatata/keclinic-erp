/** Free-slot finder for the booking page and quick booking. Pure: works in minutes since midnight (clinic time). */

export type Interval = { start: number; end: number };

/** Hours used for a doctor who has not set a schedule yet: Saturday to Thursday, 12:00-21:00. */
export const DEFAULT_HOURS: Record<number, Interval[]> = {
  0: [{ start: 12 * 60, end: 21 * 60 }],
  1: [{ start: 12 * 60, end: 21 * 60 }],
  2: [{ start: 12 * 60, end: 21 * 60 }],
  3: [{ start: 12 * 60, end: 21 * 60 }],
  4: [{ start: 12 * 60, end: 21 * 60 }],
  5: [],
  6: [{ start: 12 * 60, end: 21 * 60 }],
};

/**
 * Start minutes where a visit of `duration` fits inside working hours without
 * touching a busy interval. `notBefore` hides slots that are too soon (e.g. now + 60 min on today).
 */
export function freeSlots(opts: { hours: Interval[]; busy: Interval[]; duration: number; step?: number; notBefore?: number }): number[] {
  const step = opts.step ?? 15;
  const out: number[] = [];
  for (const h of opts.hours) {
    // align to the step grid
    let s = Math.ceil(h.start / step) * step;
    for (; s + opts.duration <= h.end; s += step) {
      if (opts.notBefore !== undefined && s < opts.notBefore) continue;
      const e = s + opts.duration;
      if (opts.busy.some((b) => b.start < e && b.end > s)) continue;
      out.push(s);
    }
  }
  return [...new Set(out)].sort((a, b) => a - b);
}

/** "13:30" <-> 810 */
export function hhmm(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}
export function parseHhmm(s: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const v = +m[1]! * 60 + +m[2]!;
  return +m[1]! <= 24 && +m[2]! < 60 && v <= 24 * 60 ? v : null;
}

/** Weekday (0 Sunday) of a "YYYY-MM-DD" date. */
export function weekdayOf(date: string): number {
  return new Date(`${date}T12:00:00Z`).getUTCDay();
}
