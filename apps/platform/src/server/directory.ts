import "server-only";
import { and, arrayContains, avg, count, eq, gte, inArray, min, ne, sql } from "drizzle-orm";
import { db, schema } from "@keclinic/db";
import { matchesQuery, rankScore } from "@/lib/directory/rank";
import { isDirSpecialty } from "@/lib/dict-directory";
import { resolveFeatures, type Plan } from "./plans";

export type DirectoryFilter = { specialty?: string; city?: string; q?: string };

export type DirectoryClinic = {
  id: string;
  slug: string;
  name: string;
  logo: string | null;
  country: "EG" | "SA";
  currency: string;
  city: string | null;
  area: string | null;
  tagline: string | null;
  about: string | null;
  specialties: string[];
  services: number;
  minPrice: number | null;
  rating: number | null;
  ratings: number;
  listedAt: Date | null;
};

/** Listed clinics whose online booking is really open (setting on, plan allows it, not suspended). */
async function openListings(filter: { specialty?: string; city?: string; slug?: string }) {
  const rows = await db
    .select({
      id: schema.organization.id,
      slug: schema.organization.slug,
      name: schema.organization.name,
      logo: schema.organization.logo,
      plan: schema.clinicSettings.plan,
      country: schema.clinicSettings.country,
      currency: schema.clinicSettings.currency,
      specialties: schema.clinicSettings.specialties,
      profile: schema.clinicSettings.profile,
      city: schema.clinicListing.city,
      area: schema.clinicListing.area,
      tagline: schema.clinicListing.tagline,
      listedAt: schema.clinicListing.listedAt,
    })
    .from(schema.clinicListing)
    .innerJoin(schema.organization, eq(schema.organization.id, schema.clinicListing.organizationId))
    .innerJoin(schema.clinicSettings, eq(schema.clinicSettings.organizationId, schema.clinicListing.organizationId))
    .where(
      and(
        eq(schema.clinicListing.listed, true),
        eq(schema.clinicSettings.onlineBooking, true),
        ne(schema.clinicSettings.plan, "suspended"),
        sql`${schema.organization.slug} is not null`,
        filter.city ? eq(schema.clinicListing.city, filter.city) : undefined,
        filter.specialty ? arrayContains(schema.clinicSettings.specialties, [filter.specialty]) : undefined,
        filter.slug ? eq(schema.organization.slug, filter.slug) : undefined,
      ),
    );
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const overrides = await db
    .select({ org: schema.clinicFeature.organizationId, feature: schema.clinicFeature.feature, enabled: schema.clinicFeature.enabled })
    .from(schema.clinicFeature)
    .where(and(inArray(schema.clinicFeature.organizationId, ids), eq(schema.clinicFeature.feature, "online_booking")));
  return rows.filter((r) => resolveFeatures(r.plan as Plan, overrides.filter((o) => o.org === r.id)).has("online_booking"));
}

async function enrich(rows: Awaited<ReturnType<typeof openListings>>): Promise<DirectoryClinic[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const [svc, fb] = await Promise.all([
    db
      .select({
        org: schema.service.organizationId,
        n: count(),
        minPrice: min(sql<string>`nullif(${schema.service.price}, 0)`),
      })
      .from(schema.service)
      .where(and(inArray(schema.service.organizationId, ids), eq(schema.service.active, true)))
      .groupBy(schema.service.organizationId),
    db
      .select({ org: schema.visitFeedback.organizationId, n: count(), avg: avg(schema.visitFeedback.rating) })
      .from(schema.visitFeedback)
      .where(inArray(schema.visitFeedback.organizationId, ids))
      .groupBy(schema.visitFeedback.organizationId),
  ]);
  return rows
    .map((r) => {
      const s = svc.find((x) => x.org === r.id);
      const f = fb.find((x) => x.org === r.id);
      return {
        id: r.id,
        slug: r.slug!,
        name: r.name,
        logo: r.logo,
        country: r.country,
        currency: r.currency,
        city: r.city,
        area: r.area,
        tagline: r.tagline,
        about: r.profile?.about ?? null,
        specialties: r.specialties.filter(isDirSpecialty),
        services: Number(s?.n ?? 0),
        minPrice: s?.minPrice ? Number(s.minPrice) : null,
        rating: f?.avg ? Math.round(Number(f.avg) * 10) / 10 : null,
        ratings: Number(f?.n ?? 0),
        listedAt: r.listedAt,
      };
    })
    .filter((c) => c.services > 0);
}

export async function directoryClinics(filter: DirectoryFilter): Promise<DirectoryClinic[]> {
  const list = await enrich(await openListings(filter));
  return list
    .filter((c) => !filter.q || matchesQuery(c, filter.q))
    .sort((a, z) => rankScore(z) - rankScore(a) || (z.listedAt?.getTime() ?? 0) - (a.listedAt?.getTime() ?? 0));
}

/** How many open listings each city and specialty has, for the browse links (empty ones are hidden). */
export async function directoryCounts() {
  const list = await enrich(await openListings({}));
  const cities = new Map<string, number>();
  const specialties = new Map<string, number>();
  const pairs = new Map<string, number>();
  for (const c of list) {
    if (c.city) cities.set(c.city, (cities.get(c.city) ?? 0) + 1);
    for (const s of c.specialties) {
      specialties.set(s, (specialties.get(s) ?? 0) + 1);
      if (c.city) pairs.set(`${s}/${c.city}`, (pairs.get(`${s}/${c.city}`) ?? 0) + 1);
    }
  }
  return { total: list.length, cities, specialties, pairs, clinics: list };
}

export async function directoryClinic(slug: string): Promise<DirectoryClinic | null> {
  if (!/^[a-z0-9-]{3,60}$/.test(slug)) return null;
  const [c] = await enrich(await openListings({ slug }));
  return c ?? null;
}

/** Bookings that came through the directory in the last 30 days (shown to the clinic on its listing card). */
export async function directoryBookings30d(orgId: string) {
  const [r] = await db
    .select({ n: count() })
    .from(schema.appointment)
    .where(and(eq(schema.appointment.organizationId, orgId), eq(schema.appointment.source, "directory"), gte(schema.appointment.createdAt, new Date(Date.now() - 30 * 86_400_000))));
  return Number(r?.n ?? 0);
}
