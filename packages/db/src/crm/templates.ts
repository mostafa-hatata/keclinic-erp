/**
 * CRM defaults per specialty: when patients come back (recall rules), why leads
 * are lost, and ready-made patient segments. Loaded per clinic on first use of
 * the CRM (and again when a specialty is added); every rule stays editable.
 */
import type { SpecialtyKey } from "../templates";

export const LEAD_SOURCES = [
  "meta_ads",
  "instagram",
  "facebook",
  "google_ads",
  "tiktok_ads",
  "snapchat_ads",
  "whatsapp",
  "website",
  "phone_call",
  "walk_in",
  "referral",
  "other",
] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];

export const CAMPAIGN_CHANNELS = ["meta_ads", "google_ads", "tiktok_ads", "snapchat_ads", "whatsapp", "sms", "offline", "referral", "other"] as const;
export type CampaignChannel = (typeof CAMPAIGN_CHANNELS)[number];

export const LEAD_STAGES = ["new", "contacted", "interested", "booked", "converted", "lost"] as const;
export type LeadStage = (typeof LEAD_STAGES)[number];
/** Stages that still need work (shown on the pipeline board). */
export const OPEN_STAGES: LeadStage[] = ["new", "contacted", "interested", "booked"];

export const ACTIVITY_OUTCOMES = ["answered", "no_answer", "interested", "not_interested", "callback", "booked"] as const;
export const TASK_TYPES = ["call", "whatsapp", "follow_up", "review", "other"] as const;

const BASE_LOST_REASONS = ["price", "no_reply", "booked_elsewhere", "not_ready", "location", "just_asking", "other"] as const;
const EXTRA_LOST_REASONS: Partial<Record<SpecialtyKey, string[]>> = {
  aesthetics: ["results_doubt", "medical_reason"],
  dental: ["fear", "insurance"],
  physiotherapy: ["insurance"],
  psychology: ["privacy"],
};
export function lostReasonsFor(specialties: string[]): string[] {
  const extra = specialties.flatMap((s) => EXTRA_LOST_REASONS[s as SpecialtyKey] ?? []);
  return [...new Set([...BASE_LOST_REASONS.slice(0, -1), ...extra, "other"])];
}

export interface RecallRuleTemplate {
  key: string;
  specialty: SpecialtyKey;
  nameAr: string;
  nameEn: string;
  serviceCategory?: string;
  serviceKeyword?: string;
  kind: "recall" | "aftercare";
  intervalDays: number;
  messageAr: string;
  messageEn: string;
}

const r = (
  specialty: SpecialtyKey,
  id: string,
  nameAr: string,
  nameEn: string,
  match: { category?: string; keyword?: string },
  intervalDays: number,
  messageAr: string,
  messageEn: string,
  kind: "recall" | "aftercare" = "recall",
): RecallRuleTemplate => ({
  key: `${specialty}.${id}`,
  specialty,
  nameAr,
  nameEn,
  serviceCategory: match.category,
  serviceKeyword: match.keyword,
  kind,
  intervalDays,
  messageAr,
  messageEn,
});

