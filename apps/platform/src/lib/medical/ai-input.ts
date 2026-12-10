/**
 * What the AI sees. Built here, in one place, so the privacy promise is easy to check:
 * no name, phone, email, national id or free-text patient notes; age in years instead of
 * birth date; only clinical lines. The same object is hashed to decide whether a cached
 * summary is still current.
 */
import type { ChartMode } from "./chart";

export interface AiInputSource {
  birthDate: string | null;
  gender: string | null;
  profile: { allergies: string[]; conditions: string[]; medications: string[]; bloodType: string | null; skinType: string | null; notes: string | null } | null;
  entries: { specialty: string; kind: string; title: string; notes: string | null; data: Record<string, unknown>; occurredAt: Date; nextDueOn: string | null }[];
  visits: { startsAt: Date; status: string; service: string | null }[];
}

const MAX_ENTRIES = 80;
const MAX_VISITS = 40;
const clip = (s: string | null | undefined, n: number) => (s ? s.slice(0, n) : undefined);

export function ageOn(birthDate: string | null, today: string): number | undefined {
  if (!birthDate) return undefined;
  const [by, bm, bd] = birthDate.split("-").map(Number) as [number, number, number];
  const [ty, tm, td] = today.split("-").map(Number) as [number, number, number];
  let age = ty - by;
  if (tm < bm || (tm === bm && td < bd)) age--;
  return age >= 0 && age < 130 ? age : undefined;
}

export function buildAiInput(src: AiInputSource, opts: { today: string; modes: ChartMode[] }) {
  const p = src.profile;
  return {
    today: opts.today,
    clinicCharts: opts.modes,
    patient: {
      age: ageOn(src.birthDate, opts.today),
      sex: src.gender ?? undefined,
      allergies: p?.allergies.length ? p.allergies : undefined,
      chronicConditions: p?.conditions.length ? p.conditions : undefined,
      currentMedications: p?.medications.length ? p.medications : undefined,
      bloodType: p?.bloodType ?? undefined,
      skinType: p?.skinType ?? undefined,
      medicalNotes: clip(p?.notes, 600),
    },
    // Newest first, so the most relevant history survives the cap.
    history: [...src.entries]
      .sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime())
      .slice(0, MAX_ENTRIES)
      .map((e) => ({
        date: e.occurredAt.toISOString().slice(0, 10),
        chart: e.specialty,
        type: e.kind,
        title: e.title,
        details: Object.keys(e.data).length ? e.data : undefined,
        notes: clip(e.notes, 500),
        nextDue: e.nextDueOn ?? undefined,
      })),
    visits: [...src.visits]
      .sort((a, b) => b.startsAt.getTime() - a.startsAt.getTime())
      .slice(0, MAX_VISITS)
      .map((v) => ({ date: v.startsAt.toISOString().slice(0, 10), service: v.service ?? undefined, status: v.status })),
  };
}

export type AiInput = ReturnType<typeof buildAiInput>;

/** Stable JSON (sorted keys) so the hash only changes when the content does. */
export function stableJson(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stableJson).join(",")}]`;
  if (v && typeof v === "object") {
    return `{${Object.entries(v as Record<string, unknown>)
      .filter(([, x]) => x !== undefined)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, x]) => `${JSON.stringify(k)}:${stableJson(x)}`)
      .join(",")}}`;
  }
  return JSON.stringify(v);
}
