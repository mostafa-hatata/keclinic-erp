/**
 * Medical chart vocabulary per clinic category. Pure data and helpers, shared by the
 * server (actions, brief, AI) and the client forms.
 */

/** Which chart a specialty writes to. Every clinic also has the general chart. */
export type ChartMode = "general" | "dental" | "aesthetics";

const MODE_BY_SPECIALTY: Record<string, ChartMode> = {
  dental: "dental",
  aesthetics: "aesthetics",
  dermatology: "aesthetics",
};

/** Chart modes a clinic uses, from its specialties. The first one is the clinic's main chart. */
export function chartModes(specialties: string[]): ChartMode[] {
  const modes: ChartMode[] = [];
  for (const s of specialties) {
    const m = MODE_BY_SPECIALTY[s];
    if (m && !modes.includes(m)) modes.push(m);
  }
  modes.push("general");
  return modes;
}

export const ENTRY_KINDS = ["note", "diagnosis", "procedure", "prescription", "vitals", "tooth", "aesthetic"] as const;
export type EntryKind = (typeof ENTRY_KINDS)[number];

/** Entry kinds offered in each chart, most used first. */
export const KINDS_BY_MODE: Record<ChartMode, EntryKind[]> = {
  dental: ["tooth", "note", "diagnosis", "prescription"],
  aesthetics: ["aesthetic", "note", "procedure", "prescription"],
  general: ["note", "diagnosis", "prescription", "vitals", "procedure"],
};

/* ------------------------------------------------------------- dental */

/** Permanent teeth in FDI order, as drawn on the chart: upper right to upper left, lower right to lower left. */
export const UPPER_TEETH = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
export const LOWER_TEETH = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];
export const ALL_TEETH = new Set([...UPPER_TEETH, ...LOWER_TEETH]);

export const TOOTH_CONDITIONS = ["caries", "filling", "rct", "crown", "bridge", "implant", "extraction", "missing", "scaling", "watch"] as const;
export type ToothCondition = (typeof TOOTH_CONDITIONS)[number];

/* ---------------------------------------------------------- aesthetics */

export const AESTHETIC_AREAS = [
  "forehead",
  "glabella",
  "crows_feet",
  "under_eye",
  "cheeks",
  "nose",
  "lips",
  "nasolabial",
  "jawline",
  "chin",
  "full_face",
  "neck",
  "underarms",
  "arms",
  "back",
  "abdomen",
  "bikini",
  "legs",
  "full_body",
  "scalp",
] as const;
export type AestheticArea = (typeof AESTHETIC_AREAS)[number];

/* -------------------------------------------------------------- recall */

/**
 * Typical return interval in days by treatment, matched on the entry title in Arabic or English.
 * Used to suggest "next due" when the doctor leaves it empty. The doctor can always override it.
 */
export const RECALL_RULES: { match: RegExp; days: number }[] = [
  { match: /botox|botulinum|dysport|بوتوكس/i, days: 120 },
  { match: /filler|فيلر/i, days: 270 },
  { match: /laser|ليزر/i, days: 42 },
  { match: /hydra\s*facial|هيدرا/i, days: 28 },
  { match: /peel|تقشير/i, days: 28 },
  { match: /prp|plasma|بلازما/i, days: 30 },
  { match: /mesotherapy|ميزو/i, days: 21 },
  { match: /scaling|cleaning|polish|تنظيف|تلميع/i, days: 180 },
  { match: /ortho|braces|aligner|تقويم/i, days: 30 },
  { match: /root canal|\brct\b|عصب/i, days: 14 },
];

export function recallDays(title: string): number | null {
  return RECALL_RULES.find((r) => r.match.test(title))?.days ?? null;
}

/** "YYYY-MM-DD" a number of days after a date. */
export function addDaysIso(from: Date, days: number): string {
  const d = new Date(from.getTime());
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Splits a comma / newline separated list typed by the user into clean, unique items. */
export function splitList(v: string | null | undefined, max = 30): string[] {
  if (!v) return [];
  const seen = new Set<string>();
  for (const raw of v.split(/[,،\n]/)) {
    const x = raw.trim().slice(0, 80);
    if (x) seen.add(x);
  }
  return [...seen].slice(0, max);
}
