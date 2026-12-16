/**
 * Built-in electronic case sheets per specialty and a starter lab test catalog.
 * A clinic gets them on first visit to the case sheet / lab settings page; every one stays
 * editable (copied into the clinic's own rows), like the onboarding service templates.
 */
import type { CaseField, CaseSection } from "./schema-workflow";
import type { SpecialtyKey } from "./templates";

const L = (ar: string, en: string) => ({ ar, en });
const f = (key: string, ar: string, en: string, type: CaseField["type"], extra: Partial<CaseField> = {}): CaseField => ({ key, label: L(ar, en), type, ...extra });
const opts = (...pairs: [string, string][]) => pairs.map(([ar, en]) => L(ar, en));
const sec = (key: string, ar: string, en: string, fields: CaseField[]): CaseSection => ({ key, title: L(ar, en), fields });

/** Sections every visit can use (SOAP): complaint, examination, assessment, plan. */
const soap = (extraExam: CaseField[] = []): CaseSection[] => [
  sec("complaint", "الشكوى", "Complaint", [f("chief", "الشكوى الرئيسية", "Chief complaint", "textarea", { required: true }), f("duration", "من امتى", "Since", "text")]),
  sec("exam", "الكشف", "Examination", [...extraExam, f("findings", "الملاحظات", "Findings", "textarea")]),
  sec("assessment", "التشخيص", "Assessment", [f("diagnosis", "التشخيص", "Diagnosis", "text", { required: true }), f("icd", "كود ICD-10", "ICD-10 code", "text")]),
  sec("plan", "الخطة", "Plan", [f("plan", "الخطة والعلاج", "Plan and treatment", "textarea"), f("followUp", "المتابعة بعد (أيام)", "Follow up in (days)", "number", { min: 1, max: 365 })]),
];

const vitals = (): CaseField[] => [
  f("bp", "الضغط", "Blood pressure", "text", { unit: "mmHg" }),
  f("pulse", "النبض", "Pulse", "number", { unit: "/min", min: 50, max: 110 }),
  f("temp", "الحرارة", "Temperature", "number", { unit: "°C", min: 36, max: 37.8 }),
  f("weight", "الوزن", "Weight", "number", { unit: "kg", min: 1, max: 250 }),
];

export interface CaseSheetTemplateDef {
  key: string;
  specialty: SpecialtyKey;
  name: { ar: string; en: string };
  sections: CaseSection[];
  /** Words in a service name that should open this sheet by default */
  serviceMatch: string[];
}

const botoxAreas = [L("الجبهة", "Forehead"), L("بين الحواجب", "Glabella"), L("حول العين", "Crow's feet"), L("الذقن", "Chin"), L("الرقبة", "Platysma"), L("التعرق تحت الإبط", "Axillae")].map((a, i) => ({
  ...a,
  typical: [12, 20, 24, 6, 30, 100][i],
}));

