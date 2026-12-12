import type { FeatureId } from "./features";
import { localizeList, withFallback } from "./i18n/merge";
import { ruWhy, ruWhyRows } from "./i18n/ru/why";
import { deWhy, deWhyRows } from "./i18n/de/why";

/**
 * /why-keclinic: KeClinic next to the paper, Excel and WhatsApp-group way most clinics start with.
 * Only claim what works today; rows marked `soon` are never shown.
 */
export type WhyRow = { feature: FeatureId; soon?: boolean; ar: { k: string; old: string; ke: string }; en: { k: string; old: string; ke: string } };

const baseRows: WhyRow[] = [
  { feature: "calendar", ar: { k: "المواعيد", old: "كشكول وجروب واتساب، والتعارض بيتكشف لما المريض يوصل", ke: "كالندر لكل دكتور وكرسي وغرفة وجهاز، والتعارض بيترفض قبل ما يحصل" }, en: { k: "Appointments", old: "A notebook and a WhatsApp group; clashes surface when the patient arrives", ke: "A calendar per doctor, chair, room and device; clashes are refused up front" } },
  { feature: "booking", ar: { k: "الحجز أونلاين", old: "تليفونات ورسايل طول اليوم", ke: "صفحة حجز بالأوقات الفاضية بس، حسب مواعيد كل دكتور" }, en: { k: "Online booking", old: "Calls and messages all day", ke: "A booking page showing only free slots, per doctor's hours" } },
  { feature: "reception", ar: { k: "الاستقبال", old: "«لسه كتير؟» كل خمس دقايق", ke: "تسجيل وصول وطابور بأرقام وشاشة انتظار" }, en: { k: "Front desk", old: "“How much longer?” every five minutes", ke: "Check-in, a numbered queue and a waiting screen" } },
  { feature: "medical", ar: { k: "الملف الطبي", old: "ورق في دولاب أو صور على موبايل الدكتور", ke: "ملف لكل تخصص بروشتات وعلامات حيوية وخريطة أسنان وصور، للفريق الطبي بس" }, en: { k: "Medical record", old: "Paper in a cabinet or photos on the doctor's phone", ke: "A record per specialty with prescriptions, vitals, tooth chart and photos, clinical staff only" } },
  { feature: "billing", ar: { k: "الفواتير", old: "إيصال بخط اليد، والمتبقي في الذاكرة", ke: "فاتورة بالخصم والضريبة والدفع الجزئي، والمتبقي على ملف المريض" }, en: { k: "Invoices", old: "Handwritten receipts; balances from memory", ke: "Invoices with discounts, VAT and part-payments; balances on the patient file" } },
  { feature: "cash", ar: { k: "الخزنة", old: "آخر اليوم ناقصة ومحدش عارف ليه", ke: "قفلة يومية بالفرق واسم اللي استلم" }, en: { k: "Cash drawer", old: "Short at night and nobody knows why", ke: "A daily close with the difference and who handled it" } },
  { feature: "packages", ar: { k: "الباكدجات", old: "كارت ورق بيضيع، وخناقة على عدد الجلسات", ke: "المتبقي ظاهر وبيتخصم لوحده، والمريض شايفه من بوابته" }, en: { k: "Packages", old: "A paper card that gets lost, and arguments about sessions", ke: "Remaining sessions shown and deducted automatically; patients see them in their portal" } },
  { feature: "inventory", ar: { k: "المخزون", old: "الصنف بيخلص أو بيبوظ من غير ما حد ياخد باله", ke: "خصم مع كل جلسة، وتنبيه بالكمية والصلاحية" }, en: { k: "Stock", old: "Items run out or expire unnoticed", ke: "Deducted with each session, with quantity and expiry alerts" } },
  { feature: "crm", ar: { k: "متابعة المرضى", old: "المريض بيرجع لو افتكر", ke: "قواعد رجوع لكل تخصص، وقايمة أسبوعية بمين ميعاده جه" }, en: { k: "Patient follow-up", old: "Patients come back if they remember", ke: "Recall rules per specialty and a weekly list of who is due" } },
  { feature: "reports", ar: { k: "الأرباح", old: "حسبة آخر الشهر على الآلة الحاسبة", ke: "صافي الربح لكل دكتور وخدمة ومصدر، بعد المصروفات والعمولات" }, en: { k: "Profit", old: "A month-end sum on a calculator", ke: "Net profit per doctor, service and source, after expenses and commissions" } },
  { feature: "team", ar: { k: "الفريق والعمولات", old: "كشف يدوي وخلافات", ke: "صلاحيات لكل دور، وعمولة كل دكتور بتتحسب لوحدها" }, en: { k: "Team & commissions", old: "Manual sheets and disputes", ke: "Permissions per role, and each doctor's commission worked out for you" } },
  { feature: "integrations", soon: true, ar: { k: "تذكير واتساب تلقائي", old: "الاستقبال يبعت واحد واحد", ke: "مع KeChat (بيتبني دلوقتي). لحد ما يخلص، زرار واتساب على ملف المريض" }, en: { k: "Automatic WhatsApp reminders", old: "Reception sends them one by one", ke: "With KeChat (being built). Until then, a WhatsApp button on the patient file" } },
];