export const RECALL_TEMPLATES: RecallRuleTemplate[] = [
  // Aesthetics: treatment cycles
  r("aesthetics", "botox", "إعادة بوتوكس", "Botox touch-up", { keyword: "botox" }, 120, "أهلاً {name} 🌸 عدّى ٤ شهور على البوتوكس، ده أنسب وقت للجلسة الجاية علشان النتيجة تفضل ثابتة. نحجزلك ميعاد في {clinic}؟", "Hi {name}, it has been 4 months since your Botox. This is the best time for your next session to keep results steady. Shall we book you at {clinic}?"),
  r("aesthetics", "filler", "متابعة فيلر", "Filler top-up", { keyword: "filler" }, 270, "أهلاً {name} 🌸 عدّى وقت مناسب على الفيلر، تحبي نعمل تقييم مجاني ونشوف محتاجة تظبيط؟", "Hi {name}, it is a good time to review your filler. Would you like a free assessment?"),
  r("aesthetics", "prp", "جلسة بلازما التالية", "Next PRP session", { keyword: "prp" }, 30, "أهلاً {name}، ميعاد جلسة البلازما الجاية قرّب. نحجزلك؟", "Hi {name}, your next PRP session is due. Shall we book it?"),
  r("aesthetics", "laser", "جلسة الليزر التالية", "Next laser session", { category: "laser" }, 35, "أهلاً {name} ✨ ميعاد جلسة الليزر الجاية جه، الالتزام بالمواعيد بيفرق في النتيجة. نحجزلك امتى؟", "Hi {name}, your next laser session is due; staying on schedule makes the difference. When shall we book?"),
  r("aesthetics", "hydrafacial", "هيدرافيشيال شهري", "Monthly HydraFacial", { keyword: "hydrafacial" }, 30, "أهلاً {name}، بشرتك تستاهل جلسة هيدرافيشيال الشهر ده 💧 نحجزلك؟", "Hi {name}, time for this month's HydraFacial. Shall we book?"),
  r("aesthetics", "peel", "جلسة تقشير تالية", "Next peel", { keyword: "peel" }, 28, "أهلاً {name}، ميعاد جلسة التقشير الجاية. نحجزلك؟", "Hi {name}, your next peel is due. Shall we book?"),
  r("aesthetics", "body", "جلسة نحت تالية", "Next body contouring", { category: "body" }, 14, "أهلاً {name}، ميعاد جلسة النحت الجاية. نحجزلك؟", "Hi {name}, your next contouring session is due. Shall we book?"),
  r("aesthetics", "consult", "متابعة بعد الاستشارة", "Follow up after consultation", { category: "consultation" }, 3, "أهلاً {name}، اتشرفنا بزيارتك لـ {clinic}. لو عندك أي سؤال عن الخطة المقترحة إحنا موجودين، ونقدر نحجزلك أول جلسة.", "Hi {name}, thanks for visiting {clinic}. Any questions about the suggested plan? We can book your first session."),
  r("aesthetics", "injectables_care", "اطمئنان بعد الحقن", "Check-in after injectables", { category: "injectables" }, 2, "أهلاً {name}، حبينا نطمن عليكي بعد الجلسة. لو فيه أي ملاحظة كلمينا 🌸", "Hi {name}, just checking in after your session. Let us know if anything feels off.", "aftercare"),
  // Dental
  r("dental", "cleaning", "تنظيف كل ٦ شهور", "6-month cleaning", { category: "hygiene" }, 180, "أهلاً {name} 😁 عدّى ٦ شهور على آخر تنظيف. ميعاد الكشف والتنظيف الدوري جه، نحجزلك؟", "Hi {name}, it has been 6 months since your last cleaning. Time for your check-up and cleaning. Shall we book?"),
  r("dental", "checkup", "كشف دوري", "Routine check-up", { category: "consultation" }, 180, "أهلاً {name}، ميعاد الكشف الدوري على الأسنان جه. نحجزلك في {clinic}؟", "Hi {name}, your routine dental check-up is due. Shall we book you at {clinic}?"),
  r("dental", "root_canal", "استكمال علاج العصب", "Finish root canal", { category: "endodontics" }, 7, "أهلاً {name}، علاج العصب محتاج نستكمله في ميعاده علشان السنة تفضل سليمة. نحجزلك الجلسة الجاية؟", "Hi {name}, your root canal needs its next visit on time. Shall we book it?"),
  r("dental", "crown", "تركيب الكراون", "Crown fitting", { category: "prosthodontics" }, 10, "أهلاً {name}، التركيبة بتاعتك قربت تجهز، نحجزلك ميعاد التركيب؟", "Hi {name}, your crown is nearly ready. Shall we book the fitting?"),
  r("dental", "implant", "مرحلة الزراعة التالية", "Next implant stage", { category: "implants" }, 90, "أهلاً {name}، ميعاد المرحلة الجاية من الزراعة جه. نحجزلك؟", "Hi {name}, the next stage of your implant is due. Shall we book?"),
  r("dental", "ortho", "زيارة التقويم الشهرية", "Monthly ortho visit", { category: "orthodontics" }, 30, "أهلاً {name}، ميعاد ظبط التقويم الشهري جه 😁 نحجزلك؟", "Hi {name}, your monthly braces adjustment is due. Shall we book?"),
  r("dental", "whitening", "تجديد التبييض", "Whitening refresh", { category: "cosmetic" }, 365, "أهلاً {name}، عدّت سنة على التبييض. تحب نجدد اللمعة؟", "Hi {name}, it has been a year since your whitening. Fancy a refresh?"),
  r("dental", "extraction_care", "اطمئنان بعد الخلع", "Check-in after extraction", { category: "surgery" }, 1, "أهلاً {name}، حبينا نطمن عليك بعد الخلع. لو فيه ألم زيادة أو نزيف كلمنا فوراً.", "Hi {name}, checking in after your extraction. Call us if there is more pain or bleeding.", "aftercare"),
  // Other specialties
  r("dermatology", "followup", "متابعة جلدية", "Dermatology follow-up", { category: "consultation" }, 30, "أهلاً {name}، ميعاد متابعة العلاج الجلدي جه. نحجزلك؟", "Hi {name}, your dermatology follow-up is due. Shall we book?"),
  r("physiotherapy", "session", "الجلسة التالية", "Next physio session", { category: "session" }, 3, "أهلاً {name}، متنساش جلسة العلاج الطبيعي الجاية، الاستمرارية أهم حاجة. نحجزلك؟", "Hi {name}, don't miss your next physio session; consistency matters. Shall we book?"),
  r("physiotherapy", "reassess", "إعادة تقييم", "Re-assessment", { category: "assessment" }, 30, "أهلاً {name}، ميعاد إعادة التقييم جه علشان نشوف التحسن. نحجزلك؟", "Hi {name}, time for a re-assessment to measure progress. Shall we book?"),
  r("general", "followup", "إعادة الكشف", "Follow-up visit", { category: "consultation" }, 14, "أهلاً {name}، ميعاد إعادة الكشف جه. نحجزلك؟", "Hi {name}, your follow-up visit is due. Shall we book?"),
  r("pediatrics", "vaccine", "التطعيم التالي", "Next vaccine", { category: "vaccination" }, 60, "أهلاً، ميعاد التطعيم الجاي لـ {name} قرّب. نحجزلكم؟", "Hi, {name}'s next vaccine is coming up. Shall we book?"),
  r("pediatrics", "checkup", "متابعة نمو", "Growth check", { category: "consultation" }, 90, "أهلاً، ميعاد متابعة نمو {name} جه. نحجزلكم؟", "Hi, {name}'s growth check is due. Shall we book?"),
  r("obgyn", "pregnancy", "متابعة الحمل", "Pregnancy follow-up", { category: "pregnancy" }, 28, "أهلاً {name}، ميعاد متابعة الحمل الشهرية جه 🤍 نحجزلك؟", "Hi {name}, your monthly pregnancy follow-up is due. Shall we book?"),
  r("obgyn", "annual", "الكشف السنوي", "Annual check", { category: "consultation" }, 365, "أهلاً {name}، ميعاد الكشف السنوي جه. نحجزلك؟", "Hi {name}, your annual check is due. Shall we book?"),
  r("ophthalmology", "annual", "كشف النظر السنوي", "Annual eye exam", { category: "consultation" }, 365, "أهلاً {name}، عدّت سنة على آخر كشف نظر. نحجزلك؟", "Hi {name}, it has been a year since your eye exam. Shall we book?"),
  r("nutrition", "followup", "متابعة الوزن", "Weight follow-up", { category: "follow_up" }, 14, "أهلاً {name} 💪 ميعاد متابعة الوزن جه. نحجزلك؟", "Hi {name}, your weight follow-up is due. Shall we book?"),
  r("nutrition", "consult", "أول متابعة بعد الاستشارة", "First follow-up", { category: "consultation" }, 14, "أهلاً {name}، ميعاد أول متابعة بعد الاستشارة جه. نحجزلك؟", "Hi {name}, your first follow-up is due. Shall we book?"),
  r("psychology", "session", "الجلسة التالية", "Next session", { category: "session" }, 7, "أهلاً {name}، ميعاد جلستك الجاية. نأكدلك الميعاد؟", "Hi {name}, your next session is due. Shall we confirm a time?"),
];

