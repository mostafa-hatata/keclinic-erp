/**
 * The "returning patient" brief: what was done last time and what is due now, worked out
 * from the record with plain rules. Free and instant, so it is always shown; the AI summary
 * is an optional layer on top.
 */
import { ALL_TEETH, type ChartMode, type ToothCondition } from "./chart";

export interface BriefEntry {
  id: string;
  specialty: string;
  kind: string;
  title: string;
  notes: string | null;
  data: Record<string, unknown>;
  occurredAt: Date;
  nextDueOn: string | null;
}

export interface BriefVisit {
  startsAt: Date;
  status: string;
  service: string | null;
}

export interface TreatmentLine {
  title: string;
  count: number;
  lastAt: Date;
  /** Structured detail of the last time: units, product, areas, device settings */
  last: Record<string, unknown>;
  lastNotes: string | null;
  nextDueOn: string | null;
}

export interface ToothState {
  tooth: number;
  condition: ToothCondition;
  status: "planned" | "done";
  title: string;
  at: Date;
}

export interface Brief {
  lastVisit: { at: Date; items: string[] } | null;
  treatments: TreatmentLine[];
  due: { title: string; on: string; overdue: boolean }[];
  teeth: Map<number, ToothState[]>;
  openPlan: ToothState[];
  diagnoses: string[];
  prescriptions: { title: string; at: Date; dose?: string }[];
  vitals: { latest: Record<string, unknown>; at: Date; previous: Record<string, unknown> | null } | null;
  isReturning: boolean;
}

const sameDay = (a: Date, b: Date) => a.toISOString().slice(0, 10) === b.toISOString().slice(0, 10);
const norm = (s: string) => s.trim().toLowerCase();

export function buildBrief(entries: BriefEntry[], visits: BriefVisit[], today: string, modes: ChartMode[]): Brief {
  const sorted = [...entries].sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime());
  const done = visits.filter((v) => v.status === "completed").sort((a, b) => b.startsAt.getTime() - a.startsAt.getTime());

  // Last visit: the most recent day with a completed visit or a record entry.
  const lastEntryAt = sorted[0]?.occurredAt;
  const lastVisitAt = done[0]?.startsAt;
  const lastAt = lastEntryAt && lastVisitAt ? (lastEntryAt > lastVisitAt ? lastEntryAt : lastVisitAt) : (lastEntryAt ?? lastVisitAt);
  let lastVisit: Brief["lastVisit"] = null;
  if (lastAt) {
    const items = [
      ...done.filter((v) => sameDay(v.startsAt, lastAt) && v.service).map((v) => v.service!),
      ...sorted.filter((e) => sameDay(e.occurredAt, lastAt) && e.kind !== "vitals").map((e) => e.title),
    ];
    lastVisit = { at: lastAt, items: [...new Set(items)].slice(0, 6) };
  }

  // Treatments grouped by title (aesthetic sessions and procedures).
  const groups = new Map<string, TreatmentLine>();
  for (const e of sorted) {
    if (e.kind !== "aesthetic" && e.kind !== "procedure") continue;
    const key = norm(e.title);
    const g = groups.get(key);
    if (g) {
      g.count++;
      continue;
    }
    groups.set(key, { title: e.title, count: 1, lastAt: e.occurredAt, last: e.data, lastNotes: e.notes, nextDueOn: e.nextDueOn });
  }
  const treatments = [...groups.values()].slice(0, 8);

  // Due list: the latest entry of each title that has a next-due date wins.
  const seenDue = new Set<string>();
  const due: Brief["due"] = [];
  for (const e of sorted) {
    const key = norm(e.title);
    if (seenDue.has(key)) continue;
    seenDue.add(key);
    if (e.nextDueOn) due.push({ title: e.title, on: e.nextDueOn, overdue: e.nextDueOn < today });
  }
  due.sort((a, b) => a.on.localeCompare(b.on));

  // Tooth chart: history per tooth, newest first; open plan = planned work not done later.
  const teeth = new Map<number, ToothState[]>();
  if (modes.includes("dental")) {
    for (const e of sorted) {
      if (e.kind !== "tooth") continue;
      const list = Array.isArray(e.data.teeth) ? (e.data.teeth as unknown[]).map(Number).filter((n) => ALL_TEETH.has(n)) : [];
      for (const tooth of list) {
        const st: ToothState = {
          tooth,
          condition: (e.data.condition as ToothCondition) ?? "watch",
          status: e.data.status === "planned" ? "planned" : "done",
          title: e.title,
          at: e.occurredAt,
        };
        teeth.set(tooth, [...(teeth.get(tooth) ?? []), st]);
      }
    }
  }
  const openPlan: ToothState[] = [];
  for (const [, hist] of teeth) {
    const seen = new Set<string>();
    for (const s of hist) {
      if (s.status !== "planned" || seen.has(s.condition)) continue;
      seen.add(s.condition);
      const doneLater = hist.some((h) => h.status === "done" && h.condition === s.condition && h.at >= s.at);
      if (!doneLater) openPlan.push(s);
    }
  }
  openPlan.sort((a, b) => a.tooth - b.tooth);

  const diagnoses = [...new Set(sorted.filter((e) => e.kind === "diagnosis").map((e) => e.title))].slice(0, 8);
  const prescriptions = sorted
    .filter((e) => e.kind === "prescription")
    .slice(0, 6)
    .map((e) => ({ title: e.title, at: e.occurredAt, dose: [e.data.dose, e.data.frequency, e.data.duration].filter(Boolean).join(" · ") || undefined }));
  const vit = sorted.filter((e) => e.kind === "vitals");
  const vitals = vit[0] ? { latest: vit[0].data, at: vit[0].occurredAt, previous: vit[1]?.data ?? null } : null;

  return {
    lastVisit,
    treatments,
    due,
    teeth,
    openPlan,
    diagnoses,
    prescriptions,
    vitals,
    isReturning: done.length > 0 || sorted.length > 0,
  };
}
