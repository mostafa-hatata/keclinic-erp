/**
 * Market benchmarks: a clinic's numbers next to the middle of clinics like it (same specialty,
 * same city, else same country), without names. Pure functions, so the privacy rules are tested.
 *
 * Privacy rules:
 *  - A comparison is shown only when at least MIN_PEERS other clinics have a value for it.
 *  - Only the median and the top-quarter mark are shown, never a single clinic's value.
 *  - The clinic itself is never one of its own peers.
 *  - A clinic that opts out is neither shown benchmarks nor counted in anyone's.
 */

/** Fewest other clinics a number is compared with (k-anonymity). */
export const MIN_PEERS = 5;
/** A clinic counts only once it has this many appointments in the period (keeps empty test accounts out). */
export const MIN_APPOINTMENTS = 30;
/** clinic_feature row that keeps a clinic out of benchmarks. */
export const BENCHMARK_OPTOUT_KEY = "benchmark_optout";

export const METRICS = ["occupancy", "returnRate", "noShowRate", "avgTicket", "newPatients"] as const;
export type Metric = (typeof METRICS)[number];

/** Metrics where less is better. */
export const LOWER_IS_BETTER: ReadonlySet<Metric> = new Set<Metric>(["noShowRate"]);

export type ClinicNumbers = {
  orgId: string;
  country: string;
  /** Lower-cased, trimmed; null when the clinic didn't set one */
  city: string | null;
  specialty: string | null;
  values: Partial<Record<Metric, number | null>>;
  /** Service name (lower-cased English name) -> price */
  prices: Record<string, number>;
  /** False when the clinic has too few appointments to count in others' benchmarks (it still sees its own) */
  eligible?: boolean;
};

export type Scope = "city" | "country";

export type Comparison = {
  metric: Metric;
  mine: number | null;
  median: number;
  /** The value the best quarter of clinics reach (75th percentile, or 25th when lower is better) */
  top: number;
  peers: number;
  /** above = better than the middle, below = worse, same = within 5% */
  position: "above" | "same" | "below" | null;
};

export function normCity(city: string | null | undefined): string | null {
  const c = (city ?? "").trim().toLowerCase().replace(/\s+/g, " ");
  return c || null;
}

/** Linear-interpolated percentile (p in 0..1) of a non-empty list. */
export function percentile(values: number[], p: number): number {
  const s = [...values].sort((a, b) => a - b);
  if (s.length === 0) return NaN;
  const i = (s.length - 1) * p;
  const lo = Math.floor(i);
  const hi = Math.ceil(i);
  return s[lo]! + (s[hi]! - s[lo]!) * (i - lo);
}

export function positionOf(mine: number | null, median: number, lowerBetter: boolean): Comparison["position"] {
  if (mine == null || !Number.isFinite(mine)) return null;
  const tol = Math.max(Math.abs(median) * 0.05, 1e-9);
  if (Math.abs(mine - median) <= tol) return "same";
  const better = lowerBetter ? mine < median : mine > median;
  return better ? "above" : "below";
}

/**
 * The clinic's peer group: same specialty and country, in its city when that city has
 * enough clinics, else the whole country. Null when even the country has too few.
 */
export function peerGroup(me: ClinicNumbers, all: ClinicNumbers[]): { scope: Scope; peers: ClinicNumbers[] } | null {
  if (!me.specialty) return null;
  const others = all.filter((c) => c.orgId !== me.orgId && c.eligible !== false && c.country === me.country && c.specialty === me.specialty);
  if (me.city) {
    const inCity = others.filter((c) => c.city === me.city);
    if (inCity.length >= MIN_PEERS) return { scope: "city", peers: inCity };
  }
  if (others.length >= MIN_PEERS) return { scope: "country", peers: others };
  return null;
}

export function compareMetric(me: ClinicNumbers, peers: ClinicNumbers[], metric: Metric): Comparison | null {
  const vals = peers.map((p) => p.values[metric]).filter((v): v is number => v != null && Number.isFinite(v));
  if (vals.length < MIN_PEERS) return null;
  const lowerBetter = LOWER_IS_BETTER.has(metric);
  const median = percentile(vals, 0.5);
  const mine = me.values[metric] ?? null;
  return { metric, mine, median, top: percentile(vals, lowerBetter ? 0.25 : 0.75), peers: vals.length, position: positionOf(mine, median, lowerBetter) };
}

export type PriceComparison = { service: string; mine: number; median: number; low: number; high: number; peers: number; position: "above" | "same" | "below" };

/** The clinic's own service prices next to the middle price of peers who offer a service with the same name. */
export function comparePrices(me: ClinicNumbers, peers: ClinicNumbers[]): PriceComparison[] {
  const out: PriceComparison[] = [];
  for (const [service, mine] of Object.entries(me.prices)) {
    const vals = peers.map((p) => p.prices[service]).filter((v): v is number => v != null && v > 0);
    if (vals.length < MIN_PEERS || !(mine > 0)) continue;
    const median = percentile(vals, 0.5);
    const tol = median * 0.05;
    out.push({
      service,
      mine,
      median,
      low: percentile(vals, 0.25),
      high: percentile(vals, 0.75),
      peers: vals.length,
      position: Math.abs(mine - median) <= tol ? "same" : mine > median ? "above" : "below",
    });
  }
  return out.sort((a, b) => b.peers - a.peers || a.service.localeCompare(b.service));
}

/** Opening minutes in the days [from, to) from weekly hours ("HH:MM"), times the number of doctors. */
export function openMinutes(
  hours: Partial<Record<string, { open: string; close: string }>> | undefined,
  days: { weekday: string }[],
  doctors: number,
): number {
  if (!hours) return 0;
  const mins = (s: string) => {
    const [h, m] = s.split(":").map(Number);
    return (h ?? 0) * 60 + (m ?? 0);
  };
  let total = 0;
  for (const d of days) {
    const h = hours[d.weekday];
    if (!h) continue;
    let span = mins(h.close) - mins(h.open);
    if (span <= 0) span += 24 * 60; // open past midnight
    total += span;
  }
  return total * Math.max(1, doctors);
}

/** Occupancy as a share 0..1 (booked minutes over open minutes), or null when hours are unknown. */
export function occupancy(bookedMinutes: number, open: number): number | null {
  if (open <= 0) return null;
  return Math.min(1, bookedMinutes / open);
}
