/**
 * Specialty templates loaded during clinic onboarding.
 * Picking a specialty pre-fills its services; every item stays editable.
 * Prices start at 0: the clinic sets its own during onboarding.
 */

export type SpecialtyKey =
  | "aesthetics"
  | "dental"
  | "dermatology"
  | "physiotherapy"
  | "general"
  | "pediatrics"
  | "obgyn"
  | "ophthalmology"
  | "nutrition"
  | "psychology";

export interface ServiceTemplate {
  nameAr: string;
  nameEn: string;
  category: string;
  durationMinutes: number;
  sessions?: number;
}

export interface SpecialtyTemplate {
  key: SpecialtyKey;
  nameAr: string;
  nameEn: string;
  /** Available now; others show "coming soon" in onboarding but still load basic services */
  featured: boolean;
  services: ServiceTemplate[];
}

export const SPECIALTIES: SpecialtyTemplate[] = [
  {
    key: "aesthetics",
    nameAr: "تجميل وليزر",
    nameEn: "Aesthetics & laser",
    featured: true,
    services: [
      { nameAr: "استشارة تجميل", nameEn: "Aesthetic consultation", category: "consultation", durationMinutes: 15 },
      { nameAr: "بوتوكس", nameEn: "Botox", category: "injectables", durationMinutes: 30 },
      { nameAr: "فيلر", nameEn: "Filler", category: "injectables", durationMinutes: 45 },
      { nameAr: "بلازما (PRP)", nameEn: "PRP", category: "injectables", durationMinutes: 45 },
      { nameAr: "ليزر إزالة شعر - منطقة صغيرة", nameEn: "Laser hair removal - small area", category: "laser", durationMinutes: 15 },
      { nameAr: "ليزر إزالة شعر - جسم كامل", nameEn: "Laser hair removal - full body", category: "laser", durationMinutes: 60 },
      { nameAr: "باقة ليزر ٦ جلسات", nameEn: "Laser package - 6 sessions", category: "laser", durationMinutes: 30, sessions: 6 },
      { nameAr: "هيدرافيشيال", nameEn: "HydraFacial", category: "skin", durationMinutes: 60 },
      { nameAr: "تقشير كيميائي", nameEn: "Chemical peel", category: "skin", durationMinutes: 30 },
      { nameAr: "جلسة نحت قوام", nameEn: "Body contouring session", category: "body", durationMinutes: 45 },
    ],
  },
  {
    key: "dental",
    nameAr: "أسنان",
    nameEn: "Dental",
    featured: true,
    services: [
      { nameAr: "كشف أسنان", nameEn: "Dental check-up", category: "consultation", durationMinutes: 20 },
      { nameAr: "تنظيف وتلميع", nameEn: "Scaling & polishing", category: "hygiene", durationMinutes: 30 },
      { nameAr: "حشو عادي", nameEn: "Filling", category: "restorative", durationMinutes: 30 },
      { nameAr: "علاج عصب", nameEn: "Root canal", category: "endodontics", durationMinutes: 60, sessions: 2 },
      { nameAr: "خلع", nameEn: "Extraction", category: "surgery", durationMinutes: 30 },
      { nameAr: "تركيبة (كراون)", nameEn: "Crown", category: "prosthodontics", durationMinutes: 45, sessions: 2 },
      { nameAr: "زراعة سن", nameEn: "Dental implant", category: "implants", durationMinutes: 90, sessions: 3 },
      { nameAr: "تبييض", nameEn: "Whitening", category: "cosmetic", durationMinutes: 60 },
      { nameAr: "زيارة تقويم شهرية", nameEn: "Orthodontic monthly visit", category: "orthodontics", durationMinutes: 20 },
    ],
  },
  {
    key: "dermatology",
    nameAr: "جلدية",
    nameEn: "Dermatology",
    featured: false,
    services: [
      { nameAr: "كشف جلدية", nameEn: "Dermatology consultation", category: "consultation", durationMinutes: 20 },
      { nameAr: "متابعة", nameEn: "Follow-up", category: "consultation", durationMinutes: 15 },
      { nameAr: "كي / تبريد", nameEn: "Cautery / cryotherapy", category: "procedure", durationMinutes: 20 },
    ],
  },
  {
    key: "physiotherapy",
    nameAr: "علاج طبيعي",
    nameEn: "Physiotherapy",
    featured: false,
    services: [
      { nameAr: "تقييم أولي", nameEn: "Initial assessment", category: "assessment", durationMinutes: 45 },
      { nameAr: "جلسة علاج طبيعي", nameEn: "Physio session", category: "session", durationMinutes: 45 },
      { nameAr: "باقة ١٠ جلسات", nameEn: "10-session package", category: "session", durationMinutes: 45, sessions: 10 },
    ],
  },
  {
    key: "general",
    nameAr: "باطنة وممارس عام",
    nameEn: "General practice",
    featured: false,
    services: [
      { nameAr: "كشف", nameEn: "Consultation", category: "consultation", durationMinutes: 15 },
      { nameAr: "إعادة كشف", nameEn: "Follow-up", category: "consultation", durationMinutes: 10 },
    ],
  },
  {
    key: "pediatrics",
    nameAr: "أطفال",
    nameEn: "Pediatrics",
    featured: false,
    services: [
      { nameAr: "كشف أطفال", nameEn: "Pediatric consultation", category: "consultation", durationMinutes: 20 },
      { nameAr: "تطعيم", nameEn: "Vaccination", category: "vaccination", durationMinutes: 10 },
    ],
  },
  {
    key: "obgyn",
    nameAr: "نساء وتوليد",
    nameEn: "OB/GYN",
    featured: false,
    services: [
      { nameAr: "كشف نساء", nameEn: "Gynecology consultation", category: "consultation", durationMinutes: 20 },
      { nameAr: "متابعة حمل", nameEn: "Pregnancy follow-up", category: "pregnancy", durationMinutes: 20 },
      { nameAr: "سونار", nameEn: "Ultrasound", category: "imaging", durationMinutes: 20 },
    ],
  },
  {
    key: "ophthalmology",
    nameAr: "عيون",
    nameEn: "Ophthalmology",
    featured: false,
    services: [
      { nameAr: "كشف عيون", nameEn: "Eye examination", category: "consultation", durationMinutes: 20 },
      { nameAr: "قياس نظر", nameEn: "Refraction test", category: "test", durationMinutes: 15 },
    ],
  },
  {
    key: "nutrition",
    nameAr: "تغذية",
    nameEn: "Nutrition",
    featured: false,
    services: [
      { nameAr: "استشارة تغذية", nameEn: "Nutrition consultation", category: "consultation", durationMinutes: 30 },
      { nameAr: "متابعة وزن", nameEn: "Weight follow-up", category: "follow_up", durationMinutes: 15 },
    ],
  },
  {
    key: "psychology",
    nameAr: "نفسي",
    nameEn: "Psychology",
    featured: false,
    services: [
      { nameAr: "جلسة نفسية", nameEn: "Therapy session", category: "session", durationMinutes: 50 },
    ],
  },
];

export const COUNTRIES = {
  EG: { nameAr: "مصر", nameEn: "Egypt", currency: "EGP", timezone: "Africa/Cairo", dialCode: "+20" },
  SA: { nameAr: "السعودية", nameEn: "Saudi Arabia", currency: "SAR", timezone: "Asia/Riyadh", dialCode: "+966" },
} as const;

export type CountryCode = keyof typeof COUNTRIES;

export function servicesForSpecialties(keys: string[]): (ServiceTemplate & { specialty: SpecialtyKey })[] {
  const picked = SPECIALTIES.filter((s) => keys.includes(s.key));
  return picked.flatMap((s) => s.services.map((svc) => ({ ...svc, specialty: s.key })));
}

export function isSpecialtyKey(k: string): k is SpecialtyKey {
  return SPECIALTIES.some((s) => s.key === k);
}
