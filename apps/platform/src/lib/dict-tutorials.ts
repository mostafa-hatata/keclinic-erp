/** Strings for the how-to videos (getting-started card, /tutorials page, player). */
import { withFallback } from "./locale";
import { ruTutorials } from "./i18n/ru/tutorials";
import { deTutorials } from "./i18n/de/tutorials";
import type { Locale } from "@/lib/dictionaries";

export type TutorialId = "welcome" | "services" | "patients" | "booking" | "cash" | "inventory" | "team";

const ar = {
  nav: "فيديوهات الشرح",
  title: "فيديوهات الشرح",
  sub: "فيديوهات قصيرة بتوريك إزاي تعمل كل حاجة في كي كلينك، خطوة بخطوة.",
  watchTour: "شوف الجولة في دقيقة",
  watch: "اتفرج",
  close: "إغلاق",
  credit: "الصوت من ElevenLabs",
  captionsOnly: "بالترجمة",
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
    finishBody: "القايمة دي هتفضل في الصفحة الرئيسية لحد ما تخلص كل الخطوات، والفيديوهات كلها في «فيديوهات الشرح» في القايمة.",
    finish: "تمام",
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
    finishBody: "This checklist stays on your home screen until every step is done, and all the videos are under Video tutorials in the menu.",
    finish: "Got it",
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
  },
};

export const tutorialsDict: Record<Locale, TutorialsDict> = { ar, en, ru: withFallback(en, ruTutorials), de: withFallback(en, deTutorials) };