export const whyRows = localizeList(baseRows, "feature", ruWhyRows, deWhyRows);

const baseWhy = {
  ar: {
    meta: { title: "ليه كي كلينك؟ مقارنة بالورق والإكسل والواتساب", description: "مقارنة عملية بين إدارة العيادة بالورق والإكسل وجروبات الواتساب وبين كي كلينك: المواعيد، الملف الطبي، الفواتير، الخزنة، المخزون، المتابعة والأرباح." },
    eyebrow: "ليه كي كلينك",
    title: "من الكشكول والإكسل لنظام واحد",
    sub: "أغلب العيادات بتبدأ بكشكول وجروب واتساب وشيت إكسل. ده كويس لحد ما العيادة تكبر. دي المقارنة بالظبط، من غير مبالغة.",
    colOld: "ورق وإكسل وواتساب",
    colKe: "كي كلينك",
    principlesTitle: "إزاي بنبني كي كلينك",
    principles: [
      { t: "عربي أولاً", b: "معمول بالعربي من الأول، مش مترجم. وكمان إنجليزي وروسي وألماني لو حبيت." },
      { t: "معمول لمصر والسعودية", b: "جنيه وريال، كاش وفيزا وإنستاباي ومحافظ، وضريبة ١٥٪ تلقائي في السعودية." },
      { t: "لكل التخصصات", b: "عشر تخصصات بقالب جاهز، والمجمعات تختار كذا تخصص مع بعض." },
      { t: "كل اللي هنا شغال", b: "كل ميزة على الموقع شغالة النهارده في النظام، وتقدر تجربها بنفسك." },
    ],
    switchTitle: "النقل سهل",
    switchItems: ["سجّل واختار تخصصك، والخدمات بتتجهز لوحدها", "ابعتلنا ملف المرضى والخدمات (Excel) وفريقنا يساعدك تنقلهم", "ضيف فريقك بصلاحياته، وابدأ احجز في نفس اليوم"],
    chooseTitle: "بتقارن بين أكتر من برنامج؟",
    chooseBody: "كتبنا دليل بالأسئلة اللي تسألها لأي شركة قبل ما تختار، حتى لو اخترت حد غيرنا.",
    chooseCta: "اقرا الدليل",
  },
  en: {
    meta: { title: "Why KeClinic? Compared with paper, Excel and WhatsApp", description: "A practical comparison between running a clinic on paper, Excel and WhatsApp groups and running it on KeClinic: appointments, records, invoices, cash, stock, follow-up and profit." },
    eyebrow: "Why KeClinic",
    title: "From notebooks and Excel to one system",
    sub: "Most clinics start with a notebook, a WhatsApp group and a spreadsheet. That works until the clinic grows. Here's the comparison, without exaggeration.",
    colOld: "Paper, Excel & WhatsApp",
    colKe: "KeClinic",
    principlesTitle: "How we build KeClinic",
    principles: [
      { t: "Arabic first", b: "Built in Arabic from day one, not translated. English, Russian and German too, if you prefer." },
      { t: "Made for Egypt and Saudi Arabia", b: "Pounds and riyals, cash, card, InstaPay and wallets, and 15% VAT applied automatically in Saudi Arabia." },
      { t: "For every specialty", b: "Ten specialties with ready templates; polyclinics pick several at once." },
      { t: "Everything here works", b: "Every feature on this site works in the product today, and you can try it yourself." },
    ],
    switchTitle: "Switching is easy",
    switchItems: ["Sign up and pick your specialty; services are set up for you", "Send us your patients and services (Excel) and our team helps you move them", "Add your team with their permissions and start booking the same day"],
    chooseTitle: "Comparing several systems?",
    chooseBody: "We wrote a guide to the questions to ask any vendor before you choose, even if you don't choose us.",
    chooseCta: "Read the guide",
  },
};

export type WhyCopy = (typeof baseWhy)["en"];
export const why = { ...baseWhy, ru: withFallback(baseWhy.en, ruWhy), de: withFallback(baseWhy.en, deWhy) };
