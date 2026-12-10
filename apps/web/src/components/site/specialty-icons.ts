import { Activity, Apple, Baby, Brain, Building2, Eye, HeartPulse, ScanFace, Smile, Sparkles, Stethoscope } from "lucide-react";
import type { SpecialtySlug } from "@/content/specialties";

/** One icon per clinic type in content/specialties.ts. A missing slug fails the typecheck. */
export const specialtyIcons: Record<SpecialtySlug, typeof Smile> = {
  dental: Smile,
  pediatrics: Baby,
  obgyn: HeartPulse,
  dermatology: ScanFace,
  aesthetics: Sparkles,
  physiotherapy: Activity,
  general: Stethoscope,
  ophthalmology: Eye,
  nutrition: Apple,
  psychology: Brain,
  polyclinic: Building2,
};
