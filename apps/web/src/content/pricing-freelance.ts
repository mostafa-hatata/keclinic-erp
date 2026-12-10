/**
 * Freelance doctor plan on the pricing page. Proposed price after launch; free now.
 * Keep in step with apps/platform/src/lib/pricing-freelance.ts.
 */
export const FREELANCE = {
  EG: { currency: "EGP", monthly: 199 },
  SA: { currency: "SAR", monthly: 59 },
} as const;

const money = (n: number, currency: string, locale: string) =>
  new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(n);

export function freelanceCopy(locale: string) {
  const eg = money(FREELANCE.EG.monthly, FREELANCE.EG.currency, locale);
  const sa = money(FREELANCE.SA.monthly, FREELANCE.SA.currency, locale);
  return locale === "ar"
    ? {
        eyebrow: "جديد",
        name: "باقة الدكتور الفريلانس",
        tagline: "لو بتشتغل في أكتر من عيادة أو مستشفى: حاجة واحدة باسمك.",
        free: "ببلاش دلوقتي",
        after: `بعد الإطلاق ${eg} في الشهر في مصر، أو ${sa} في السعودية`,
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
      }
    : {
        eyebrow: "New",
        name: "Freelance doctor plan",
        tagline: "Work at several clinics or hospitals? One place in your name.",
        free: "Free for now",
        after: `After launch ${eg} a month in Egypt, or ${sa} in Saudi Arabia`,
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
      };
}
