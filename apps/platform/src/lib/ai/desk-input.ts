/**
 * What the AI sees for the reception brief. Built in one place so the privacy promise is easy
 * to check: no name, phone, email or medical record; age instead of birth date; only what the
 * front desk already sees on the patient page (visits, bookings, packages, money, team alert, tags).
 */
import { ageOn } from "@/lib/medical/ai-input";

export interface DeskInputSource {
  birthDate: string | null;
  gender: string | null;
  source: string | null;
  since: Date;
  alert: string | null;
  tags: string[];
  visits: { startsAt: Date; status: string; service: string | null }[];
  packages: { name: string; sessionsTotal: number; sessionsUsed: number; expiresAt: Date | null; status: string }[];
  /** Left out when the clinic has no billing or the viewer can't see money. */
  money?: { currency: string; owes: number; totalPaid: number };
}

const MAX_VISITS = 30;
const day = (d: Date) => d.toISOString().slice(0, 10);

export function buildDeskInput(src: DeskInputSource, opts: { today: string; now: Date }) {
  const past = src.visits.filter((v) => v.startsAt.getTime() <= opts.now.getTime());
  const upcoming = src.visits.filter((v) => v.startsAt.getTime() > opts.now.getTime() && ["booked", "confirmed", "arrived", "in_session"].includes(v.status));
  const count = (s: string) => past.filter((v) => v.status === s).length;
  return {
    today: opts.today,
    patient: {
      age: ageOn(src.birthDate, opts.today),
      sex: src.gender ?? undefined,
      cameFrom: src.source ?? undefined,
      patientSince: day(src.since),
      teamAlert: src.alert ? src.alert.slice(0, 200) : undefined,
      tags: src.tags.length ? src.tags.slice(0, 12) : undefined,
    },
    attendance: { completed: count("completed"), noShows: count("no_show"), cancelled: count("cancelled") },
    pastVisits: [...past]
      .sort((a, b) => b.startsAt.getTime() - a.startsAt.getTime())
      .slice(0, MAX_VISITS)
      .map((v) => ({ date: day(v.startsAt), service: v.service ?? undefined, status: v.status })),
    upcomingBookings: upcoming
      .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
      .slice(0, 5)
      .map((v) => ({ date: day(v.startsAt), service: v.service ?? undefined, status: v.status })),
    packages: src.packages.length
      ? src.packages.map((p) => ({ name: p.name, sessionsLeft: p.sessionsTotal - p.sessionsUsed, of: p.sessionsTotal, expires: p.expiresAt ? day(p.expiresAt) : undefined, status: p.status }))
      : undefined,
    money: src.money,
  };
}

export type DeskInput = ReturnType<typeof buildDeskInput>;

/** True when there is nothing worth sending: a brand-new patient with no bookings or notes. */
export function deskInputEmpty(i: DeskInput): boolean {
  return i.pastVisits.length === 0 && i.upcomingBookings.length === 0 && !i.packages && !i.patient.teamAlert && !i.patient.tags && !(i.money && (i.money.owes > 0 || i.money.totalPaid > 0));
}
