/** Time-zone helpers without extra dependencies. Clinic times are stored in UTC and shown in the clinic's zone. */

function offsetMs(at: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(at);
  const n = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const asUtc = Date.UTC(n("year"), n("month") - 1, n("day"), n("hour"), n("minute"), n("second"));
  return asUtc - Math.floor(at.getTime() / 1000) * 1000;
}

/** "2026-12-09T14:30" wall time in `timeZone` -> UTC Date. */
export function zonedToUtc(local: string, timeZone: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(local);
  if (!m) throw new Error("Bad local time");
  const guess = Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!, +(m[4] ?? 0), +(m[5] ?? 0));
  const first = guess - offsetMs(new Date(guess), timeZone);
  // second pass handles DST edges
  return new Date(guess - offsetMs(new Date(first), timeZone));
}

/** Today's date ("YYYY-MM-DD") in the given zone. */
export function todayIn(timeZone: string, now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** UTC bounds of a calendar day in the given zone. */
export function dayRange(date: string, timeZone: string): { start: Date; end: Date } {
  return { start: zonedToUtc(date, timeZone), end: zonedToUtc(addDays(date, 1), timeZone) };
}

export function isDateString(s: string | undefined): s is string {
  return !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
}

/** Minutes since midnight of `at` in the clinic's zone. */
export function minutesInZone(at: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", hour: "2-digit", minute: "2-digit" }).formatToParts(at);
  const n = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return n("hour") * 60 + n("minute");
}

/** Monday-first start of the week containing `date` ("YYYY-MM-DD"). Saturday-first when `saturday` is true (Egypt/KSA clinics). */
export function weekStart(date: string, saturday = true): string {
  const d = new Date(`${date}T12:00:00Z`).getUTCDay(); // 0 Sun .. 6 Sat
  const back = saturday ? (d + 1) % 7 : (d + 6) % 7;
  return addDays(date, -back);
}

/** Puts overlapping intervals side by side: returns lane index and lane count per item. */
export function layoutLanes<T extends { start: number; end: number }>(items: T[]): (T & { lane: number; lanes: number })[] {
  const sorted = [...items].sort((a, b) => a.start - b.start || b.end - a.end);
  const out: (T & { lane: number; lanes: number })[] = [];
  let group: (T & { lane: number; lanes: number })[] = [];
  let groupEnd = -Infinity;
  const flush = () => {
    const lanes = Math.max(1, ...group.map((g) => g.lane + 1));
    for (const g of group) g.lanes = lanes;
    out.push(...group);
    group = [];
  };
  for (const it of sorted) {
    if (it.start >= groupEnd && group.length) flush();
    const used = new Set(group.filter((g) => g.end > it.start).map((g) => g.lane));
    let lane = 0;
    while (used.has(lane)) lane++;
    group.push({ ...it, lane, lanes: 1 });
    groupEnd = Math.max(groupEnd === -Infinity ? it.end : groupEnd, it.end);
  }
  if (group.length) flush();
  return out;
}
