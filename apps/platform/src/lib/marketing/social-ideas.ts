import type { SiteSpecialty } from "./site-content";

/**
 * Ready post ideas for the social planner, per specialty, plus ideas every clinic can use
 * and health days of the year. Captions are starting points the clinic edits before posting.
 */
type Idea = { ar: { t: string; c: string }; en: { t: string; c: string } };

export const GENERAL_IDEAS: Idea[] = [
  { ar: { t: "تعرّف على الفريق", c: "ده فريقنا اللي بيستقبلك كل يوم 👋 مين فيهم قابلته قبل كده؟" }, en: { t: "Meet the team", c: "This is the team that welcomes you every day 👋 Who have you met already?" } },
  { ar: { t: "إزاي تحجز في دقيقة", c: "تحجز معانا في دقيقة: اختار الخدمة، اختار الميعاد، وخلاص ✅ اللينك في البايو." }, en: { t: "Book in a minute", c: "Booking takes a minute: pick the service, pick a time, done ✅ Link in bio." } },
  { ar: { t: "سؤال وجواب", c: "أكتر سؤال بيتسأل عندنا الأسبوع ده… والإجابة 👇 ابعتلنا سؤالك وهنرد عليه في البوست الجاي." }, en: { t: "Q&A", c: "The question we heard most this week… and the answer 👇 Send us yours for next week's post." } },
  { ar: { t: "رأي مريض", c: "أجمل حاجة نسمعها ❤️ (اكتب رأي مريض بعد إذنه، من غير اسمه لو حب)." }, en: { t: "Patient review", c: "The best thing we hear ❤️ (share a patient's review with their permission, anonymously if they prefer)." } },
  { ar: { t: "جولة في العيادة", c: "تعالى نفرّجك على العيادة من جوه 🎥 من الاستقبال لغرفة الكشف." }, en: { t: "Clinic tour", c: "Come see the clinic from the inside 🎥 from reception to the treatment room." } },
  { ar: { t: "مواعيدنا ومكاننا", c: "مواعيدنا: … 📍 العنوان: … للحجز: اللينك في البايو أو واتساب." }, en: { t: "Hours and location", c: "Our hours: … 📍 Address: … Book via the link in bio or WhatsApp." } },
];

