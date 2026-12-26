/** Strings for the how-to videos (getting-started card, /tutorials page, player). */
import { withFallback } from "./locale";
import { ruTutorials } from "./i18n/ru/tutorials";
import { deTutorials } from "./i18n/de/tutorials";
import type { Locale } from "@/lib/dictionaries";

export type TutorialId =
  | "welcome"
  | "services"
  | "patients"
  | "booking"
  | "cash"
  | "inventory"
  | "team"
  | "reception"
  | "waitlist"
  | "noshow"
  | "timeoff"
  | "reassign"
  | "patientfile"
  | "visit"
  | "feedback"
  | "plans"
  | "consents"
  | "casesheets"
  | "labs"
  | "labtests"
  | "photos"
  | "crm"
  | "leads"
  | "followups"
  | "recalls"
  | "campaigns"
  | "invoices"
  | "expenses"
  | "finreports"
  | "commissions"
  | "insurance"
  | "benchmarks"
  | "promos"
  | "loyalty"
  | "marketing"
  | "vials"
  | "purchases"
  | "packages"
  | "resources"
  | "clinic"
  | "settings"
  | "reports"
  | "activity"
  | "integrations"
  | "billing"
  | "profile"
  | "assistant"
  | "secretary";

export type TutorialSection = "start" | "desk" | "patients" | "treatment" | "crm" | "finance" | "marketing" | "stock" | "setup" | "ai";