export const CASE_SHEET_TEMPLATES: CaseSheetTemplateDef[] = [
  {
    key: "general_soap",
    specialty: "general",
    name: L("كشف عام", "General consultation"),
    serviceMatch: ["كشف", "consult"],
    sections: [sec("vitals", "العلامات الحيوية", "Vitals", vitals()), ...soap()],
  },
  {
    key: "botox",
    specialty: "aesthetics",
    name: L("بوتوكس", "Botox"),
    serviceMatch: ["بوتوكس", "botox", "dysport", "ديسبورت"],
    sections: [
      sec("before", "قبل الحقن", "Before", [
        f("consent", "الموافقة اتمضت", "Consent signed", "checkbox", { required: true }),
        f("pregnant", "حامل أو بترضع", "Pregnant or breastfeeding", "checkbox"),
        f("lastBotox", "آخر بوتوكس", "Last Botox", "date"),
        f("photos", "صور قبل", "Before photos taken", "checkbox"),
      ]),
      sec("injection", "الحقن", "Injection", [
        f("brand", "المنتج", "Product", "select", { options: opts(["بوتوكس (أليرجان)", "Botox (Allergan)"], ["ديسبورت", "Dysport"], ["زيومين", "Xeomin"], ["نيوترونوكس", "Neuronox"]) }),
        f("dilution", "التخفيف (مل محلول لكل فيال)", "Dilution (ml saline per vial)", "number", { min: 1, max: 5 }),
        f("areas", "الوحدات لكل منطقة", "Units per area", "areas", { areas: botoxAreas, usesProduct: true, required: true }),
        f("lot", "رقم اللوت", "Lot number", "text"),
      ]),
      sec("after", "بعد الحقن", "After", [
        f("reaction", "رد الفعل", "Reaction", "select", { options: opts(["مفيش", "None"], ["احمرار بسيط", "Mild redness"], ["كدمة", "Bruise"], ["صداع", "Headache"]) }),
        f("touchUp", "ميعاد التاتش أب (أيام)", "Touch-up in (days)", "number", { min: 7, max: 30 }),
        f("notes", "ملاحظات", "Notes", "textarea"),
      ]),
    ],
  },
  {
    key: "filler",
    specialty: "aesthetics",
    name: L("فيلر", "Dermal filler"),
    serviceMatch: ["فيلر", "filler"],
    sections: [
      sec("before", "قبل", "Before", [f("consent", "الموافقة اتمضت", "Consent signed", "checkbox", { required: true }), f("anticoag", "بياخد مسيلات دم", "On blood thinners", "checkbox"), f("photos", "صور قبل", "Before photos taken", "checkbox")]),
      sec("injection", "الحقن", "Injection", [
        f("product", "المنتج", "Product", "text"),
        f("ml", "الكمية (مل)", "Amount (ml)", "number", { min: 0.1, max: 10, usesProduct: true, required: true }),
        f("areas", "المناطق", "Areas", "multi", { options: opts(["الشفايف", "Lips"], ["الخدود", "Cheeks"], ["الفك", "Jawline"], ["الذقن", "Chin"], ["تحت العين", "Tear trough"], ["الأنف", "Nose"], ["خطوط الابتسامة", "Nasolabial folds"]) }),
        f("technique", "الطريقة", "Technique", "select", { options: opts(["إبرة", "Needle"], ["كانيولا", "Cannula"]) }),
        f("lot", "رقم اللوت", "Lot number", "text"),
      ]),
      sec("after", "بعد", "After", [f("blanching", "ابيضاض الجلد (خطر انسداد)", "Blanching (vascular risk)", "checkbox"), f("hyaluronidase", "استخدمنا هيالورونيداز", "Hyaluronidase used", "checkbox"), f("notes", "ملاحظات", "Notes", "textarea")]),
    ],
  },
  {
    key: "skin_booster",
    specialty: "aesthetics",
    name: L("سكن بوستر / ميزوثيرابي", "Skin booster / mesotherapy"),
    serviceMatch: ["بوستر", "booster", "ميزو", "meso", "اسكوربيك", "ascorbic", "profhilo", "بروفايلو"],
    sections: [
      sec("treatment", "الجلسة", "Session", [
        f("product", "المنتج", "Product", "text"),
        f("ml", "الكمية المستخدمة (مل)", "Amount used (ml)", "number", { min: 0.1, max: 20, usesProduct: true, required: true }),
        f("session", "رقم الجلسة", "Session number", "number", { min: 1, max: 20 }),
        f("areas", "المناطق", "Areas", "multi", { options: opts(["الوش كله", "Full face"], ["الرقبة", "Neck"], ["الصدر", "Décolleté"], ["الإيدين", "Hands"], ["فروة الراس", "Scalp"]) }),
        f("technique", "الطريقة", "Technique", "select", { options: opts(["حقن يدوي", "Manual"], ["مسدس", "Injector gun"], ["ديرمابن", "Dermapen"]) }),
      ]),
      sec("after", "بعد", "After", [f("reaction", "رد الفعل", "Reaction", "text"), f("nextSession", "الجلسة الجاية بعد (أيام)", "Next session in (days)", "number", { min: 7, max: 60 })]),
    ],
  },
  {
    key: "laser_hair",
    specialty: "aesthetics",
    name: L("ليزر إزالة شعر", "Laser hair removal"),
    serviceMatch: ["ليزر", "laser"],
    sections: [
      sec("skin", "البشرة", "Skin", [
        f("fitz", "نوع البشرة (فيتزباتريك)", "Skin type (Fitzpatrick)", "select", { options: opts(["I", "I"], ["II", "II"], ["III", "III"], ["IV", "IV"], ["V", "V"], ["VI", "VI"]) }),
        f("tan", "تان حديث", "Recent tan", "checkbox"),
      ]),
      sec("settings", "الإعدادات", "Settings", [
        f("areas", "المناطق", "Areas", "multi", { options: opts(["الوش", "Face"], ["تحت الإبط", "Underarm"], ["الدراع", "Arms"], ["الرجلين", "Legs"], ["البكيني", "Bikini"], ["الضهر", "Back"], ["الجسم كله", "Full body"]) }),
        f("laserType", "نوع الليزر", "Laser type", "select", { options: opts(["ألكسندرايت", "Alexandrite"], ["دايود", "Diode"], ["إن دي ياج", "Nd:YAG"], ["IPL", "IPL"]) }),
        f("fluence", "الطاقة", "Fluence", "number", { unit: "J/cm²", min: 5, max: 60 }),
        f("pulse", "مدة النبضة", "Pulse duration", "number", { unit: "ms", min: 1, max: 400 }),
        f("spot", "حجم البقعة", "Spot size", "number", { unit: "mm", min: 3, max: 25 }),
        f("shots", "عدد النبضات", "Number of pulses", "number", { min: 1, max: 20000 }),
        f("session", "رقم الجلسة", "Session number", "number", { min: 1, max: 30 }),
      ]),
      sec("after", "بعد", "After", [f("reaction", "رد الفعل", "Reaction", "select", { options: opts(["مفيش", "None"], ["احمرار", "Redness"], ["تورم حول البصيلات", "Perifollicular edema"], ["حرق", "Burn"]) }), f("notes", "ملاحظات", "Notes", "textarea")]),
    ],
  },
  {
    key: "acne",
    specialty: "dermatology",
    name: L("حب الشباب", "Acne"),
    serviceMatch: ["حب الشباب", "acne"],
    sections: [
      sec("history", "التاريخ", "History", [f("since", "من امتى", "Since", "text"), f("previous", "علاجات قبل كده", "Previous treatments", "textarea"), f("cycle", "مرتبط بالدورة", "Linked to period", "checkbox")]),
      sec("exam", "الكشف", "Examination", [
        f("grade", "الدرجة", "Grade", "select", { options: opts(["بسيط", "Mild"], ["متوسط", "Moderate"], ["شديد", "Severe"], ["كيسي", "Nodulocystic"]) }),
        f("lesions", "نوع الحبوب", "Lesions", "multi", { options: opts(["رؤوس سوداء", "Comedones"], ["حبوب حمرا", "Papules"], ["صديد", "Pustules"], ["أكياس", "Cysts"], ["ندبات", "Scars"]) }),
        f("count", "عدد الحبوب الملتهبة", "Inflamed lesion count", "number", { min: 0, max: 200 }),
      ]),
      sec("plan", "الخطة", "Plan", [f("plan", "العلاج", "Treatment", "textarea", { required: true }), f("isotretinoin", "رواكيوتان (محتاج تحليل حمل ووظائف كبد)", "Isotretinoin (needs pregnancy test and LFTs)", "checkbox"), f("followUp", "المتابعة بعد (أيام)", "Follow up in (days)", "number", { min: 7, max: 120 })]),
    ],
  },
  {
    key: "derm_general",
    specialty: "dermatology",
    name: L("كشف جلدية", "Dermatology consultation"),
    serviceMatch: ["جلدية", "derma"],
    sections: soap([f("site", "مكان الإصابة", "Site", "text"), f("morphology", "شكل الإصابة", "Morphology", "text"), f("dermoscopy", "ديرموسكوب", "Dermoscopy", "textarea")]),
  },
  {
    key: "dental_exam",
    specialty: "dental",
    name: L("كشف أسنان", "Dental examination"),
    serviceMatch: ["كشف أسنان", "dental exam", "checkup"],
    sections: [
      sec("complaint", "الشكوى", "Complaint", [f("chief", "الشكوى", "Complaint", "textarea", { required: true }), f("pain", "درجة الألم (0-10)", "Pain (0-10)", "number", { min: 0, max: 10 })]),
      sec("exam", "الكشف", "Examination", [
        f("oralHygiene", "نظافة الفم", "Oral hygiene", "select", { options: opts(["كويسة", "Good"], ["متوسطة", "Fair"], ["ضعيفة", "Poor"]) }),
        f("gums", "اللثة", "Gums", "select", { options: opts(["سليمة", "Healthy"], ["التهاب", "Gingivitis"], ["جيوب", "Periodontitis"]) }),
        f("xray", "أشعة", "X-ray", "multi", { options: opts(["بانوراما", "Panoramic"], ["صغيرة", "Periapical"], ["CBCT", "CBCT"]) }),
        f("findings", "الملاحظات (الأسنان على الشارت)", "Findings (teeth on the chart)", "textarea"),
      ]),
      sec("plan", "الخطة", "Plan", [f("plan", "خطة العلاج", "Treatment plan", "textarea", { required: true }), f("anesthesia", "بنج (كاربولات)", "Anaesthetic (carpules)", "number", { min: 0, max: 10, usesProduct: true })]),
    ],
  },
  {
    key: "antenatal",
    specialty: "obgyn",
    name: L("متابعة حمل", "Antenatal visit"),
    serviceMatch: ["حمل", "antenatal", "متابعة حمل"],
    sections: [
      sec("dates", "التواريخ", "Dates", [f("lmp", "أول يوم آخر دورة", "LMP", "date", { required: true }), f("ga", "عمر الحمل (أسابيع)", "Gestational age (weeks)", "number", { min: 4, max: 42 }), f("gpa", "G P A", "G P A", "text")]),
      sec("vitals", "الحيوية", "Vitals", [...vitals(), f("fundal", "ارتفاع الرحم (سم)", "Fundal height (cm)", "number", { min: 10, max: 45 }), f("fhr", "نبض الجنين", "Fetal heart rate", "number", { min: 110, max: 160 }), f("oedema", "تورم", "Oedema", "checkbox")]),
      sec("tests", "التحاليل", "Tests", [f("urine", "بول (بروتين/سكر)", "Urine (protein/sugar)", "text"), f("hb", "هيموجلوبين", "Hemoglobin", "number", { unit: "g/dL", min: 11, max: 16 }), f("us", "سونار", "Ultrasound", "textarea")]),
      sec("plan", "الخطة", "Plan", [f("plan", "الخطة", "Plan", "textarea"), f("followUp", "الزيارة الجاية بعد (أيام)", "Next visit in (days)", "number", { min: 3, max: 42 })]),
    ],
  },
  {
    key: "pediatric",
    specialty: "pediatrics",
    name: L("كشف أطفال", "Paediatric visit"),
    serviceMatch: ["أطفال", "pediatric", "paediatric"],
    sections: [
      sec("growth", "النمو", "Growth", [
        f("weight", "الوزن", "Weight", "number", { unit: "kg", min: 1, max: 120, required: true }),
        f("height", "الطول", "Height", "number", { unit: "cm", min: 30, max: 200 }),
        f("hc", "محيط الراس", "Head circumference", "number", { unit: "cm", min: 30, max: 60 }),
        f("temp", "الحرارة", "Temperature", "number", { unit: "°C", min: 36, max: 37.8 }),
      ]),
      ...soap(),
      sec("vaccines", "التطعيمات", "Vaccines", [f("upToDate", "التطعيمات مكملة", "Vaccines up to date", "checkbox"), f("given", "تطعيم النهارده", "Given today", "text")]),
    ],
  },
  {
    key: "physio",
    specialty: "physiotherapy",
    name: L("جلسة علاج طبيعي", "Physiotherapy session"),
    serviceMatch: ["علاج طبيعي", "physio"],
    sections: [
      sec("assessment", "التقييم", "Assessment", [f("pain", "الألم (0-10)", "Pain (0-10)", "number", { min: 0, max: 10, required: true }), f("rom", "مدى الحركة", "Range of motion", "text"), f("strength", "القوة (0-5)", "Strength (0-5)", "number", { min: 0, max: 5 })]),
      sec("session", "الجلسة", "Session", [
        f("modalities", "الأجهزة", "Modalities", "multi", { options: opts(["تنس", "TENS"], ["موجات صوتية", "Ultrasound"], ["حرارة", "Heat"], ["تلج", "Ice"], ["شد", "Traction"], ["ليزر", "Laser"], ["شوك ويف", "Shockwave"]) }),
        f("exercises", "التمارين", "Exercises", "textarea"),
        f("session", "رقم الجلسة", "Session number", "number", { min: 1, max: 60 }),
      ]),
      sec("plan", "الخطة", "Plan", [f("home", "تمارين البيت", "Home exercises", "textarea"), f("progress", "التحسن", "Progress", "select", { options: opts(["أحسن", "Better"], ["زي ما هو", "Same"], ["أسوأ", "Worse"]) })]),
    ],
  },
  {
    key: "eye_exam",
    specialty: "ophthalmology",
    name: L("كشف عيون", "Eye examination"),
    serviceMatch: ["عيون", "eye", "نظر"],
    sections: [
      sec("acuity", "حدة الإبصار", "Visual acuity", [f("vaRight", "اليمين", "Right eye (VA)", "text"), f("vaLeft", "الشمال", "Left eye (VA)", "text"), f("refraction", "المقاس", "Refraction", "textarea")]),
      sec("pressure", "ضغط العين", "Eye pressure", [f("iopRight", "ضغط اليمين", "IOP right", "number", { unit: "mmHg", min: 10, max: 21 }), f("iopLeft", "ضغط الشمال", "IOP left", "number", { unit: "mmHg", min: 10, max: 21 })]),
      ...soap([f("fundus", "قاع العين", "Fundus", "textarea")]).slice(2),
    ],
  },
  {
    key: "nutrition",
    specialty: "nutrition",
    name: L("متابعة تغذية", "Nutrition follow-up"),
    serviceMatch: ["تغذية", "nutrition", "diet"],
    sections: [
      sec("body", "القياسات", "Measurements", [
        f("weight", "الوزن", "Weight", "number", { unit: "kg", min: 20, max: 300, required: true }),
        f("waist", "الوسط", "Waist", "number", { unit: "cm", min: 40, max: 200 }),
        f("fat", "نسبة الدهون", "Body fat", "number", { unit: "%", min: 3, max: 70 }),
      ]),
      sec("plan", "النظام", "Plan", [f("diet", "النظام الغذائي", "Diet plan", "textarea"), f("activity", "النشاط", "Activity", "text"), f("followUp", "المتابعة بعد (أيام)", "Follow up in (days)", "number", { min: 3, max: 60 })]),
    ],
  },
  {
    key: "psych",
    specialty: "psychology",
    name: L("جلسة نفسية", "Therapy session"),
    serviceMatch: ["نفسي", "therapy", "psych"],
    sections: [
      sec("session", "الجلسة", "Session", [f("mood", "المزاج (0-10)", "Mood (0-10)", "number", { min: 0, max: 10 }), f("risk", "أفكار إيذاء النفس", "Self-harm thoughts", "checkbox"), f("notes", "ملاحظات الجلسة", "Session notes", "textarea", { required: true })]),
      sec("plan", "الخطة", "Plan", [f("homework", "واجب", "Homework", "textarea"), f("next", "الجلسة الجاية بعد (أيام)", "Next session in (days)", "number", { min: 1, max: 60 })]),
    ],
  },
];

