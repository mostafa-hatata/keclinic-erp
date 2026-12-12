/**
 * Default texts of the clinic website builder, per specialty. The clinic can replace the
 * headline, sub-headline and "about" with its own words; the rest follows the specialty.
 * Copy is patient-facing: simple, warm and without medical promises.
 */

export const SITE_TEMPLATES = ["classic", "bold", "soft", "elegant", "minimal"] as const;
export type SiteTemplate = (typeof SITE_TEMPLATES)[number];

export const SITE_SPECIALTIES = [
  "general",
  "dental",
  "aesthetics",
  "dermatology",
  "physiotherapy",
  "pediatrics",
  "obgyn",
  "ophthalmology",
  "nutrition",
  "psychology",
  "multi",
] as const;
export type SiteSpecialty = (typeof SITE_SPECIALTIES)[number];

/** Ready colour pairs (primary, accent). The clinic can also pick any colour. */
export const PALETTES: { key: string; primary: string; accent: string }[] = [
  { key: "teal", primary: "#0f766e", accent: "#f59e0b" },
  { key: "blue", primary: "#1d4ed8", accent: "#22c55e" },
  { key: "navy", primary: "#1e3a5f", accent: "#38bdf8" },
  { key: "violet", primary: "#6d28d9", accent: "#f472b6" },
  { key: "rose", primary: "#be185d", accent: "#fbbf24" },
  { key: "emerald", primary: "#047857", accent: "#0ea5e9" },
  { key: "gold", primary: "#1c1917", accent: "#c8a24a" },
  { key: "coral", primary: "#ea580c", accent: "#0d9488" },
];

type Copy = {
  eyebrow: string;
  headline: string;
  sub: string;
  about: string;
  why: { t: string; b: string }[];
  faq: { q: string; a: string }[];
};

export type SpecialtyContent = { icon: SpecialtyIcon; palette: string; ar: Copy; en: Copy };
export type SpecialtyIcon = "stethoscope" | "smile" | "sparkles" | "scan" | "activity" | "baby" | "heart" | "eye" | "apple" | "brain" | "building";

const sharedFaqAr = {
  book: { q: "أحجز إزاي؟", a: "اضغط زرار احجز واختار الخدمة والميعاد اللي يناسبك، أو ابعتلنا على واتساب وهنرد عليك." },
  pay: { q: "بتقبلوا دفع إزاي؟", a: "كاش وفيزا وإنستاباي. اسأل الاستقبال عن أي طريقة تانية." },
};
const sharedFaqEn = {
  book: { q: "How do I book?", a: "Tap Book, pick the service and a time that suits you, or message us on WhatsApp and we'll reply." },
  pay: { q: "How can I pay?", a: "Cash, card and bank transfer. Ask the front desk about other options." },
};