/** Days without a completed visit after which a patient counts as lapsed, per specialty. */
export const LAPSE_DAYS: Record<SpecialtyKey, number> = {
  aesthetics: 120,
  dental: 365,
  dermatology: 180,
  physiotherapy: 60,
  general: 180,
  pediatrics: 180,
  obgyn: 365,
  ophthalmology: 400,
  nutrition: 60,
  psychology: 45,
};
export function lapseDaysFor(specialties: string[]): number {
  const days = specialties.map((s) => LAPSE_DAYS[s as SpecialtyKey]).filter((n): n is number => !!n);
  return days.length ? Math.min(...days) : 180;
}

export interface SegmentFilters {
  /** Last completed visit at least N days ago */
  lastVisitMinDays?: number;
  /** Last completed visit at most N days ago */
  lastVisitMaxDays?: number;
  /** Had a completed visit for a service whose English name contains this word */
  serviceKeyword?: string;
  /** Had a completed visit for a service of this specialty */
  specialty?: string;
  /** Patient source (instagram, referral...) */
  source?: string;
  gender?: "female" | "male";
  /** Has an active package with sessions left */
  hasUnusedPackage?: boolean;
  /** No upcoming booking */
  noUpcoming?: boolean;
  /** At least this many no-shows */
  minNoShows?: number;
  /** Paid at least this much in total */
  minSpend?: number;
  /** Birthday falls within the next N days (0 = today) */
  birthdayWithinDays?: number;
  /** Never completed a visit (registered but never came) */
  neverVisited?: boolean;
}

