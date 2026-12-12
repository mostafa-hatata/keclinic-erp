import { intlTag } from "@/lib/locale";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatMoney(value: string | number | null | undefined, currency: string, locale: string, exact = false) {
  const n = typeof value === "string" ? Number(value) : (value ?? 0);
  return new Intl.NumberFormat(intlTag(locale), {
    style: "currency",
    currency,
    maximumFractionDigits: exact ? 2 : 0,
    minimumFractionDigits: 0,
  }).format(Number.isFinite(n) ? n : 0);
}

export function formatNumber(value: string | number | null | undefined, locale: string) {
  return new Intl.NumberFormat(intlTag(locale), { maximumFractionDigits: 2 }).format(Number(value ?? 0));
}

export function formatDate(d: Date | string, timeZone: string, locale: string) {
  const date = typeof d === "string" ? new Date(d.length === 10 ? `${d}T12:00:00Z` : d) : d;
  return new Intl.DateTimeFormat(intlTag(locale), { timeZone, day: "numeric", month: "short", year: "numeric" }).format(date);
}

export function formatDateTime(d: Date, timeZone: string, locale: string) {
  return new Intl.DateTimeFormat(intlTag(locale), {
    timeZone,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
}

export function formatTime(d: Date, timeZone: string, locale: string) {
  return new Intl.DateTimeFormat(intlTag(locale), {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
}
