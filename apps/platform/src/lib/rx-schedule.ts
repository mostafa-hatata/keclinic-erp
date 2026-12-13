/**
 * Medicine reminders: read how often and how long from what the doctor wrote
 * ("3 مرات يومياً", "كل 8 ساعات", "BID", "for 5 days", "أسبوعين") and turn it into WhatsApp reminder times.
 */
import { addDays, zonedToUtc } from "./time";

export type ScheduleLine = { drug: string; frequency?: string; duration?: string };

const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const norm = (s: string) =>
  s
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .toLowerCase()
    .trim();

const WORDS: [RegExp, number][] = [
  [/\b(qid|qds)\b|اربع(ه)? مرات|4 مرات|four times/, 4],
  [/\b(tid|tds)\b|(تلات|ثلاث|تلت|ثلاثه|تلاته) مرات|3 مرات|three times|thrice/, 3],
  [/\b(bid|bd)\b|مرتين|twice|two times/, 2],
  [/\b(od|qd|once|daily|nocte|hs|qhs)\b|مره (واحده )?(في اليوم|يوميا|يومياً)|مره واحده|يوميا|يومياً|قبل النوم|at night|bedtime|every day|per day/, 1],
];

/** Times a day, or null when it is "as needed" or unreadable. */
export function dosesPerDay(freq: string | undefined): number | null {
  if (!freq) return null;
  const f = norm(freq);
  if (/\bprn\b|عند اللزوم|عند الحاجه|as needed|when needed|if needed/.test(f)) return null;
  const every = /(?:every|q|كل)\s*(\d{1,2})\s*(?:h|hr|hrs|hours?|ساعه|ساعات)/.exec(f);
  if (every) {
    const h = Number(every[1]);
    if (h >= 4 && h <= 24) return Math.max(1, Math.min(6, Math.round(24 / h)));
  }
  const times = /(\d)\s*(?:x|×|times|مرات|مره)/.exec(f) ?? /(?:x|×)\s*(\d)\b/.exec(f);
  if (times) {
    const n = Number(times[1]);
    if (n >= 1 && n <= 6) return n;
  }
  for (const [re, n] of WORDS) if (re.test(f)) return n;
  return null;
}

/** Number of days, or null when not written. Capped at 30. */
export function durationDays(dur: string | undefined): number | null {
  if (!dur) return null;
  const d = norm(dur);
  const cap = (n: number) => (n > 0 ? Math.min(30, n) : null);
  const num = /(\d{1,3})\s*(days?|d\b|يوم|ايام|weeks?|w\b|اسبوع|اسابيع|months?|شهر|شهور|اشهر)/.exec(d);
  if (num) {
    const n = Number(num[1]);
    const unit = num[2]!;
    if (/week|^w$|اسبوع|اسابيع/.test(unit)) return cap(n * 7);
    if (/month|شهر|شهور|اشهر/.test(unit)) return cap(n * 30);
    return cap(n);
  }
  if (/يومين/.test(d)) return 2;
  if (/اسبوعين|two weeks|2 weeks/.test(d)) return 14;
  if (/اسبوع|a week|one week/.test(d)) return 7;
  if (/شهر|a month|one month/.test(d)) return 30;
  const bare = /^(\d{1,2})$/.exec(d);
  return bare ? cap(Number(bare[1])) : null;
}

/** Wall-clock times for n doses a day; bedtime-only lines go at 22:00. */
export function doseTimes(n: number, bedtime = false): string[] {
  if (bedtime && n === 1) return ["22:00"];
  return (
    { 1: ["09:00"], 2: ["09:00", "21:00"], 3: ["08:00", "15:00", "22:00"], 4: ["08:00", "13:00", "18:00", "22:00"], 5: ["08:00", "12:00", "16:00", "20:00", "23:00"], 6: ["07:00", "11:00", "15:00", "19:00", "22:00", "23:30"] } as Record<number, string[]>
  )[n]!;
}

export const DEFAULT_DAYS = 7;
export const MAX_REMINDERS = 90;

/**
 * Reminder times from `startDay` (the clinic's local date) in `timeZone`, merged so
 * medicines due at the same time go in one message. Skips times already past `now`.
 */
export function reminderSchedule(lines: ScheduleLine[], startDay: string, timeZone: string, now = new Date()): { sendAt: Date; drugs: string[] }[] {
  const slots = new Map<number, string[]>();
  for (const l of lines) {
    const n = dosesPerDay(l.frequency);
    if (!n) continue;
    const days = durationDays(l.duration) ?? DEFAULT_DAYS;
    const bedtime = /قبل النوم|at night|bedtime|\bhs\b|nocte/.test(norm(l.frequency ?? ""));
    for (let d = 0; d < days; d++) {
      const day = addDays(startDay, d);
      for (const t of doseTimes(n, bedtime)) {
        const at = zonedToUtc(`${day}T${t}`, timeZone);
        if (at.getTime() <= now.getTime()) continue;
        const k = at.getTime();
        slots.set(k, [...(slots.get(k) ?? []), l.drug]);
      }
    }
  }
  return [...slots.entries()]
    .sort((a, b) => a[0] - b[0])
    .slice(0, MAX_REMINDERS)
    .map(([k, drugs]) => ({ sendAt: new Date(k), drugs }));
}