export interface SegmentPreset {
  key: string;
  specialty: SpecialtyKey | "all";
  nameAr: string;
  nameEn: string;
  filters: SegmentFilters;
}

export const SEGMENT_PRESETS: SegmentPreset[] = [
  { key: "all.lapsed", specialty: "all", nameAr: "مرضى انقطعوا ٦ شهور", nameEn: "Lapsed 6 months", filters: { lastVisitMinDays: 180, noUpcoming: true } },
  { key: "all.unused_package", specialty: "all", nameAr: "عندهم جلسات مدفوعة لسه", nameEn: "Paid sessions left", filters: { hasUnusedPackage: true, noUpcoming: true } },
  { key: "all.never_visited", specialty: "all", nameAr: "اتسجلوا ومجوش", nameEn: "Registered, never came", filters: { neverVisited: true, noUpcoming: true } },
  { key: "all.no_shows", specialty: "all", nameAr: "اتكرر عدم حضورهم", nameEn: "Repeat no-shows", filters: { minNoShows: 2 } },
  { key: "all.birthday", specialty: "all", nameAr: "عيد ميلادهم الأسبوع ده", nameEn: "Birthday this week", filters: { birthdayWithinDays: 7 } },
  { key: "all.vip", specialty: "all", nameAr: "أعلى المرضى إنفاقاً", nameEn: "Top spenders", filters: { minSpend: 10000 } },
  { key: "aesthetics.botox_due", specialty: "aesthetics", nameAr: "ميعاد البوتوكس جه", nameEn: "Botox due", filters: { serviceKeyword: "botox", lastVisitMinDays: 110, noUpcoming: true } },
  { key: "aesthetics.laser_lapsed", specialty: "aesthetics", nameAr: "وقفوا جلسات الليزر", nameEn: "Stopped laser sessions", filters: { serviceKeyword: "laser", lastVisitMinDays: 45, noUpcoming: true } },
  { key: "aesthetics.women_skin", specialty: "aesthetics", nameAr: "سيدات عملوا جلسات بشرة", nameEn: "Women with skin treatments", filters: { specialty: "aesthetics", gender: "female" } },
  { key: "dental.cleaning_due", specialty: "dental", nameAr: "محتاجين تنظيف (٦ شهور)", nameEn: "Cleaning due (6 months)", filters: { specialty: "dental", lastVisitMinDays: 180, noUpcoming: true } },
  { key: "dental.unfinished", specialty: "dental", nameAr: "علاج لم يكتمل", nameEn: "Unfinished treatment", filters: { specialty: "dental", hasUnusedPackage: true, noUpcoming: true } },
  { key: "physiotherapy.dropped", specialty: "physiotherapy", nameAr: "وقفوا الجلسات", nameEn: "Dropped sessions", filters: { specialty: "physiotherapy", lastVisitMinDays: 14, noUpcoming: true } },
  { key: "nutrition.dropped", specialty: "nutrition", nameAr: "وقفوا المتابعة", nameEn: "Stopped follow-ups", filters: { specialty: "nutrition", lastVisitMinDays: 30, noUpcoming: true } },
];

export function segmentPresetsFor(specialties: string[]): SegmentPreset[] {
  return SEGMENT_PRESETS.filter((p) => p.specialty === "all" || specialties.includes(p.specialty));
}

export function recallTemplatesFor(specialties: string[]): RecallRuleTemplate[] {
  return RECALL_TEMPLATES.filter((t) => specialties.includes(t.specialty));
}

/** Fills {name}, {clinic}, {service}... placeholders. Unknown ones are left out. */
export function renderTemplate(tpl: string, vars: Record<string, string | null | undefined>): string {
  return tpl.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? "").replace(/\s{2,}/g, " ").trim();
}

/** Digits-only phone in international form for wa.me links (Egypt/KSA local numbers get their code). */
export function waNumber(phone: string, country: "EG" | "SA" | string = "EG"): string {
  let d = phone.replace(/[^\d]/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = (country === "SA" ? "966" : "20") + d.slice(1);
  else if (country === "SA" && d.length === 9 && d.startsWith("5")) d = "966" + d;
  return d;
}

/** Phone as stored: digits and a leading +, no spaces or dashes. */
export function normalizePhone(phone: string): string {
  const t = phone.trim();
  return (t.startsWith("+") ? "+" : "") + t.replace(/[^\d]/g, "");
}
