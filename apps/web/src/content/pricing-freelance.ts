import { intlTag } from "@/lib/site";
/**
 * Freelance doctor plan on the pricing page.
 * Keep in step with apps/platform/src/lib/pricing-freelance.ts.
 */
export const FREELANCE = {
  EG: { currency: "EGP", monthly: 199 },
  SA: { currency: "SAR", monthly: 59 },
} as const;

const money = (n: number, currency: string, locale: string) =>
  new Intl.NumberFormat(intlTag(locale), { style: "currency", currency, maximumFractionDigits: 0 }).format(n);

export function freelanceCopy(locale: string) {
  const eg = money(FREELANCE.EG.monthly, FREELANCE.EG.currency, locale);
  const sa = money(FREELANCE.SA.monthly, FREELANCE.SA.currency, locale);
  const copy = {
    ar: {
        eyebrow: "جديد",
        name: "باقة الدكتور الفريلانس",
        tagline: "لو بتشتغل في أكتر من عيادة أو مستشفى: حاجة واحدة باسمك.",
        free: "",
        after: `${eg} في الشهر في مصر، أو ${sa} في السعودية`,
        features: [
          "مواعيدك في كل العيادات في تقويم واحد",
          "أرباحك ونسبتك من كل مكان، كل شهر",
          "لينك حجز باسمك، والمريض يختار المكان",
          "زرار واتساب برقمك على صفحة الحجز",
          "ملفات مرضاك في عيادتك الشخصية",
          "مفيش حجزين في نفس الوقت في عيادتين",
          "العيادات تضيفك بموافقتك بس",
        ],
        note: "لو شغال في عيادات على كي كلينك بس، العيادة هي اللي بتدفع.",
        cta: "ابدأ كدكتور فريلانس",
      },
    en: {
        eyebrow: "New",
        name: "Freelance doctor plan",
        tagline: "Work at several clinics or hospitals? One place in your name.",
        free: "",
        after: `${eg} a month in Egypt, or ${sa} in Saudi Arabia`,
        features: [
          "Your visits at every clinic in one calendar",
          "Your earnings and share from every place, monthly",
          "A booking link in your name; patients pick the place",
          "A WhatsApp button with your number on the booking page",
          "Your own patients' files in your own practice",
          "Never double-booked across two clinics",
          "Clinics add you only when you accept",
        ],
        note: "If you only work at clinics on KeClinic, the clinic pays.",
        cta: "Start as a freelance doctor",
      },
    ru: {
        eyebrow: "Новое",
        name: "Тариф для врача-фрилансера",
        tagline: "Работаете в нескольких клиниках или больницах? Всё в одном месте под вашим именем.",
        free: "",
        after: `${eg} в месяц в Египте или ${sa} в Саудовской Аравии`,
        features: [
          "Приёмы во всех клиниках в одном календаре",
          "Доход и ваша доля в каждом месте, помесячно",
          "Ссылка для записи на ваше имя, пациент сам выбирает место",
          "Кнопка WhatsApp с вашим номером на странице записи",
          "Карты ваших пациентов в вашем собственном кабинете",
          "Никаких двойных записей в двух клиниках сразу",
          "Клиники добавляют вас только с вашего согласия",
        ],
        note: "Если вы работаете только в клиниках на KeClinic, платит клиника.",
        cta: "Начать как врач-фрилансер",
      },
    de: {
        eyebrow: "Neu",
        name: "Tarif für freiberufliche Ärzte",
        tagline: "Sie arbeiten in mehreren Praxen oder Kliniken? Alles an einem Ort, unter Ihrem Namen.",
        free: "",
        after: `${eg} im Monat in Ägypten oder ${sa} in Saudi-Arabien`,
        features: [
          "Ihre Termine aus allen Praxen in einem Kalender",
          "Ihre Einnahmen und Ihr Anteil pro Standort, monatlich",
          "Ein Buchungslink auf Ihren Namen, Patienten wählen den Ort",
          "WhatsApp-Button mit Ihrer Nummer auf der Buchungsseite",
          "Die Akten Ihrer eigenen Patienten in Ihrer eigenen Praxis",
          "Nie doppelt gebucht in zwei Praxen",
          "Praxen fügen Sie nur mit Ihrer Zustimmung hinzu",
        ],
        note: "Wenn Sie nur in Praxen arbeiten, die KeClinic nutzen, zahlt die Praxis.",
        cta: "Als freiberuflicher Arzt starten",
      },
  };
  return copy[locale as keyof typeof copy] ?? copy.en;
}