export const SPECIALTY_IDEAS: Partial<Record<SiteSpecialty, Idea[]>> = {
  general: [
    { ar: { t: "إمتى تكشف ضغط وسكر؟", c: "لو عديت الأربعين، اكشف ضغط وسكر مرة في السنة على الأقل حتى لو مفيش أعراض 🩺" }, en: { t: "When to check BP and sugar", c: "Over 40? Check blood pressure and sugar at least once a year, even without symptoms 🩺" } },
    { ar: { t: "دور البرد", c: "٣ حاجات تفرّق بين البرد والإنفلونزا… ولو الحرارة استمرت أكتر من ٣ أيام، اكشف." }, en: { t: "Cold season", c: "3 ways to tell a cold from the flu… and if fever lasts over 3 days, see a doctor." } },
    { ar: { t: "المياه في الصيف", c: "محتاج تشرب كام كوباية مية في الحر؟ 💧" }, en: { t: "Water in summer", c: "How many glasses of water do you need in the heat? 💧" } },
  ],
  dental: [
    { ar: { t: "التنضيف كل ٦ شهور", c: "ليه التنضيف كل ٦ شهور مهم حتى لو سنانك مش بتوجعك؟ 🦷" }, en: { t: "Cleaning every 6 months", c: "Why a cleaning every 6 months matters even if nothing hurts 🦷" } },
    { ar: { t: "قبل وبعد", c: "قبل وبعد ✨ (صورة بإذن المريض)" }, en: { t: "Before and after", c: "Before and after ✨ (photo with the patient's permission)" } },
    { ar: { t: "أول زيارة للطفل", c: "إمتى أول زيارة لطفلك عند دكتور الأسنان؟ مع أول سنة 👶" }, en: { t: "Child's first visit", c: "When should your child first see a dentist? Around their first tooth 👶" } },
  ],
  aesthetics: [
    { ar: { t: "ليزر الصيف", c: "عايز تبدأ ليزر قبل الصيف؟ ابدأ دلوقتي عشان تلحق الجلسات ☀️" }, en: { t: "Laser before summer", c: "Want results by summer? Start your laser sessions now ☀️" } },
    { ar: { t: "خرافات البوتوكس", c: "٣ خرافات عن البوتوكس… والحقيقة 👇" }, en: { t: "Botox myths", c: "3 Botox myths… and the truth 👇" } },
    { ar: { t: "روتين البشرة", c: "روتين بشرة بسيط من ٣ خطوات بيوصّي بيه دكاترتنا ✨" }, en: { t: "Skin routine", c: "A simple 3-step skin routine our doctors recommend ✨" } },
  ],
  dermatology: [
    { ar: { t: "واقي الشمس", c: "واقي الشمس مش للبحر بس ☀️ إزاي تختار المناسب لبشرتك؟" }, en: { t: "Sunscreen", c: "Sunscreen isn't just for the beach ☀️ How to choose the right one" } },
    { ar: { t: "حب الشباب", c: "متعصرش الحبوب! ليه؟ 👇" }, en: { t: "Acne", c: "Don't squeeze spots! Here's why 👇" } },
    { ar: { t: "تساقط الشعر", c: "تساقط الشعر بعد الضغط أو الولادة: إمتى يبقى طبيعي وإمتى تكشف؟" }, en: { t: "Hair loss", c: "Hair loss after stress or birth: when it's normal and when to see us" } },
  ],
  physiotherapy: [
    { ar: { t: "قعدة المكتب", c: "٣ تمارين للرقبة والضهر تعملها على المكتب في دقيقتين 💪" }, en: { t: "Desk posture", c: "3 neck and back stretches you can do at your desk in 2 minutes 💪" } },
    { ar: { t: "رجوع للرياضة", c: "رجعت للجيم بعد إصابة؟ ابدأ كده عشان متتصابش تاني." }, en: { t: "Back to sport", c: "Back at the gym after an injury? Start like this to avoid re-injury." } },
    { ar: { t: "قصة تعافي", c: "من العكاز للمشي من غير ألم 🙌 (بإذن المريض)" }, en: { t: "Recovery story", c: "From crutches to walking pain-free 🙌 (with the patient's permission)" } },
  ],
  pediatrics: [
    { ar: { t: "جدول التطعيمات", c: "جدول تطعيمات السنة الأولى في صورة واحدة 💉 احفظها." }, en: { t: "Vaccine schedule", c: "The first-year vaccine schedule in one picture 💉 Save it." } },
    { ar: { t: "السخونية عند الأطفال", c: "إمتى السخونية عند الطفل محتاجة كشف فوراً؟ 🌡️" }, en: { t: "Fever in children", c: "When does a child's fever need a doctor right away? 🌡️" } },
    { ar: { t: "رجوع المدارس", c: "قبل المدرسة: كشف نظر وسمع ووزن 🎒" }, en: { t: "Back to school", c: "Before school: vision, hearing and growth check 🎒" } },
  ],
  obgyn: [
    { ar: { t: "متابعة الحمل", c: "زيارات متابعة الحمل: إيه اللي بيتعمل في كل شهر؟ 🤰" }, en: { t: "Pregnancy visits", c: "Pregnancy follow-up: what happens each month? 🤰" } },
    { ar: { t: "الكشف الدوري", c: "الكشف الدوري للسيدات: إمتى وليه؟" }, en: { t: "Routine check-ups", c: "Women's routine check-ups: when and why" } },
    { ar: { t: "أكتوبر الوردي", c: "الكشف المبكر بينقذ حياة 🎀 اعرفي إزاي تعملي الفحص الذاتي." }, en: { t: "Pink October", c: "Early detection saves lives 🎀 How to do a self-exam." } },
  ],
  ophthalmology: [
    { ar: { t: "الشاشات والعين", c: "قاعدة ٢٠-٢٠-٢٠ لعينك قدام الشاشة 👀" }, en: { t: "Screens and eyes", c: "The 20-20-20 rule for your eyes at the screen 👀" } },
    { ar: { t: "السكر والعين", c: "لو عندك سكر، افحص الشبكية مرة في السنة على الأقل." }, en: { t: "Diabetes and eyes", c: "With diabetes, have your retina checked at least once a year." } },
    { ar: { t: "نظارة الشمس", c: "نظارة الشمس مش موضة بس 😎 بتحمي عينك إزاي؟" }, en: { t: "Sunglasses", c: "Sunglasses aren't just style 😎 How they protect your eyes" } },
  ],
  nutrition: [
    { ar: { t: "طبق صحي", c: "طبقك الصحي: نص خضار، ربع بروتين، ربع نشويات 🥗" }, en: { t: "Healthy plate", c: "Your healthy plate: half veg, a quarter protein, a quarter carbs 🥗" } },
    { ar: { t: "سناكس", c: "٥ سناكس أقل من ١٥٠ سعر 🍎" }, en: { t: "Snacks", c: "5 snacks under 150 calories 🍎" } },
    { ar: { t: "قصة نجاح", c: "-١٢ كيلو في ٤ شهور، من غير حرمان 👏 (بإذن المريض)" }, en: { t: "Success story", c: "-12 kg in 4 months without starving 👏 (with permission)" } },
  ],
  psychology: [
    { ar: { t: "علامات الضغط النفسي", c: "٥ علامات إنك محتاج تاخد بريك 🧠" }, en: { t: "Signs of stress", c: "5 signs you need a break 🧠" } },
    { ar: { t: "النوم", c: "النوم والمزاج: إزاي واحد بيأثر على التاني؟ 😴" }, en: { t: "Sleep", c: "Sleep and mood: how one affects the other 😴" } },
    { ar: { t: "أول جلسة", c: "إيه اللي بيحصل في أول جلسة علاج نفسي؟" }, en: { t: "First session", c: "What happens in a first therapy session?" } },
  ],
};