const ar = {
  nav: "فيديوهات الشرح",
  title: "فيديوهات الشرح",
  sub: "فيديوهات قصيرة بتوريك إزاي تعمل كل حاجة في كي كلينك، خطوة بخطوة.",
  watchTour: "شوف الجولة في دقيقة",
  watch: "اتفرج",
  close: "إغلاق",
  credit: "الصوت من ElevenLabs",
  captionsOnly: "بالترجمة",
  pageVideo: "إزاي الصفحة دي بتشتغل",
  searchVideos: "دوّر على فيديو",
  sections: {
    start: "ابدأ من هنا",
    desk: "الاستقبال والمواعيد",
    patients: "المرضى والزيارات",
    treatment: "العلاج",
    crm: "متابعة العملاء",
    finance: "الحسابات",
    marketing: "التسويق",
    stock: "المخزن",
    setup: "الإعدادات والتقارير",
    ai: "الذكاء الاصطناعي",
  },
  count: (n: number) => `${n} فيديو`,
  minutes: (s: number) => (s < 60 ? `${s} ثانية` : `دقيقة و${s - 60} ثانية`),
  guide: {
    start: "ابدأ الإعداد خطوة بخطوة",
    resume: "كمّل الإعداد",
    welcomeTitle: (name: string) => `أهلاً يا ${name}، عيادتك جاهزة`,
    welcomeBody: "هنمشي مع بعض على الخطوات اللي تشغّل العيادة صح من أول يوم. كل خطوة دقيقة، ومعاها فيديو قصير.",
    welcomeGo: "يلا نبدأ",
    later: "بعدين",
    skip: "تخطي الجولة",
    next: "التالي",
    back: "السابق",
    doIt: "اعملها دلوقتي",
    stepOf: (a: string, b: string) => `خطوة ${a} من ${b}`,
    alreadyDone: "خلصت",
    finishTitle: "كده خلصت الجولة",
    finishBody: "القايمة دي هتفضل في الصفحة الرئيسية لحد ما تخلص كل الخطوات. وكل صفحة في البرنامج فيها زرار «إزاي الصفحة دي بتشتغل» بفيديو قصير.",
    finish: "تمام",
    nextUp: "اتفرج بعد كده",
    allVideos: "كل الفيديوهات",
    why: {
      services: "ضفنا خدمات تخصصك بمددها المعتادة. حط أسعارك بس، وهي هتتحط لوحدها في الحجز والفاتورة.",
      resources: "الغرف والكراسي والأجهزة بتمنع حجزين في نفس المكان في نفس الوقت.",
      patient: "اكتب اسم المريض وموبايله، والمرة الجاية هتلاقيه في ثانية.",
      booking: "اختار المريض والخدمة والوقت والدكتور، وكي كلينك بيمنع التعارض.",
      cash: "افتح الدرج كل صبح بالكاش اللي بتبدأ بيه. كل دفعة بتتسجل، وبالليل بتشوف أي فرق.",
    },
  },
  items: {
    welcome: { t: "جولة في كي كلينك", h: "الصفحة الرئيسية والقايمة والبحث السريع" },
    services: { t: "حط أسعار خدماتك", h: "الخدمات جاهزة لتخصصك، فاضل الأسعار" },
    patients: { t: "ضيف مريض", h: "الاسم والموبايل وعرفك منين" },
    booking: { t: "احجز ميعاد", h: "من الكالندر، من غير تعارض" },
    cash: { t: "الدرج والفواتير", h: "افتح الدرج، اعمل فاتورة، حصّل" },
    inventory: { t: "المخزن", h: "ضيف منتج وحد إعادة الطلب" },
    team: { t: "ضيف فريقك", h: "دكاترة واستقبال وصلاحيات كل واحد" },
    reception: { t: "الاستقبال", h: "طابور النهارده والحضور المباشر وشاشة الانتظار" },
    waitlist: { t: "قايمة الانتظار", h: "املا المواعيد الملغية بمرضى عايزين أقرب" },
    noshow: { t: "احتمال الغياب", h: "اعرف المواعيد اللي غالباً هتتفوت واطلب عربون" },
    timeoff: { t: "إجازات الدكاترة", h: "اقفل الأيام اللي الدكتور مش موجود فيها" },
    reassign: { t: "نقل الحجوزات", h: "انقل حجوزات دكتور لدكتور تاني" },
    patientfile: { t: "ملف المريض", h: "الزيارات والفواتير والصور والورق في مكان واحد" },
    visit: { t: "شاشة الدكتور", h: "الزيارة: الكشف والروشتة والملاحظات" },
    feedback: { t: "تقييمات المرضى", h: "التقييم لكل دكتور ومتابعة التقييمات الضعيفة" },
    plans: { t: "خطط العلاج", h: "عرض سعر لكذا زيارة المريض بيوافق عليه" },
    consents: { t: "الإقرارات", h: "بتتمضي على تابلت أو من لينك" },
    casesheets: { t: "الكشوفات", h: "استمارة الدكتور لكل خدمة" },
    labs: { t: "طلبات المعامل", h: "تابع الشغل اللي رايح معامل برّه" },
    labtests: { t: "دليل التحاليل", h: "التحاليل بوحداتها والمعدل الطبيعي" },
    photos: { t: "قبل وبعد", h: "الصور والموافقة واللي بيتنشر" },
    crm: { t: "نظرة الـCRM", h: "متابعات النهارده والمرضى جايين منين" },
    leads: { t: "العملاء المحتملين", h: "كل اللي سأل عليك لحد ما يحجز" },
    followups: { t: "المتابعات", h: "المكالمات والرسايل اللي على الفريق" },
    recalls: { t: "التذكيرات", h: "المرضى اللي معاد رجوعهم جه" },
    campaigns: { t: "الحملات", h: "الإعلانات رجّعت كام" },
    invoices: { t: "الفواتير", h: "اللي اتدفع واللي لسه" },
    expenses: { t: "المصروفات", h: "إيجار ومرتبات وخامات وتسويق" },
    finreports: { t: "التقارير المالية", h: "الإيراد والتحصيل والمصروفات والصافي" },
    commissions: { t: "عمولات الدكاترة", h: "بتتحسب لوحدها كل شهر" },
    insurance: { t: "التأمين", h: "الشركات والبوالص والمطالبات" },
    benchmarks: { t: "المقارنة", h: "أرقامك جنب عيادات زيك" },
    promos: { t: "أكواد الخصم", h: "العروض والحملات والإنفلونسرز" },
    loyalty: { t: "النقاط والترشيحات", h: "كافئ المرضى على الزيارات والترشيحات" },
    marketing: { t: "أدوات التسويق", h: "الموقع وتقييمات جوجل واللينكات والفورمات" },
    vials: { t: "الفيالات المفتوحة", h: "البوتوكس والفيلر بالوحدة" },
    purchases: { t: "المشتريات", h: "الموردين وأوامر الشراء" },
    packages: { t: "الباكدجات", h: "بيع كذا جلسة مع بعض" },
    resources: { t: "الغرف والأجهزة", h: "امنع حجزين في نفس المكان" },
    clinic: { t: "بيانات العيادة", h: "الاسم والمواعيد والتخصصات والفروع" },
    settings: { t: "الإعدادات", h: "الحجز أونلاين وبوابة المرضى والدليل" },
    reports: { t: "التقارير", h: "كل التقارير بالفلتر والتصدير" },
    activity: { t: "سجل النشاط", h: "مين عمل إيه وإمتى" },
    integrations: { t: "التكاملات", h: "اربط الأدوات اللي بتستخدمها" },
    billing: { t: "الباقة والفوترة", h: "باقتك والإضافات" },
    profile: { t: "حسابي", h: "الاسم والباسورد والشكل والأجهزة" },
    assistant: { t: "المساعد الذكي", h: "اسأل عن عيادتك كتابة أو بالصوت" },
    secretary: { t: "سكرتير واتساب", h: "بيرد على المرضى ويحجزلهم على واتساب" },
  } satisfies Record<TutorialId, { t: string; h: string }>,
};

