import "server-only";
import { cache } from "react";
import { db, ensureCrmDefaults, refreshRecalls, syncLeadsWithBookings, SPECIALTIES, waNumber } from "@keclinic/db";
import { crmDictionaries } from "@/lib/dict-crm";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { requireFeature, requirePermission } from "./tenant";

/**
 * Entry point of every CRM page: checks the module is on and the role can read it,
 * loads the specialty defaults, and brings recalls and leads up to date (once per request).
 */
export const getCrm = cache(async () => {
  await requireFeature("crm");
  const [ctx, i18n] = await Promise.all([requirePermission("crm", "read"), getI18n()]);
  await ensureCrmDefaults(db, ctx.orgId, ctx.settings.specialties, ctx.settings.defaultLocale === "en" ? "en" : "ar");
  await Promise.all([refreshRecalls(db, ctx.orgId), syncLeadsWithBookings(db, ctx.orgId)]);
  const c = crmDictionaries[i18n.locale];
  const specialtyNames = ctx.settings.specialties.map((k) => {
    const s = SPECIALTIES.find((x) => x.key === k);
    return s ? (i18n.locale === "ar" ? s.nameAr : s.nameEn) : k;
  });
  return {
    ctx,
    ...i18n,
    c,
    manage: can(ctx.role, "crm", "manage"),
    specialtyNames,
    wa: (phone: string, text?: string) => `https://wa.me/${waNumber(phone, ctx.settings.country)}${text ? `?text=${encodeURIComponent(text)}` : ""}`,
  };
});

export function specialtyName(key: string | null | undefined, locale: string) {
  if (!key) return "";
  const s = SPECIALTIES.find((x) => x.key === key);
  return s ? (locale === "ar" ? s.nameAr : s.nameEn) : key;
}

/** "YYYY-MM-DDTHH:mm" in the clinic zone, for datetime-local defaults. */
export function localInput(d: Date, timeZone: string) {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d);
  const g = (t: string) => p.find((x) => x.type === t)?.value ?? "00";
  return `${g("year")}-${g("month")}-${g("day")}T${g("hour")}:${g("minute")}`;
}
