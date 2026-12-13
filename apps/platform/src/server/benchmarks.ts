import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@keclinic/db";
import { WEEKDAYS } from "@/lib/clinic-profile";
import { BENCHMARK_OPTOUT_KEY, MIN_APPOINTMENTS, normCity, occupancy, openMinutes, type ClinicNumbers } from "@/lib/benchmarks";
import { addDays, todayIn } from "@/lib/time";

/**
 * Every eligible clinic's numbers, for market benchmarks. Read across all clinics, so it only
 * ever leaves this file as medians (see lib/benchmarks.ts). Cached in memory for a few hours:
 * the numbers move slowly and the queries scan every clinic.
 *
 * Periods: occupancy over the last 30 days, the rest over the last 90 days; return rate looks at
 * patients whose first visit was 3 to 15 months ago and asks whether they came back within 90 days.
 */
const TTL_MS = 6 * 60 * 60 * 1000;
let cache: { at: number; rows: ClinicNumbers[] } | null = null;

type Row = Record<string, unknown>;
const num = (v: unknown) => (v == null ? null : Number(v));

export async function allClinicNumbers(force = false): Promise<ClinicNumbers[]> {
  if (!force && cache && Date.now() - cache.at < TTL_MS) return cache.rows;
  const rows = await compute();
  cache = { at: Date.now(), rows };
  return rows;
}

/** Drop the cache (after a clinic opts in or out). */
export function forgetBenchmarks() {
  cache = null;
}

async function compute(): Promise<ClinicNumbers[]> {
  const [clinics, booked, visits, returns, tickets, fresh, prices] = await Promise.all([
    db.execute(sql`
      select s.organization_id as org, s.country, s.city, s.specialties[1] as specialty, s.timezone, s.profile -> 'hours' as hours,
        (select count(*) from appointment a where a.organization_id = s.organization_id and a.starts_at >= now() - interval '90 days' and a.starts_at < now() and a.status <> 'cancelled')::int as appts
      from clinic_settings s
      where s.plan <> 'suspended'
        and not exists (select 1 from clinic_feature f where f.organization_id = s.organization_id and f.feature = ${BENCHMARK_OPTOUT_KEY} and f.enabled)
    `),
    db.execute(sql`
      select organization_id as org,
        coalesce(sum(extract(epoch from ends_at - starts_at) / 60), 0)::float as minutes,
        count(distinct provider_user_id)::int as doctors
      from appointment
      where starts_at >= now() - interval '30 days' and starts_at < now() and status not in ('cancelled', 'no_show')
      group by 1
    `),
    db.execute(sql`
      select organization_id as org,
        count(*) filter (where status = 'no_show')::int as no_show,
        count(*) filter (where status in ('completed', 'no_show', 'arrived', 'in_session'))::int as due
      from appointment
      where starts_at >= now() - interval '90 days' and starts_at < now()
      group by 1
    `),
    db.execute(sql`
      with v as (select organization_id, patient_id, starts_at from appointment where status = 'completed'),
      f as (select organization_id, patient_id, min(starts_at) as first from v group by 1, 2)
      select f.organization_id as org, count(*)::int as eligible,
        count(*) filter (where exists (select 1 from v where v.organization_id = f.organization_id and v.patient_id = f.patient_id and v.starts_at > f.first and v.starts_at <= f.first + interval '90 days'))::int as returned
      from f
      where f.first < now() - interval '90 days' and f.first >= now() - interval '15 months'
      group by 1
    `),
    db.execute(sql`
      select organization_id as org, avg(total)::float as avg_ticket, count(*)::int as n
      from invoice
      where status not in ('void', 'draft') and total > 0 and issued_at >= now() - interval '90 days'
      group by 1
    `),
    db.execute(sql`
      select organization_id as org, count(*)::int as n from (
        select organization_id, patient_id, min(starts_at) as first from appointment where status = 'completed' group by 1, 2
      ) f where first >= now() - interval '90 days' group by 1
    `),
    db.execute(sql`
      select organization_id as org, lower(trim(name_en)) as name, min(price)::float as price
      from service where active and price > 0 and sessions = 1
      group by 1, 2
    `),
  ]);

  const by = <T,>(rows: unknown, f: (r: Row) => T) => new Map((rows as Row[]).map((r) => [String(r.org), f(r)]));
  const bookedBy = by(booked, (r) => ({ minutes: Number(r.minutes), doctors: Number(r.doctors) }));
  const visitsBy = by(visits, (r) => ({ noShow: Number(r.no_show), due: Number(r.due) }));
  const returnsBy = by(returns, (r) => ({ eligible: Number(r.eligible), returned: Number(r.returned) }));
  const ticketsBy = by(tickets, (r) => ({ avg: num(r.avg_ticket), n: Number(r.n) }));
  const freshBy = by(fresh, (r) => Number(r.n));
  const pricesBy = new Map<string, Record<string, number>>();
  for (const r of prices as Row[]) {
    const m = pricesBy.get(String(r.org)) ?? {};
    m[String(r.name)] = Number(r.price);
    pricesBy.set(String(r.org), m);
  }

  const out: ClinicNumbers[] = [];
  for (const c of clinics as Row[]) {
    const org = String(c.org);
    const tz = String(c.timezone);
    const today = todayIn(tz);
    const days = Array.from({ length: 30 }, (_, i) => {
      const d = new Date(`${addDays(today, -30 + i)}T12:00:00Z`);
      return { weekday: WEEKDAYS[(d.getUTCDay() + 1) % 7]! };
    });
    const b = bookedBy.get(org);
    const v = visitsBy.get(org);
    const rt = returnsBy.get(org);
    const t = ticketsBy.get(org);
    out.push({
      orgId: org,
      country: String(c.country),
      city: normCity(c.city as string | null),
      specialty: (c.specialty as string | null) ?? null,
      values: {
        occupancy: b ? occupancy(b.minutes, openMinutes(c.hours as Record<string, { open: string; close: string }> | undefined, days, b.doctors)) : null,
        noShowRate: v && v.due >= 20 ? v.noShow / v.due : null,
        returnRate: rt && rt.eligible >= 10 ? rt.returned / rt.eligible : null,
        avgTicket: t && t.n >= 10 ? t.avg : null,
        newPatients: (freshBy.get(org) ?? 0) / 3,
      },
      prices: pricesBy.get(org) ?? {},
      eligible: Number(c.appts) >= MIN_APPOINTMENTS,
    });
  }
  return out;
}

/** The clinic's own numbers (also when it has too few appointments to count for others). Null when it opted out. */
export async function ownNumbers(orgId: string): Promise<ClinicNumbers | null> {
  const all = await allClinicNumbers();
  return all.find((c) => c.orgId === orgId) ?? null;
}
