/** Doctor colours (literal class names so Tailwind keeps them). */
export const DOCTOR_COLORS = {
  teal: { dot: "bg-teal-500", soft: "border-teal-300 bg-teal-50 text-teal-900" },
  sky: { dot: "bg-sky-500", soft: "border-sky-300 bg-sky-50 text-sky-900" },
  violet: { dot: "bg-violet-500", soft: "border-violet-300 bg-violet-50 text-violet-900" },
  rose: { dot: "bg-rose-500", soft: "border-rose-300 bg-rose-50 text-rose-900" },
  amber: { dot: "bg-amber-500", soft: "border-amber-300 bg-amber-50 text-amber-900" },
  emerald: { dot: "bg-emerald-500", soft: "border-emerald-300 bg-emerald-50 text-emerald-900" },
  indigo: { dot: "bg-indigo-500", soft: "border-indigo-300 bg-indigo-50 text-indigo-900" },
  orange: { dot: "bg-orange-500", soft: "border-orange-300 bg-orange-50 text-orange-900" },
} as const;
export type DoctorColor = keyof typeof DOCTOR_COLORS;
export const colorOf = (c: string | null | undefined) => DOCTOR_COLORS[(c ?? "teal") as DoctorColor] ?? DOCTOR_COLORS.teal;
