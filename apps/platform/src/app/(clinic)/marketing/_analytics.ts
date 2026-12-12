import { intlTag } from "@/lib/locale";

/** The last n months as YYYY-MM keys (oldest first), with labels, for charts that must show empty months too. */
export function lastMonths(n: number, locale: string) {
  const now = new Date();
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (n - 1 - i), 1));
    return { key: d.toISOString().slice(0, 7), label: new Intl.DateTimeFormat(intlTag(locale), { month: "short", timeZone: "UTC" }).format(d) };
  });
}

export function lastDays(n: number, locale: string) {
  const now = new Date();
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (n - 1 - i)));
    return { key: d.toISOString().slice(0, 10), label: new Intl.DateTimeFormat(intlTag(locale), { day: "numeric", month: "short", timeZone: "UTC" }).format(d) };
  });
}

export const rowsOf = <T,>(r: unknown) => r as T[];
export const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);
