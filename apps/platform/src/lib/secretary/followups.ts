/**
 * Default post-visit follow-ups by specialty. Loaded once per clinic (by `key`), every rule editable.
 * Variables: {name} {clinic} {service} {doctor}. Arabic is Egyptian; Saudi clinics get the same
 * text (plain enough for both). English when the clinic's content language is English.
 */
export type FollowupTemplate = { key: string; specialty: string | null; afterDays: number; ar: string; en: string };

const howAreYou = {
  ar: "أهلاً {name} 👋 ده {clinic}. حابين نطمن عليك بعد {service} امبارح. عامل/ة إيه النهارده؟ لو في أي ألم أو حاجة مقلقاك قولنا هنا.",
  en: "Hi {name} 👋 this is {clinic}. Checking in after your {service} yesterday. How are you feeling today? If anything worries you, tell us here.",
};

export const FOLLOWUP_TEMPLATES: FollowupTemplate[] = [
  { key: "dental.d1", specialty: "dental", afterDays: 1, ar: "أهلاً {name} 👋 ده {clinic}. عامل/ة إيه بعد {service}؟ لو في ألم شديد أو نزيف أو ورم بيزيد قولنا هنا فوراً.", en: "Hi {name} 👋 this is {clinic}. How are you after your {service}? If you have strong pain, bleeding or growing swelling, tell us here right away." },
  { key: "dental.d7", specialty: "dental", afterDays: 7, ar: "أهلاً {name}، عدّى أسبوع على {service}. كله تمام؟ لو محتاج/ة ميعاد متابعة ابعتلنا وإحنا نحجزلك.", en: "Hi {name}, it's been a week since your {service}. All good? If you need a follow-up visit, message us and we'll book it." },
  { key: "aesthetics.d1", specialty: "aesthetics", afterDays: 1, ar: "أهلاً {name} ✨ ده {clinic}. حابين نطمن عليكي بعد {service}. في احمرار أو ورم أو أي حاجة مضايقاكي؟ ابعتي صورة لو حابة.", en: "Hi {name} ✨ this is {clinic}. Checking in after your {service}. Any redness, swelling or anything bothering you? Feel free to send a photo." },
  { key: "aesthetics.d14", specialty: "aesthetics", afterDays: 14, ar: "أهلاً {name}، عدّى أسبوعين على {service}. إيه رأيك في النتيجة؟ لو محتاجة لمسة أو الجلسة الجاية قوليلنا ونحجزلك.", en: "Hi {name}, two weeks since your {service}. How do you like the result? If you need a touch-up or your next session, tell us and we'll book it." },
  { key: "dermatology.d3", specialty: "dermatology", afterDays: 3, ar: "أهلاً {name} ده {clinic}. ماشي/ة على العلاج؟ في أي تهيج أو حساسية من الدوا؟", en: "Hi {name}, this is {clinic}. How is the treatment going? Any irritation or reaction to the medicine?" },
  { key: "physiotherapy.d2", specialty: "physiotherapy", afterDays: 2, ar: "أهلاً {name} ده {clinic}. الألم عامل إيه بعد الجلسة؟ بتعمل/ي التمارين في البيت؟", en: "Hi {name}, this is {clinic}. How is the pain after your session? Are the home exercises going OK?" },
  { key: "general.d2", specialty: "general", afterDays: 2, ar: "أهلاً {name} ده {clinic}. حابين نطمن عليك بعد الكشف. بقيت أحسن؟ ماشي على الدوا؟", en: "Hi {name}, this is {clinic}. Checking in after your visit. Feeling better? Is the medicine going OK?" },
  { key: "pediatrics.d2", specialty: "pediatrics", afterDays: 2, ar: "أهلاً ده {clinic}. حابين نطمن على {name} بعد الكشف. الحرارة والأكل عاملين إيه؟", en: "Hi, this is {clinic}. Checking on {name} after the visit. How are the temperature and eating?" },
  { key: "obgyn.d3", specialty: "obgyn", afterDays: 3, ar: "أهلاً {name} ده {clinic}. حابين نطمن عليكي بعد الزيارة. كله تمام؟", en: "Hi {name}, this is {clinic}. Checking in after your visit. Is everything OK?" },
  { key: "ophthalmology.d1", specialty: "ophthalmology", afterDays: 1, ar: "أهلاً {name} ده {clinic}. العين عاملة إيه النهارده؟ في احمرار أو ألم أو زغللة زايدة؟", en: "Hi {name}, this is {clinic}. How is your eye today? Any redness, pain or blurry vision getting worse?" },
  { key: "nutrition.d7", specialty: "nutrition", afterDays: 7, ar: "أهلاً {name} ده {clinic}. عدّى أسبوع على النظام. ماشي/ة إزاي؟ في حاجة صعبة نعدّلها؟", en: "Hi {name}, this is {clinic}. One week into the plan. How is it going? Anything hard we should adjust?" },
  { key: "psychology.d3", specialty: "psychology", afterDays: 3, ar: "أهلاً {name} ده {clinic}. حابين نطمن عليك بعد الجلسة. لو حابب/ة تحجز الجلسة الجاية قولنا.", en: "Hi {name}, this is {clinic}. Checking in after your session. If you'd like to book the next one, just tell us." },
  { key: "any.d1", specialty: null, afterDays: 1, ...howAreYou },
];

/** Templates for a clinic: its specialties' rules, or the generic one when none match. */
export function followupTemplatesFor(specialties: string[]): FollowupTemplate[] {
  const own = FOLLOWUP_TEMPLATES.filter((t) => t.specialty && specialties.includes(t.specialty));
  return own.length ? own : FOLLOWUP_TEMPLATES.filter((t) => t.specialty === null);
}

export function renderFollowup(tpl: string, v: { name?: string | null; clinic?: string | null; service?: string | null; doctor?: string | null }) {
  const first = (v.name ?? "").trim().split(/\s+/)[0] ?? "";
  return tpl
    .replaceAll("{name}", first)
    .replaceAll("{clinic}", v.clinic ?? "")
    .replaceAll("{service}", v.service ?? "")
    .replaceAll("{doctor}", v.doctor ?? "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/** When a follow-up goes out: `afterDays` after the visit, at 11:00 clinic time (never at night). */
export function followupDue(visitLocalDate: string, afterDays: number): { date: string; time: string } {
  const d = new Date(`${visitLocalDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + afterDays);
  return { date: d.toISOString().slice(0, 10), time: "11:00" };
}
