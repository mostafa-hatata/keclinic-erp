/** Strings for the app shell (sidebar, top bar, command palette) and the getting-started card. */
import { withFallback } from "./locale";
import { ruShell } from "./i18n/ru/shell";
import { deShell } from "./i18n/de/shell";
const ar = {
  search: "ابحث أو اكتب أمر…",
  searchPatients: (q: string) => `دوّر على مريض: «${q}»`,
  goTo: "انتقل إلى",
  actions: "إجراءات سريعة",
  noResults: "مفيش نتايج",
  hint: { open: "فتح", move: "تنقّل", close: "إغلاق" },
  new: "جديد",
  newBooking: "حجز جديد",
  newPatient: "مريض جديد",
  newInvoice: "فاتورة جديدة",
  newExpense: "مصروف جديد",
  alerts: "التنبيهات",
  noAlerts: "كله تمام، مفيش تنبيهات",
  collapse: "تصغير القائمة",
  expand: "توسيع القائمة",
  menu: "القائمة",
  more: "المزيد",
  account: "الحساب",
  trialLeft: (n: string) => `فاضل ${n} يوم`,
  upgrade: "اختار باقة",
  help: "مساعدة على واتساب",
  start: {
    title: "ابدأ عيادتك في ١٠ دقايق",
    sub: "خطوات بسيطة عشان تشغّل كي كلينك صح من أول يوم.",
    done: (a: string, b: string) => `${a} من ${b}`,
    hide: "إخفاء",
    steps: {
      services: { t: "راجع الخدمات والأسعار", h: "اتجهزت حسب تخصصك، عدّل الأسعار" },
      resources: { t: "ضيف الغرف والأجهزة", h: "عشان الحجز يمنع التعارض" },
      patient: { t: "سجّل أول مريض", h: "بالاسم والموبايل والمصدر" },
      booking: { t: "احجز أول ميعاد", h: "من الكالندر أو زرار حجز جديد" },
      cash: { t: "افتح خزنة النهارده", h: "عشان الكاش يتسجل صح" },
    },
  },
  emptyChart: "أول ما تسجل دفعات، هتشوف التحصيل هنا",
};

export type ShellDict = typeof ar;

const en: ShellDict = {
  search: "Search or type a command…",
  searchPatients: (q: string) => `Search patients for “${q}”`,
  goTo: "Go to",
  actions: "Quick actions",
  noResults: "No results",
  hint: { open: "open", move: "move", close: "close" },
  new: "New",
  newBooking: "New booking",
  newPatient: "New patient",
  newInvoice: "New invoice",
  newExpense: "New expense",
  alerts: "Alerts",
  noAlerts: "All good, no alerts",
  collapse: "Collapse menu",
  expand: "Expand menu",
  menu: "Menu",
  more: "More",
  account: "Account",
  trialLeft: (n: string) => `${n} days left`,
  upgrade: "Choose a plan",
  help: "Help on WhatsApp",
  start: {
    title: "Get your clinic running in 10 minutes",
    sub: "A few simple steps to set KeClinic up right from day one.",
    done: (a: string, b: string) => `${a} of ${b}`,
    hide: "Hide",
    steps: {
      services: { t: "Review services and prices", h: "Pre-filled for your specialty; set your prices" },
      resources: { t: "Add rooms and devices", h: "So bookings can't clash" },
      patient: { t: "Add your first patient", h: "Name, phone and where they came from" },
      booking: { t: "Book your first appointment", h: "From the calendar or New booking" },
      cash: { t: "Open today's cash drawer", h: "So cash is recorded properly" },
    },
  },
  emptyChart: "Once you record payments, collections show here",
};

export const shellDictionaries = { ar, en, ru: withFallback(en, ruShell), de: withFallback(en, deShell) };
