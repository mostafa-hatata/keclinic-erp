/**
 * What onboarding sets up from the four answers (who, specialty, team size, hours).
 * Pure, so the wizard can preview it and the server action can apply the same plan.
 */
import type { Locale } from "@/lib/locale";
import type { Weekday } from "@keclinic/db/schema";

export const TEAM_SIZES = ["solo", "small", "medium", "large"] as const;
export type TeamSize = (typeof TEAM_SIZES)[number];

export const HOUR_PRESETS = {
  morning: { open: "09:00", close: "17:00" },
  evening: { open: "16:00", close: "23:00" },
  allday: { open: "10:00", close: "22:00" },
} as const;
export type HourPreset = keyof typeof HOUR_PRESETS;

/** Saturday to Thursday; Friday closed (Egypt and Saudi Arabia). */
export const OPEN_DAYS: Weekday[] = ["sat", "sun", "mon", "tue", "wed", "thu"];
const WEEKDAY_INDEX: Record<Weekday, number> = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };

const ROOMS: Record<TeamSize, number> = { solo: 1, small: 2, medium: 4, large: 6 };

export type SetupResource = { kind: "room" | "device"; name: string };

export interface SetupPlan {
  /** The owner treats patients: a calendar column with working hours, and the doctor role */
  ownerIsDoctor: boolean;
  resources: SetupResource[];
  chairs: boolean;
  rooms: number;
  devices: number;
  hours: Partial<Record<Weekday, { open: string; close: string }>>;
  /** working_hours rows for the owner (weekday 0 = Sunday, minutes since midnight) */
  ownerHours: { weekday: number; startMinute: number; endMinute: number }[];
}

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h! * 60 + m!;
};

export function planSetup(input: {
  kind: "clinic" | "solo";
  specialties: string[];
  team?: TeamSize;
  preset: HourPreset;
  locale: Locale;
}): SetupPlan {
  const solo = input.kind === "solo";
  const team = input.team ?? "solo";
  const ownerIsDoctor = solo || team === "solo";
  const ar = input.locale === "ar";
  const chairs = input.specialties.includes("dental");
  const laser = input.specialties.includes("aesthetics");

  const resources: SetupResource[] = [];
  // a freelance doctor's practice has no rooms of its own: they work in other places
  const rooms = solo ? 0 : ROOMS[team];
  for (let i = 1; i <= rooms; i++) {
    resources.push({ kind: "room", name: chairs ? (ar ? `كرسي ${i}` : `Chair ${i}`) : ar ? `غرفة ${i}` : `Room ${i}` });
  }
  const devices = solo || !laser ? 0 : team === "medium" || team === "large" ? 2 : 1;
  for (let i = 1; i <= devices; i++) {
    resources.push({ kind: "device", name: ar ? `جهاز ليزر ${i}` : `Laser ${i}` });
  }

  const h = HOUR_PRESETS[input.preset];
  const hours = Object.fromEntries(OPEN_DAYS.map((d) => [d, { open: h.open, close: h.close }]));
  const ownerHours = ownerIsDoctor
    ? OPEN_DAYS.map((d) => ({ weekday: WEEKDAY_INDEX[d], startMinute: minutes(h.open), endMinute: minutes(h.close) }))
    : [];

  return { ownerIsDoctor, resources, chairs, rooms, devices, hours, ownerHours };
}