/** Picks the built-in sheet for a service by its name (Botox service -> Botox sheet). */
export function templateForService(name: string, available: { key: string; serviceMatch: string[] }[] = CASE_SHEET_TEMPLATES) {
  const n = name.toLowerCase();
  return available.find((t) => t.serviceMatch.some((m) => n.includes(m.toLowerCase())))?.key ?? null;
}

export interface LabTestDef {
  code: string;
  name: string;
  kind: "lab" | "imaging";
  panels: string[];
  unit?: string;
  low?: number;
  high?: number;
  refText?: string;
  bySex?: { female?: [number, number]; male?: [number, number] };
  specimen?: string;
  instructions?: string;
}

const blood = "Blood (serum)";
const fasting = "صيام 8-12 ساعة / Fast 8-12 hours";

/** Common tests with adult reference ranges (each clinic should check them against its lab). */
export const LAB_TESTS: LabTestDef[] = [
  { code: "CBC-HB", name: "Hemoglobin", kind: "lab", panels: ["CBC", "Pre-op", "Hair fall"], unit: "g/dL", bySex: { female: [12, 15.5], male: [13.5, 17.5] }, low: 12, high: 17.5, specimen: "Blood (EDTA)" },
  { code: "CBC-WBC", name: "WBC", kind: "lab", panels: ["CBC", "Pre-op"], unit: "10^3/µL", low: 4, high: 11, specimen: "Blood (EDTA)" },
  { code: "CBC-PLT", name: "Platelets", kind: "lab", panels: ["CBC", "Pre-op"], unit: "10^3/µL", low: 150, high: 450, specimen: "Blood (EDTA)" },
  { code: "FERR", name: "Ferritin", kind: "lab", panels: ["Hair fall"], unit: "ng/mL", bySex: { female: [15, 150], male: [30, 400] }, low: 15, high: 400, specimen: blood },
  { code: "VITD", name: "25 (OH) Vitamin D", kind: "lab", panels: ["Hair fall", "Fertility"], unit: "ng/mL", low: 30, high: 100, specimen: blood },
  { code: "B12", name: "Vitamin B12", kind: "lab", panels: ["Hair fall"], unit: "pg/mL", low: 200, high: 900, specimen: blood },
  { code: "ZN", name: "Zinc", kind: "lab", panels: ["Hair fall"], unit: "µg/dL", low: 60, high: 120, specimen: blood },
  { code: "TSH", name: "TSH", kind: "lab", panels: ["Hair fall", "Thyroid", "Fertility"], unit: "mIU/L", low: 0.4, high: 4.0, specimen: blood },
  { code: "FT4", name: "Free T4", kind: "lab", panels: ["Thyroid"], unit: "ng/dL", low: 0.8, high: 1.8, specimen: blood },
  { code: "FBS", name: "Fasting blood sugar", kind: "lab", panels: ["Diabetes", "Pre-op"], unit: "mg/dL", low: 70, high: 100, specimen: blood, instructions: fasting },
  { code: "HBA1C", name: "HbA1c", kind: "lab", panels: ["Diabetes"], unit: "%", low: 4, high: 5.7, specimen: "Blood (EDTA)" },
  { code: "CHOL", name: "Total cholesterol", kind: "lab", panels: ["Lipids"], unit: "mg/dL", low: 0, high: 200, specimen: blood, instructions: fasting },
  { code: "LDL", name: "LDL", kind: "lab", panels: ["Lipids"], unit: "mg/dL", low: 0, high: 130, specimen: blood, instructions: fasting },
  { code: "HDL", name: "HDL", kind: "lab", panels: ["Lipids"], unit: "mg/dL", low: 40, high: 100, specimen: blood },
  { code: "TG", name: "Triglycerides", kind: "lab", panels: ["Lipids"], unit: "mg/dL", low: 0, high: 150, specimen: blood, instructions: fasting },
  { code: "ALT", name: "ALT (SGPT)", kind: "lab", panels: ["Liver", "Isotretinoin"], unit: "U/L", low: 7, high: 56, specimen: blood },
  { code: "AST", name: "AST (SGOT)", kind: "lab", panels: ["Liver", "Isotretinoin"], unit: "U/L", low: 10, high: 40, specimen: blood },
  { code: "BILI", name: "Total bilirubin", kind: "lab", panels: ["Liver"], unit: "mg/dL", low: 0.1, high: 1.2, specimen: blood },
  { code: "CREA", name: "Creatinine", kind: "lab", panels: ["Kidney", "Pre-op"], unit: "mg/dL", bySex: { female: [0.6, 1.1], male: [0.7, 1.3] }, low: 0.6, high: 1.3, specimen: blood },
  { code: "UREA", name: "Blood urea", kind: "lab", panels: ["Kidney"], unit: "mg/dL", low: 15, high: 45, specimen: blood },
  { code: "PT", name: "PT / INR", kind: "lab", panels: ["Pre-op"], unit: "INR", low: 0.8, high: 1.2, specimen: "Blood (citrate)" },
  { code: "HCG", name: "Pregnancy test (β-hCG)", kind: "lab", panels: ["Isotretinoin", "Fertility"], refText: "Negative", specimen: blood },
  { code: "TESTO", name: "Total testosterone", kind: "lab", panels: ["Hair fall", "PCOS"], unit: "ng/dL", bySex: { female: [15, 70], male: [300, 1000] }, specimen: blood },
  { code: "DHEAS", name: "DHEA-S", kind: "lab", panels: ["PCOS", "Hair fall"], unit: "µg/dL", low: 35, high: 430, specimen: blood },
  { code: "PRL", name: "Prolactin", kind: "lab", panels: ["PCOS", "Fertility"], unit: "ng/mL", low: 4, high: 25, specimen: blood },
  { code: "LH", name: "LH", kind: "lab", panels: ["PCOS", "Fertility"], unit: "mIU/mL", low: 2, high: 15, specimen: blood },
  { code: "FSH", name: "FSH", kind: "lab", panels: ["PCOS", "Fertility"], unit: "mIU/mL", low: 3, high: 10, specimen: blood },
  { code: "AMH", name: "AMH", kind: "lab", panels: ["Fertility"], unit: "ng/mL", low: 1, high: 4, specimen: blood },
  { code: "ANA", name: "ANA", kind: "lab", panels: ["Autoimmune"], refText: "Negative", specimen: blood },
  { code: "CRP", name: "CRP", kind: "lab", panels: ["Inflammation"], unit: "mg/L", low: 0, high: 5, specimen: blood },
  { code: "HBSAG", name: "HBs Ag", kind: "lab", panels: ["Pre-op", "Viral"], refText: "Negative", specimen: blood },
  { code: "HCV", name: "HCV Ab", kind: "lab", panels: ["Pre-op", "Viral"], refText: "Negative", specimen: blood },
  { code: "HIV", name: "HIV Ab", kind: "lab", panels: ["Pre-op", "Viral"], refText: "Negative", specimen: blood },
  { code: "URINE", name: "Urine analysis", kind: "lab", panels: ["Kidney", "Antenatal"], refText: "Normal", specimen: "Urine" },
  { code: "US-ABD", name: "Abdominal ultrasound", kind: "imaging", panels: ["Imaging"] },
  { code: "US-PELV", name: "Pelvic ultrasound", kind: "imaging", panels: ["Imaging", "PCOS"] },
  { code: "XR-CHEST", name: "Chest X-ray", kind: "imaging", panels: ["Imaging", "Pre-op"] },
  { code: "XR-PANO", name: "Panoramic dental X-ray", kind: "imaging", panels: ["Imaging", "Dental"] },
  { code: "CBCT", name: "CBCT", kind: "imaging", panels: ["Imaging", "Dental"] },
];