export const SPECIALTY_CONTENT: Record<SiteSpecialty, SpecialtyContent> = {
  general: {
    icon: "stethoscope",
    palette: "blue",
    ar: {
      eyebrow: "عيادة باطنة وطب عام",
      headline: "دكتورك اللي بيسمعك للآخر",
      sub: "كشف دقيق، تشخيص واضح، ومتابعة لحد ما تبقى كويس.",
      about: "عيادتنا بتقدّم كشف باطنة وطب عام للكبار والعيلة كلها، بمواعيد مظبوطة ومن غير انتظار طويل.",
      why: [
        { t: "وقت كفاية للكشف", b: "مش هنستعجلك. بنسمع الشكوى كلها قبل أي قرار." },
        { t: "متابعة بعد الكشف", b: "بنتابع معاك نتيجة العلاج والتحاليل على واتساب." },
        { t: "ملفك محفوظ", b: "تاريخك المرضي والأدوية متسجلين عشان كل زيارة تبدأ من مكانها." },
        { t: "مواعيد مظبوطة", b: "احجز أونلاين وتعالى في ميعادك." },
      ],
      faq: [sharedFaqAr.book, { q: "محتاج أجيب تحاليل قديمة؟", a: "ياريت تجيب أي تحاليل أو أشعة أو روشتات قديمة، بتساعد الدكتور يفهم الحالة أسرع." }, sharedFaqAr.pay],
    },
    en: {
      eyebrow: "Family & internal medicine",
      headline: "A doctor who listens all the way",
      sub: "Careful check-ups, clear answers and follow-up until you feel well.",
      about: "We offer internal and family medicine for adults and the whole family, on time and without long waits.",
      why: [
        { t: "Time for your visit", b: "We hear the whole story before any decision." },
        { t: "Follow-up after the visit", b: "We check your results and treatment with you on WhatsApp." },
        { t: "Your file is kept", b: "History and medicines are on record, so every visit picks up where the last ended." },
        { t: "On-time appointments", b: "Book online and come at your time." },
      ],
      faq: [sharedFaqEn.book, { q: "Should I bring old tests?", a: "Please bring any previous tests, scans or prescriptions. They help the doctor understand your case faster." }, sharedFaqEn.pay],
    },
  },
  dental: {
    icon: "smile",
    palette: "teal",
    ar: {
      eyebrow: "عيادة أسنان",
      headline: "ابتسامة صحية من غير خوف",
      sub: "كشف وتنضيف وحشو وتركيبات وتقويم، بخطة علاج واضحة وسعر معروف من الأول.",
      about: "عيادة أسنان للكبار والأطفال. بنشرحلك خطة العلاج وتكلفتها قبل ما نبدأ، وبنهتم إن الزيارة تكون مريحة.",
      why: [
        { t: "خطة علاج مكتوبة", b: "تعرف كل جلسة وتكلفتها قبل ما تبدأ." },
        { t: "تعقيم كامل", b: "أدوات معقّمة لكل مريض، ومعايير نظافة صارمة." },
        { t: "مناسب للأطفال", b: "بنتعامل مع خوف الأطفال بهدوء وصبر." },
        { t: "تذكير بالمتابعة", b: "بنفكّرك بميعاد التنضيف الدوري كل ٦ شهور." },
      ],
      faq: [
        { q: "التنضيف بيوجع؟", a: "غالباً لا. ممكن يبقى فيه حساسية بسيطة لو اللثة ملتهبة، والدكتور بيظبط ده معاك." },
        { q: "بتشتغلوا مع الأطفال؟", a: "أيوه، وبنحب نشوف الطفل أول مرة في زيارة هادية للتعارف والكشف." },
        sharedFaqAr.book,
      ],
    },
    en: {
      eyebrow: "Dental clinic",
      headline: "A healthy smile, without the fear",
      sub: "Check-ups, cleaning, fillings, crowns and braces, with a clear plan and a known price up front.",
      about: "A dental clinic for adults and children. We explain the treatment plan and its cost before we start, and keep every visit comfortable.",
      why: [
        { t: "Written treatment plan", b: "Know every session and its cost before you start." },
        { t: "Full sterilisation", b: "Sterile tools for every patient and strict hygiene." },
        { t: "Kids welcome", b: "We handle children's fears calmly and patiently." },
        { t: "Check-up reminders", b: "We remind you of your cleaning every six months." },
      ],
      faq: [
        { q: "Does cleaning hurt?", a: "Usually not. You may feel some sensitivity if gums are inflamed; the dentist will adjust for you." },
        { q: "Do you treat children?", a: "Yes. We like a calm first visit to meet the child and check their teeth." },
        sharedFaqEn.book,
      ],
    },
  },
  aesthetics: {
    icon: "sparkles",
    palette: "rose",
    ar: {
      eyebrow: "تجميل وليزر",
      headline: "نتيجة طبيعية تشبهك",
      sub: "ليزر وحقن وعناية بالبشرة على إيد أطباء، باستشارة صريحة قبل أي جلسة.",
      about: "مركز تجميل طبي بيقدّم الليزر والحقن وجلسات البشرة. هدفنا نتيجة طبيعية وآمنة، وبنقولك بصراحة إيه اللي يناسبك.",
      why: [
        { t: "استشارة صريحة", b: "بنقولك إيه اللي هيفرق معاك فعلاً وإيه اللي مش محتاجه." },
        { t: "أجهزة ومواد أصلية", b: "بنستخدم مواد معروفة المصدر وأجهزة متصانة دوري." },
        { t: "باقات جلسات", b: "باقات ليزر وبشرة بسعر أوفر، ورصيد جلساتك متسجّل." },
        { t: "متابعة بعد الجلسة", b: "بنطمّن عليك بعد الجلسة وبنفكّرك بالميعاد الجاي." },
      ],
      faq: [
        { q: "محتاج كام جلسة ليزر؟", a: "بيختلف حسب المنطقة ونوع الشعر والبشرة، وغالباً من ٦ لـ ٨ جلسات. الدكتور بيحدد في الاستشارة." },
        { q: "فيه فترة نقاهة بعد الحقن؟", a: "غالباً ترجع لحياتك العادية في نفس اليوم، مع شوية تعليمات بسيطة هنديهالك." },
        sharedFaqAr.book,
      ],
    },
    en: {
      eyebrow: "Aesthetics & laser",
      headline: "Natural results that look like you",
      sub: "Laser, injectables and skin care by doctors, with an honest consultation before any session.",
      about: "A medical aesthetics centre offering laser, injectables and skin treatments. We aim for natural, safe results and tell you honestly what suits you.",
      why: [
        { t: "Honest consultation", b: "We tell you what will make a difference, and what you don't need." },
        { t: "Genuine products", b: "Known-source products and regularly serviced devices." },
        { t: "Session packages", b: "Laser and skin packages at a better price, with your sessions tracked." },
        { t: "Aftercare", b: "We check on you after the session and remind you of the next one." },
      ],
      faq: [
        { q: "How many laser sessions do I need?", a: "It depends on the area, hair and skin type; usually 6 to 8. The doctor will tell you at the consultation." },
        { q: "Is there downtime after injectables?", a: "Most people go back to their day the same day, with a few simple instructions." },
        sharedFaqEn.book,
      ],
    },
  },
  dermatology: {
    icon: "scan",
    palette: "violet",
    ar: {
      eyebrow: "جلدية",
      headline: "بشرتك تستاهل تشخيص صح",
      sub: "حب الشباب، الحساسية، الشعر والأظافر، والعناية بالبشرة، بخطة علاج واضحة.",
      about: "عيادة جلدية بتشخّص وتعالج مشاكل البشرة والشعر والأظافر للكبار والأطفال، مع متابعة لحد ما تشوف الفرق.",
      why: [
        { t: "تشخيص قبل العلاج", b: "بنعرف السبب الأول، مش بس نهدّي العَرَض." },
        { t: "صور قبل وبعد", b: "بنوثّق حالتك بالصور عشان نقيس التحسّن بجد." },
        { t: "جلسات في العيادة", b: "تقشير وبلازما وليزر لما تكون مناسبة لحالتك." },
        { t: "متابعة منتظمة", b: "بنفكّرك بميعاد المتابعة عشان العلاج يكمل." },
      ],
      faq: [
        { q: "علاج حب الشباب بياخد قد إيه؟", a: "غالباً بتبدأ تشوف تحسن خلال ٦ لـ ١٢ أسبوع مع الالتزام بالعلاج." },
        { q: "أجي والبشرة عليها ميكب؟", a: "ياريت تيجي من غير ميكب عشان الدكتور يشوف البشرة كويس." },
        sharedFaqAr.book,
      ],
    },
    en: {
      eyebrow: "Dermatology",
      headline: "Your skin deserves the right diagnosis",
      sub: "Acne, allergies, hair, nails and skin care, with a clear treatment plan.",
      about: "A dermatology clinic diagnosing and treating skin, hair and nail conditions for adults and children, with follow-up until you see the difference.",
      why: [
        { t: "Diagnosis first", b: "We find the cause, not just calm the symptom." },
        { t: "Before and after photos", b: "Your progress is documented so improvement is measured." },
        { t: "In-clinic treatments", b: "Peels, PRP and laser when they suit your case." },
        { t: "Regular follow-up", b: "We remind you of follow-ups so treatment is completed." },
      ],
      faq: [
        { q: "How long does acne treatment take?", a: "Most people see improvement within 6 to 12 weeks of consistent treatment." },
        { q: "Can I come wearing make-up?", a: "Please come without make-up so the doctor can see your skin clearly." },
        sharedFaqEn.book,
      ],
    },
  },
  physiotherapy: {
    icon: "activity",
    palette: "emerald",
    ar: {
      eyebrow: "علاج طبيعي",
      headline: "ارجع تتحرك من غير ألم",
      sub: "تأهيل بعد الإصابات والعمليات، آلام الضهر والرقبة والمفاصل، ببرنامج جلسات مخصوص ليك.",
      about: "مركز علاج طبيعي وتأهيل بيعمل برنامج لكل مريض حسب حالته، وبيقيس تحسّنك جلسة بجلسة.",
      why: [
        { t: "برنامج مخصوص", b: "تقييم كامل في أول جلسة وخطة على مقاسك." },
        { t: "تمارين للبيت", b: "بنديك تمارين تكمّل بيها التحسن بين الجلسات." },
        { t: "باقات جلسات", b: "رصيد جلساتك متسجّل وتعرف فاضلك كام." },
        { t: "نقيس التقدم", b: "بنسجّل الألم والحركة كل جلسة عشان تشوف الفرق." },
      ],
      faq: [
        { q: "محتاج تحويل من دكتور؟", a: "مش لازم، بس لو معاك تقرير أو أشعة هاتها معاك." },
        { q: "الجلسة بتاخد قد إيه؟", a: "غالباً من ٤٥ دقيقة لساعة." },
        sharedFaqAr.book,
      ],
    },
    en: {
      eyebrow: "Physiotherapy",
      headline: "Move again without pain",
      sub: "Rehab after injuries and surgery, back, neck and joint pain, with a session plan made for you.",
      about: "A physiotherapy and rehab centre building a plan for each patient and measuring progress session by session.",
      why: [
        { t: "A plan for you", b: "Full assessment at the first session and a plan that fits." },
        { t: "Home exercises", b: "Exercises to keep improving between sessions." },
        { t: "Session packages", b: "Your sessions are tracked so you know how many are left." },
        { t: "Measured progress", b: "Pain and movement recorded every session." },
      ],
      faq: [
        { q: "Do I need a referral?", a: "No, but bring any report or scan you have." },
        { q: "How long is a session?", a: "Usually 45 minutes to an hour." },
        sharedFaqEn.book,
      ],
    },
  },
  pediatrics: {
    icon: "baby",
    palette: "coral",
    ar: {
      eyebrow: "أطفال وحديثي الولادة",
      headline: "اطمّن على طفلك مع دكتور فاهمه",
      sub: "متابعة النمو والتطعيمات والكشف على الأطفال من الولادة لحد المراهقة.",
      about: "عيادة أطفال بتتابع نمو طفلك وتطعيماته وصحته، في مكان مريح للأطفال والأهل.",
      why: [
        { t: "متابعة النمو", b: "الوزن والطول ومنحنى النمو في كل زيارة." },
        { t: "تذكير بالتطعيمات", b: "بنفكّرك بميعاد كل تطعيم على واتساب." },
        { t: "صبر مع الأطفال", b: "الكشف بهدوء ومن غير خوف." },
        { t: "رد على استفساراتك", b: "تقدر تسأل على واتساب بعد الكشف." },
      ],
      faq: [
        { q: "أجيب كارت التطعيمات؟", a: "أيوه، هاته في كل زيارة عشان نسجّل ونتابع المواعيد." },
        { q: "بتكشفوا على حديثي الولادة؟", a: "أيوه، من أول أسبوع بعد الولادة." },
        sharedFaqAr.book,
      ],
    },
    en: {
      eyebrow: "Paediatrics & newborns",
      headline: "Peace of mind for your child",
      sub: "Growth checks, vaccines and visits from birth to the teenage years.",
      about: "A paediatric clinic following your child's growth, vaccines and health, in a space that is comfortable for kids and parents.",
      why: [
        { t: "Growth tracking", b: "Weight, height and growth curve at every visit." },
        { t: "Vaccine reminders", b: "We remind you of every vaccine on WhatsApp." },
        { t: "Patient with kids", b: "Calm visits without fear." },
        { t: "Questions answered", b: "Ask us on WhatsApp after the visit." },
      ],
      faq: [
        { q: "Should I bring the vaccine card?", a: "Yes, please bring it to every visit so we can record and follow the schedule." },
        { q: "Do you see newborns?", a: "Yes, from the first week after birth." },
        sharedFaqEn.book,
      ],
    },
  },
  obgyn: {
    icon: "heart",
    palette: "rose",
    ar: {
      eyebrow: "نساء وتوليد",
      headline: "معاكي في كل مرحلة",
      sub: "متابعة الحمل والسونار وصحة المرأة، بخصوصية واحترام.",
      about: "عيادة نساء وتوليد بتتابع الحمل وصحة المرأة في كل مرحلة، بخصوصية كاملة ومتابعة مستمرة.",
      why: [
        { t: "متابعة حمل منظمة", b: "مواعيد الزيارات والتحاليل متسجلة وبنفكّرك بيها." },
        { t: "خصوصية كاملة", b: "ملفك محدش يشوفه غير الفريق الطبي." },
        { t: "سونار في العيادة", b: "متابعة الجنين في نفس الزيارة." },
        { t: "رد على قلقك", b: "تقدري تتواصلي معانا على واتساب." },
      ],
      faq: [
        { q: "أول زيارة متابعة حمل إمتى؟", a: "يُفضّل في أول ٨ لـ ١٠ أسابيع، أو بمجرد ما تعرفي إنك حامل." },
        { q: "أقدر أختار دكتورة؟", a: "لو العيادة فيها دكتورة، اختاريها وإنتي بتحجزي." },
        sharedFaqAr.book,
      ],
    },
    en: {
      eyebrow: "Obstetrics & gynaecology",
      headline: "With you at every stage",
      sub: "Pregnancy follow-up, ultrasound and women's health, with privacy and respect.",
      about: "An OB/GYN clinic following pregnancy and women's health at every stage, with full privacy and ongoing care.",
      why: [
        { t: "Organised pregnancy care", b: "Visits and tests are scheduled and we remind you." },
        { t: "Full privacy", b: "Only the medical team sees your file." },
        { t: "In-clinic ultrasound", b: "Baby check-ups in the same visit." },
        { t: "Here for your questions", b: "Reach us on WhatsApp." },
      ],
      faq: [
        { q: "When is the first pregnancy visit?", a: "Ideally in the first 8 to 10 weeks, or as soon as you know you're pregnant." },
        { q: "Can I choose a female doctor?", a: "If the clinic has one, pick her when you book." },
        sharedFaqEn.book,
      ],
    },
  },
  ophthalmology: {
    icon: "eye",
    palette: "navy",
    ar: {
      eyebrow: "عيون",
      headline: "شوف الدنيا أوضح",
      sub: "كشف نظر، قياس ضغط العين، متابعة السكر على الشبكية، وعلاج أمراض العيون.",
      about: "عيادة عيون بتكشف وتتابع صحة عينك ونظرك للكبار والأطفال بأجهزة قياس حديثة.",
      why: [
        { t: "كشف شامل", b: "نظر وضغط عين وقاع عين في زيارة واحدة." },
        { t: "متابعة مرضى السكر", b: "فحص الشبكية الدوري بتذكير منّا." },
        { t: "نظارة مظبوطة", b: "مقاسات دقيقة ومكتوبة في ملفك." },
        { t: "أطفال", b: "كشف نظر الأطفال قبل المدرسة." },
      ],
      faq: [
        { q: "الكشف فيه قطرة توسيع؟", a: "أحياناً. لو كده، الرؤية بتبقى مزغللة كام ساعة، فالأفضل متسوقش بعدها." },
        { q: "كل قد إيه أكشف نظر؟", a: "مرة في السنة غالباً، وأكتر لو عندك سكر أو ضغط عين." },
        sharedFaqAr.book,
      ],
    },
    en: {
      eyebrow: "Ophthalmology",
      headline: "See the world more clearly",
      sub: "Eye exams, eye pressure, diabetic retina checks and treatment of eye conditions.",
      about: "An eye clinic checking and following your eye health and vision, for adults and children, with modern measuring devices.",
      why: [
        { t: "Full exam", b: "Vision, eye pressure and retina in one visit." },
        { t: "Diabetes follow-up", b: "Regular retina checks with our reminders." },
        { t: "Accurate glasses", b: "Precise measurements kept in your file." },
        { t: "Children", b: "Vision checks before school." },
      ],
      faq: [
        { q: "Will my eyes be dilated?", a: "Sometimes. If so, vision is blurry for a few hours, so it's best not to drive after." },
        { q: "How often should I have an eye exam?", a: "Usually once a year, more often with diabetes or high eye pressure." },
        sharedFaqEn.book,
      ],
    },
  },
  nutrition: {
    icon: "apple",
    palette: "emerald",
    ar: {
      eyebrow: "تغذية علاجية",
      headline: "نظام أكل تقدر تكمّل عليه",
      sub: "خسارة وزن، تغذية لمرضى السكر والضغط، وتغذية رياضية، بمتابعة أسبوعية.",
      about: "عيادة تغذية بتعمل نظام يناسب أكلك وحياتك، وبتتابع وزنك وقياساتك كل أسبوع.",
      why: [
        { t: "نظام على مقاسك", b: "من أكلك اللي بتحبه، مش حرمان." },
        { t: "قياسات كل زيارة", b: "وزن ودهون وعضل، وتشوف تقدمك." },
        { t: "متابعة على واتساب", b: "اسأل في أي وقت بين الزيارات." },
        { t: "باقات متابعة", b: "باقة شهرية بسعر أوفر." },
      ],
      faq: [
        { q: "هخس كام في الشهر؟", a: "بيختلف من شخص للتاني. الهدف خسارة صحية ومستمرة، وغالباً من ٢ لـ ٤ كيلو في الشهر." },
        { q: "محتاج تحاليل؟", a: "لو معاك تحاليل حديثة هاتها، والدكتور هيقولك لو محتاج غيرها." },
        sharedFaqAr.book,
      ],
    },
    en: {
      eyebrow: "Clinical nutrition",
      headline: "A diet you can actually keep",
      sub: "Weight loss, nutrition for diabetes and blood pressure, and sports nutrition, with weekly follow-up.",
      about: "A nutrition clinic building a plan around your food and life, and tracking your weight and measurements every week.",
      why: [
        { t: "A plan that fits you", b: "Built from food you like, not deprivation." },
        { t: "Measured every visit", b: "Weight, fat and muscle, so you see progress." },
        { t: "WhatsApp follow-up", b: "Ask anytime between visits." },
        { t: "Follow-up packages", b: "Monthly packages at a better price." },
      ],
      faq: [
        { q: "How much will I lose a month?", a: "It differs from person to person. The aim is healthy, steady loss, usually 2 to 4 kg a month." },
        { q: "Do I need tests?", a: "Bring any recent tests; the doctor will tell you if others are needed." },
        sharedFaqEn.book,
      ],
    },
  },
  psychology: {
    icon: "brain",
    palette: "navy",
    ar: {
      eyebrow: "صحة نفسية",
      headline: "مساحة آمنة تتكلم فيها",
      sub: "جلسات نفسية للكبار والمراهقين والأزواج، بسرية تامة وفي العيادة أو أونلاين.",
      about: "عيادة صحة نفسية بتقدّم جلسات علاج نفسي واستشارات بسرية كاملة واحترام.",
      why: [
        { t: "سرية تامة", b: "كلامك وملفك محدش يشوفهم غير معالجك." },
        { t: "من غير أحكام", b: "بنسمعك وبنفهمك قبل أي حاجة." },
        { t: "مواعيد مرنة", b: "جلسات في العيادة أو أونلاين." },
        { t: "خطة واضحة", b: "أهداف للجلسات نراجعها مع بعض." },
      ],
      faq: [
        { q: "الجلسة بتاخد قد إيه؟", a: "غالباً ٥٠ دقيقة." },
        { q: "حد هيعرف إني بتعالج؟", a: "لأ. بياناتك سرية ومش بتتشارك مع أي حد." },
        sharedFaqAr.book,
      ],
    },
    en: {
      eyebrow: "Mental health",
      headline: "A safe space to talk",
      sub: "Therapy for adults, teens and couples, fully confidential, in clinic or online.",
      about: "A mental health practice offering therapy and counselling with full confidentiality and respect.",
      why: [
        { t: "Confidential", b: "Only your therapist sees what you share and your file." },
        { t: "No judgement", b: "We listen and understand first." },
        { t: "Flexible times", b: "Sessions in clinic or online." },
        { t: "A clear plan", b: "Goals for your sessions that we review together." },
      ],
      faq: [
        { q: "How long is a session?", a: "Usually 50 minutes." },
        { q: "Will anyone know I'm in therapy?", a: "No. Your data is confidential and is not shared with anyone." },
        sharedFaqEn.book,
      ],
    },
  },
  multi: {
    icon: "building",
    palette: "teal",
    ar: {
      eyebrow: "مجمع عيادات",
      headline: "كل التخصصات في مكان واحد",
      sub: "دكاترة في أكتر من تخصص، وملف واحد ليك في كل العيادات.",
      about: "مجمع طبي فيه أكتر من تخصص تحت سقف واحد. احجز مع الدكتور اللي تحتاجه وملفك بيتنقل معاك بين العيادات.",
      why: [
        { t: "تخصصات كتير", b: "تلاقي الدكتور اللي محتاجه من غير ما تلف." },
        { t: "ملف واحد", b: "كل دكتور شايف تاريخك، فمش هتعيد الحكاية." },
        { t: "حجز أونلاين", b: "اختار الدكتور والميعاد في دقيقة." },
        { t: "مكان مريح", b: "استقبال منظم وانتظار أقل." },
      ],
      faq: [sharedFaqAr.book, { q: "أقدر أحجز لأكتر من فرد في العيلة؟", a: "أيوه، كل فرد ليه ملف خاص بيه." }, sharedFaqAr.pay],
    },
    en: {
      eyebrow: "Medical centre",
      headline: "Every specialty in one place",
      sub: "Doctors across specialties, and one file for you in every clinic.",
      about: "A medical centre with several specialties under one roof. Book the doctor you need; your file moves with you between clinics.",
      why: [
        { t: "Many specialties", b: "Find the doctor you need without running around." },
        { t: "One file", b: "Every doctor sees your history, so you don't repeat it." },
        { t: "Online booking", b: "Pick the doctor and time in a minute." },
        { t: "Comfortable place", b: "Organised reception and less waiting." },
      ],
      faq: [sharedFaqEn.book, { q: "Can I book for my family?", a: "Yes, each family member has their own file." }, sharedFaqEn.pay],
    },
  },
};

export function siteSpecialty(chosen: string | undefined, clinicSpecialties: string[]): SiteSpecialty {
  if (chosen && (SITE_SPECIALTIES as readonly string[]).includes(chosen)) return chosen as SiteSpecialty;
  if (clinicSpecialties.length > 1) return "multi";
  const one = clinicSpecialties[0];
  return one && (SITE_SPECIALTIES as readonly string[]).includes(one) ? (one as SiteSpecialty) : "general";
}

export function paletteFor(specialty: SiteSpecialty) {
  return PALETTES.find((p) => p.key === SPECIALTY_CONTENT[specialty].palette) ?? PALETTES[0]!;
}

export const HEX = /^#[0-9a-fA-F]{6}$/;