/** Health days with a fixed date (month, day). */
export const HEALTH_DAYS: { m: number; d: number; ar: string; en: string; for?: SiteSpecialty[] }[] = [
  { m: 2, d: 4, ar: "اليوم العالمي للسرطان", en: "World Cancer Day" },
  { m: 3, d: 8, ar: "يوم المرأة العالمي", en: "International Women's Day", for: ["obgyn", "aesthetics", "dermatology"] },
  { m: 3, d: 20, ar: "اليوم العالمي لصحة الفم", en: "World Oral Health Day", for: ["dental"] },
  { m: 3, d: 21, ar: "عيد الأم", en: "Mother's Day (Egypt)" },
  { m: 4, d: 7, ar: "يوم الصحة العالمي", en: "World Health Day" },
  { m: 5, d: 17, ar: "اليوم العالمي لارتفاع ضغط الدم", en: "World Hypertension Day", for: ["general"] },
  { m: 6, d: 1, ar: "اليوم العالمي للوالدين", en: "Global Day of Parents", for: ["pediatrics"] },
  { m: 9, d: 8, ar: "اليوم العالمي للعلاج الطبيعي", en: "World Physiotherapy Day", for: ["physiotherapy"] },
  { m: 10, d: 1, ar: "بداية أكتوبر الوردي", en: "Pink October begins", for: ["obgyn", "general"] },
  { m: 10, d: 10, ar: "اليوم العالمي للصحة النفسية", en: "World Mental Health Day", for: ["psychology"] },
  { m: 10, d: 16, ar: "يوم الغذاء العالمي", en: "World Food Day", for: ["nutrition"] },
  { m: 11, d: 14, ar: "اليوم العالمي للسكر", en: "World Diabetes Day", for: ["general", "ophthalmology", "nutrition"] },
  { m: 11, d: 20, ar: "يوم الطفل العالمي", en: "World Children's Day", for: ["pediatrics"] },
];

export function ideasFor(specialty: SiteSpecialty): Idea[] {
  return [...(SPECIALTY_IDEAS[specialty] ?? []), ...GENERAL_IDEAS];
}

/** Occasions for greeting messages. Lunar holidays move every year, so they have no date here. */
export const OCCASIONS: { key: string; ar: { name: string; msg: string }; en: { name: string; msg: string }; country?: "EG" | "SA" }[] = [
  { key: "ramadan", ar: { name: "رمضان", msg: "رمضان كريم يا {name} 🌙 كل سنة وإنت طيب من كل فريق {clinic}." }, en: { name: "Ramadan", msg: "Ramadan Kareem, {name} 🌙 Warm wishes from everyone at {clinic}." } },
  { key: "eid_fitr", ar: { name: "عيد الفطر", msg: "عيد فطر سعيد يا {name} 🎉 كل سنة وإنت بخير، فريق {clinic}." }, en: { name: "Eid al-Fitr", msg: "Eid Mubarak, {name} 🎉 Best wishes from the {clinic} team." } },
  { key: "eid_adha", ar: { name: "عيد الأضحى", msg: "عيد أضحى مبارك يا {name} 🐑 كل سنة وإنت طيب من {clinic}." }, en: { name: "Eid al-Adha", msg: "Eid al-Adha Mubarak, {name} 🐑 Warm wishes from {clinic}." } },
  { key: "new_year", ar: { name: "رأس السنة", msg: "سنة جديدة سعيدة يا {name} ✨ نتمنالك سنة كلها صحة، فريق {clinic}." }, en: { name: "New Year", msg: "Happy New Year, {name} ✨ Wishing you a healthy year, the {clinic} team." } },
  { key: "mothers_day", ar: { name: "عيد الأم", msg: "كل سنة وإنتي طيبة يا {name} 💐 عيد أم سعيد من {clinic}." }, en: { name: "Mother's Day", msg: "Happy Mother's Day, {name} 💐 from all of us at {clinic}." } },
  { key: "christmas", ar: { name: "عيد الميلاد المجيد", msg: "عيد ميلاد مجيد يا {name} 🎄 كل سنة وإنت طيب من {clinic}." }, en: { name: "Christmas", msg: "Merry Christmas, {name} 🎄 from everyone at {clinic}." }, country: "EG" },
  { key: "sa_national", ar: { name: "اليوم الوطني", msg: "كل عام والوطن بخير يا {name} 💚 فريق {clinic}." }, en: { name: "Saudi National Day", msg: "Happy National Day, {name} 💚 the {clinic} team." }, country: "SA" },
  { key: "sa_founding", ar: { name: "يوم التأسيس", msg: "يوم تأسيس سعيد يا {name} 💚 من {clinic}." }, en: { name: "Founding Day", msg: "Happy Founding Day, {name} 💚 from {clinic}." }, country: "SA" },
];