/** Lab panels each specialty orders most, shown first (the full catalog stays available). */
export const PANELS_BY_SPECIALTY: Record<SpecialtyKey, string[]> = {
  aesthetics: ["Pre-op", "CBC", "Hair fall", "Viral"],
  dermatology: ["Isotretinoin", "Hair fall", "Autoimmune", "Liver", "Lipids", "PCOS"],
  dental: ["Dental", "Pre-op", "Viral", "Diabetes"],
  obgyn: ["Antenatal", "Fertility", "PCOS", "Thyroid", "CBC"],
  pediatrics: ["CBC", "Inflammation", "Kidney"],
  physiotherapy: ["Imaging", "Inflammation"],
  ophthalmology: ["Diabetes", "Lipids"],
  nutrition: ["Lipids", "Diabetes", "Thyroid", "Liver", "Kidney"],
  psychology: ["Thyroid", "CBC"],
  general: ["CBC", "Diabetes", "Lipids", "Liver", "Kidney", "Thyroid"],
};

/** The clinic's panels in order: its specialties' panels first, then the rest. */
export function panelsFor(specialties: readonly string[], all: readonly string[]): string[] {
  const first: string[] = [];
  for (const s of [...specialties, "general"]) for (const p of PANELS_BY_SPECIALTY[s as SpecialtyKey] ?? []) if (all.includes(p) && !first.includes(p)) first.push(p);
  return [...first, ...[...all].filter((p) => !first.includes(p)).sort()];
}