export type TutorialsDict = typeof ar;

const en: TutorialsDict = {
  nav: "Video tutorials",
  title: "Video tutorials",
  sub: "Short videos that show you how to do everything in KeClinic, step by step.",
  watchTour: "Watch the 1-minute tour",
  watch: "Watch",
  close: "Close",
  credit: "Voice by ElevenLabs",
  captionsOnly: "Captions",
  pageVideo: "How this page works",
  searchVideos: "Search the videos",
  sections: {
    start: "Start here",
    desk: "Front desk and bookings",
    patients: "Patients and visits",
    treatment: "Treatment",
    crm: "Patient follow-up",
    finance: "Finance",
    marketing: "Marketing",
    stock: "Stock",
    setup: "Settings and reports",
    ai: "AI",
  },
  count: (n: number) => `${n} ${n === 1 ? "video" : "videos"}`,
  minutes: (s: number) => (s < 60 ? `${s} sec` : `1 min ${s - 60} sec`),
  guide: {
    start: "Start guided setup",
    resume: "Continue setup",
    welcomeTitle: (name: string) => `Welcome, ${name}. Your clinic is ready`,
    welcomeBody: "Let's walk through the few steps that get your clinic running right from day one. Each takes a minute and has a short video.",
    welcomeGo: "Let's start",
    later: "Later",
    skip: "Skip tour",
    next: "Next",
    back: "Back",
    doIt: "Do it now",
    stepOf: (a: string, b: string) => `Step ${a} of ${b}`,
    alreadyDone: "Done",
    finishTitle: "That's the tour",
    finishBody: "This checklist stays on your home screen until every step is done. And every page has a How this page works button with a short video.",
    finish: "Got it",
    nextUp: "Watch next",
    allVideos: "All videos",
    why: {
      services: "We added your specialty's services with their usual durations. Just set your prices, and they fill in on bookings and invoices.",
      resources: "Rooms, chairs and devices stop two bookings landing in the same place at the same time.",
      patient: "Type the patient's name and mobile, and next time you'll find them in a second.",
      booking: "Pick the patient, service, time and doctor. KeClinic stops clashes.",
      cash: "Open the drawer each morning with the cash you start with. Every payment is recorded, and at night you see any difference.",
    },
  },
  items: {
    welcome: { t: "A tour of KeClinic", h: "Home screen, menu and quick search" },
    services: { t: "Set your prices", h: "Services are ready for your specialty; add prices" },
    patients: { t: "Add a patient", h: "Name, mobile and where they found you" },
    booking: { t: "Book an appointment", h: "From the calendar, with no clashes" },
    cash: { t: "Cash drawer and invoices", h: "Open the drawer, invoice, collect" },
    inventory: { t: "Stock", h: "Add a product and a reorder level" },
    team: { t: "Add your team", h: "Doctors, reception and what each one sees" },
    reception: { t: "Front desk", h: "Today's queue, walk-ins and the waiting room screen" },
    waitlist: { t: "Waitlist", h: "Fill cancelled slots with patients who want earlier" },
    noshow: { t: "No-show risk", h: "Spot visits likely to be missed, and ask for a deposit" },
    timeoff: { t: "Doctor time off", h: "Block the days a doctor is away" },
    reassign: { t: "Move bookings", h: "Move a doctor's bookings to another doctor" },
    patientfile: { t: "The patient file", h: "Visits, invoices, photos and documents in one place" },
    visit: { t: "The doctor screen", h: "Run the visit: case sheet, prescription and notes" },
    feedback: { t: "Patient ratings", h: "Ratings by doctor and follow-ups on low ones" },
    plans: { t: "Treatment plans", h: "A quote for several visits the patient approves" },
    consents: { t: "Consent forms", h: "Signed on a tablet or from a link" },
    casesheets: { t: "Case sheets", h: "The doctor's form for each service" },
    labs: { t: "Lab orders", h: "Track work sent to outside labs" },
    labtests: { t: "Lab tests", h: "Tests with units and normal ranges" },
    photos: { t: "Before and after", h: "Photos, consent and what's published" },
    crm: { t: "CRM overview", h: "Follow-ups today and where patients come from" },
    leads: { t: "Leads", h: "Everyone who asked about you, until they book" },
    followups: { t: "Follow-ups", h: "Calls and messages your team has to do" },
    recalls: { t: "Recalls", h: "Patients who are due back" },
    campaigns: { t: "Campaigns", h: "What your ad spend brought back" },
    invoices: { t: "Invoices", h: "What's paid and what's still owed" },
    expenses: { t: "Expenses", h: "Rent, salaries, supplies and marketing" },
    finreports: { t: "Financial reports", h: "Revenue, collections, expenses and net" },
    commissions: { t: "Doctor commissions", h: "Worked out for you every month" },
    insurance: { t: "Insurance", h: "Insurers, policies and claims" },
    benchmarks: { t: "Benchmarks", h: "Your numbers next to clinics like yours" },
    promos: { t: "Promo codes", h: "Offers, campaigns and influencers" },
    loyalty: { t: "Points and referrals", h: "Reward patients for visits and referrals" },
    marketing: { t: "Marketing tools", h: "Website, Google reviews, links and forms" },
    vials: { t: "Open vials", h: "Botox and fillers tracked by the unit" },
    purchases: { t: "Purchasing", h: "Suppliers and purchase orders" },
    packages: { t: "Packages", h: "Sell several sessions together" },
    resources: { t: "Rooms and devices", h: "Stop two bookings in one place" },
    clinic: { t: "Clinic details", h: "Name, hours, specialties and branches" },
    settings: { t: "Settings", h: "Online booking, patient portal and directory" },
    reports: { t: "Reports", h: "Every report, filtered and exported" },
    activity: { t: "Activity log", h: "Who did what, and when" },
    integrations: { t: "Integrations", h: "Connect the tools you already use" },
    billing: { t: "Plan and billing", h: "Your plan and add-ons" },
    profile: { t: "My account", h: "Name, password, theme and devices" },
    assistant: { t: "AI assistant", h: "Ask about your clinic, typed or spoken" },
    secretary: { t: "WhatsApp secretary", h: "Answers and books patients on WhatsApp" },
  },
};

export const tutorialsDict: Record<Locale, TutorialsDict> = { ar, en, ru: withFallback(en, ruTutorials), de: withFallback(en, deTutorials) };
