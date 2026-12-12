import "server-only";
import { redirect } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { db, newId, schema } from "@keclinic/db";
import type { MarketingSettings } from "@keclinic/db/schema";
import { env } from "@/lib/env";
import { waLink } from "@/lib/freelance";
import { marketingDict } from "@/lib/dict-marketing";
import { toLocale } from "@/lib/locale";
import { fillTemplate, firstName } from "@/lib/marketing/tools";
import { lookupProviders } from "./lookups";
import { resolveFeatures, type MarketingFeature, type Plan } from "./plans";
import { requireClinic } from "./tenant";

/** Gate for a marketing tool page: sends clinics without the add-on to the Marketing page. */
export async function requireTool(key: MarketingFeature) {
  const ctx = await requireClinic();
  if (!ctx.features.has(key)) redirect(`/marketing?locked=${key}#${key}`);
  return ctx;
}

export async function getMarketingSettings(orgId: string): Promise<MarketingSettings> {
  const [row] = await db.select({ data: schema.marketingSettings.data }).from(schema.marketingSettings).where(eq(schema.marketingSettings.organizationId, orgId)).limit(1);
  return row?.data ?? {};
}

export async function saveMarketingSettings(orgId: string, patch: Partial<MarketingSettings>) {
  const data = { ...(await getMarketingSettings(orgId)), ...patch };
  await db.insert(schema.marketingSettings).values({ organizationId: orgId, data }).onConflictDoUpdate({ target: schema.marketingSettings.organizationId, set: { data } });
}

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|headless|lighthouse/i;

/** Records a marketing event (site view, link click...). Bots and link previews are skipped. */
export async function logEvent(orgId: string, kind: string, opts: { refId?: string | null; source?: string | null; ua?: string | null } = {}) {
  if (opts.ua && BOT.test(opts.ua)) return;
  await db.insert(schema.mktEvent).values({ id: newId("mev"), organizationId: orgId, kind, refId: opts.refId ?? null, source: opts.source?.slice(0, 60) ?? null });
}

/** utm_source if present, else the referring site's host (not our own host). */
export function trafficSource(utmSource: string | undefined, referer: string | null): string | null {
  if (utmSource) return utmSource.toLowerCase();
  if (!referer) return null;
  try {
    const host = new URL(referer).host.replace(/^www\./, "");
    const own = new URL(env.appUrl).host;
    if (host === own) return null;
    if (/(^|\.)instagram\.com$/.test(host)) return "instagram";
    if (/(^|\.)facebook\.com$|fb\.com$/.test(host)) return "facebook";
    if (/(^|\.)google\./.test(host)) return "google";
    if (/(^|\.)tiktok\.com$/.test(host)) return "tiktok";
    return host;
  } catch {
    return null;
  }
}

export const publicUrl = (path: string) => `${env.appUrl.replace(/\/$/, "")}${path}`;

/** Everything the public clinic website needs. */
export async function loadSite(slug: string) {
  if (!/^[a-z0-9-]{3,60}$/.test(slug)) return null;
  const [row] = await db
    .select({ id: schema.organization.id, name: schema.organization.name, slug: schema.organization.slug, logo: schema.organization.logo, settings: schema.clinicSettings, site: schema.clinicSite })
    .from(schema.organization)
    .innerJoin(schema.clinicSettings, eq(schema.clinicSettings.organizationId, schema.organization.id))
    .leftJoin(schema.clinicSite, eq(schema.clinicSite.organizationId, schema.organization.id))
    .where(eq(schema.organization.slug, slug))
    .limit(1);
  if (!row || row.settings.plan === "suspended") return null;
  const features = await db
    .select({ feature: schema.clinicFeature.feature, enabled: schema.clinicFeature.enabled })
    .from(schema.clinicFeature)
    .where(eq(schema.clinicFeature.organizationId, row.id));
  const set = resolveFeatures(row.settings.plan as Plan, features);
  return { ...row, features: set, addonOn: set.has("mkt_website"), bookingOpen: row.settings.onlineBooking && set.has("online_booking") };
}

export async function siteServices(orgId: string) {
  return db
    .select({ id: schema.service.id, nameAr: schema.service.nameAr, nameEn: schema.service.nameEn, category: schema.service.category, duration: schema.service.durationMinutes, price: schema.service.price })
    .from(schema.service)
    .where(and(eq(schema.service.organizationId, orgId), eq(schema.service.active, true)))
    .orderBy(asc(schema.service.category), asc(schema.service.nameAr))
    .limit(12);
}

export async function siteDoctors(orgId: string) {
  return (await lookupProviders(orgId)).filter((p) => p.bookableOnline).map((p) => ({ id: p.id, name: p.name, title: p.title }));
}

/** WhatsApp number of the clinic: profile WhatsApp, else its phone. */
export function clinicWhatsapp(settings: { phone: string | null; profile: { whatsapp?: string } }, text?: string) {
  return waLink(settings.profile?.whatsapp || settings.phone, text);
}

export type Kind = "birthday" | "occasion" | "winback" | "review";

/** The message a patient gets from a tool, with their name and the clinic's links filled in. */
export async function composeMessage(orgId: string, kind: Kind, patient: { id: string; fullName: string }, override?: string) {
  const [org] = await db.select({ name: schema.organization.name, slug: schema.organization.slug, locale: schema.clinicSettings.defaultLocale }).from(schema.organization).innerJoin(schema.clinicSettings, eq(schema.clinicSettings.organizationId, schema.organization.id)).where(eq(schema.organization.id, orgId)).limit(1);
  const s = await getMarketingSettings(orgId);
  const l = toLocale(org?.locale) === "en" ? "en" : "ar";
  const d = marketingDict[l];
  const link =
    kind === "review" ? publicUrl(`/r/${org?.slug}?p=${patient.id}`) : kind === "winback" ? publicUrl(`/book/${org?.slug}?utm_source=winback`) : "";
  const tpl =
    override ??
    (kind === "review" ? s.reviewMessage || d.reviews.defaultMsg : kind === "winback" ? s.winbackMessage || d.winback.defaultMsg : kind === "birthday" ? s.birthdayMessage || d.occasions.defaultBirthday : "");
  return fillTemplate(tpl, { name: firstName(patient.fullName), clinic: org?.name ?? "", link }).trim();
}

