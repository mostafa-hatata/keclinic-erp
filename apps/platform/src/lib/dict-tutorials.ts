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
  captions: "ترجمة عربي",
  minutes: (s: number) => (s < 60 ? `${s} ثانية` : `دقيقة و${s - 60} ثانية`),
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
  captions: "Arabic captions",
  minutes: (s: number) => (s < 60 ? `${s} sec` : `1 min ${s - 60} sec`),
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
