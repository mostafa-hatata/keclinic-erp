/**
 * No-show risk: how likely a booked visit is to be missed, from the clinic's own history.
 *
 * Start from the patient's own record (no-shows and late cancellations), smoothed towards the
 * clinic's average so one missed visit out of one does not read as 100%. Then adjust the odds
 * for what is known to predict missed visits: booked long ahead, first visit, booked online,
 * not confirmed, very early or late hour. Pure and explainable: every score has its reasons.
 */

export type RiskReason = "history" | "late_cancels" | "first_visit" | "long_lead" | "online" | "unconfirmed" | "odd_hour" | "reliable";
export type RiskLevel = "low" | "medium" | "high";

export type RiskInput = {
  /** The clinic's no-show rate (0..1), see clinicBaseRate */
  baseRate: number;
  /** The patient's past visits that ended as completed / no_show, and cancellations under 24 h before */
  completed: number;
  noShows: number;
  lateCancels: number;
  /** Days between booking and the visit */
  leadDays: number;
  /** online | whatsapp | kechat | portal | api count as "booked themselves" */
  source: string | null;
  confirmed: boolean;
  /** Visit hour in the clinic's time zone, 0..23 */
  hour: number;
};

export type Risk = { score: number; level: RiskLevel; reasons: RiskReason[] };

export const DEFAULT_BASE_RATE = 0.12;
/** Visits of clinic history that count as much as the market average */
const CLINIC_PRIOR = 30;
/** Past visits of a patient that count as much as the clinic average */
const PATIENT_PRIOR = 4;
const SELF_BOOKED = new Set(["online", "whatsapp", "kechat", "portal", "api", "website", "booking_page"]);

const logit = (p: number) => Math.log(p / (1 - p));
const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** The clinic's no-show rate, leaning on the market average until it has enough history. */
export function clinicBaseRate(completed: number, noShows: number): number {
  return (noShows + CLINIC_PRIOR * DEFAULT_BASE_RATE) / (completed + noShows + CLINIC_PRIOR);
}

export function noShowRisk(i: RiskInput, thresholds: { highFrom: number; mediumFrom?: number } = { highFrom: 40 }): Risk {
  const base = clamp(i.baseRate, 0.01, 0.6);
  const misses = i.noShows + 0.5 * i.lateCancels;
  const seen = i.completed + i.noShows + i.lateCancels;
  const personal = clamp((misses + PATIENT_PRIOR * base) / (seen + PATIENT_PRIOR), 0.01, 0.95);
  let x = logit(personal);
  const reasons: RiskReason[] = [];
  if (i.noShows > 0) reasons.push("history");
  if (i.lateCancels > 0) reasons.push("late_cancels");
  if (seen >= 3 && misses === 0) reasons.push("reliable");
  if (i.completed === 0 && i.noShows === 0) {
    x += 0.4;
    reasons.push("first_visit");
  }
  if (i.leadDays >= 14) {
    x += 0.5;
    reasons.push("long_lead");
  } else if (i.leadDays >= 7) {
    x += 0.3;
    reasons.push("long_lead");
  } else if (i.leadDays < 1) x -= 0.3;
  if (i.source && SELF_BOOKED.has(i.source)) {
    x += 0.2;
    reasons.push("online");
  }
  if (i.confirmed) x -= 0.8;
  else reasons.push("unconfirmed");
  if (i.hour < 10 || i.hour >= 20) {
    x += 0.15;
    reasons.push("odd_hour");
  }
  const score = Math.round(sigmoid(x) * 100);
  const mediumFrom = thresholds.mediumFrom ?? Math.round(thresholds.highFrom * 0.6);
  const level: RiskLevel = score >= thresholds.highFrom ? "high" : score >= mediumFrom ? "medium" : "low";
  // Strongest reasons first; "unconfirmed" only matters when there is something else.
  const order: RiskReason[] = ["history", "late_cancels", "long_lead", "first_visit", "online", "odd_hour", "unconfirmed", "reliable"];
  reasons.sort((a, b) => order.indexOf(a) - order.indexOf(b));
  return { score, level, reasons };
}

/** Of the waitlist, who could take this slot if the patient does not come. */
export type StandbyEntry = { patientId: string; serviceId: string | null; providerUserId: string | null; fromDate: string; toDate: string | null; timeOfDay: string };
export const fitsTimeOfDay = (tod: string, minutes: number) =>
  tod === "any" || (tod === "morning" && minutes < 12 * 60) || (tod === "afternoon" && minutes >= 12 * 60 && minutes < 17 * 60) || (tod === "evening" && minutes >= 17 * 60);

export function standbyMatches<T extends StandbyEntry>(entries: T[], slot: { patientId: string; serviceId: string | null; providerUserId: string | null; day: string; minutes: number }): T[] {
  return entries.filter(
    (e) =>
      e.patientId !== slot.patientId &&
      (!e.serviceId || e.serviceId === slot.serviceId) &&
      (!e.providerUserId || e.providerUserId === slot.providerUserId) &&
      e.fromDate <= slot.day &&
      (!e.toDate || e.toDate >= slot.day) &&
      fitsTimeOfDay(e.timeOfDay, slot.minutes),
  );
}
