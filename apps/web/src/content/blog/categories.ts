import type { CategoryKey, PartnerKey } from "./types";

export const categories: Record<CategoryKey, { ar: { name: string; description: string }; en: { name: string; description: string }; partner?: PartnerKey }> = {
  "clinic-management": {
    ar: { name: "إدارة العيادات", description: "الاستقبال، الغياب، الخزنة، الأرباح، المخزون، العمولات والفواتير الإلكترونية لعيادات مصر والسعودية." },
    en: { name: "Clinic management", description: "Front desk, no-shows, cash, profit, stock, commissions and e-invoicing for clinics in Egypt and Saudi Arabia." },
  },
  whatsapp: {
    partner: "kechat",
    ar: { name: "واتساب للعيادات", description: "الحجز والتذكير والمتابعة على واتساب من غير ما رقمك يتقفل، مع KeChat." },
    en: { name: "WhatsApp for clinics", description: "Booking, reminders and follow-up on WhatsApp without getting your number banned, with KeChat." },
  },
  "ad-tracking": {
    partner: "kepixel",
    ar: { name: "تتبع الإعلانات", description: "إزاي تعرف كل إعلان جاب كام مريض حقيقي، وتخلي ميتا وجوجل يتعلموا من الحجوزات، مع KePixel." },
    en: { name: "Ad tracking", description: "Know how many real patients each ad brought, and let Meta and Google learn from bookings, with KePixel." },
  },
  "clinic-marketing": {
    partner: "kemarq",
    ar: { name: "تسويق العيادات", description: "خطة تسويق، محتوى، موقع وإعلانات للعيادات بطريقة تجيب مرضى مش لايكات، مع KeMarq." },
    en: { name: "Clinic marketing", description: "Marketing plans, content, websites and ads for clinics that bring patients, not likes, with KeMarq." },
  },
};

export const categoryKeys = Object.keys(categories) as CategoryKey[];

export const partners: Record<PartnerKey, { name: string; url: string; tone: string; ar: string; en: string }> = {
  kechat: {
    name: "KeChat",
    url: "https://kechat.online",
    tone: "from-emerald-400 to-teal-500",
    ar: "واتساب وإنستجرام وماسنجر في صندوق واحد للفريق، مع حملات ورد آلي وحجز وتذكيرات ومتابعة على رقمك.",
    en: "WhatsApp, Instagram and Messenger in one team inbox, with campaigns, auto-replies, bookings, reminders and follow-ups on your own number.",
  },
  kepixel: {
    name: "KePixel",
    url: "https://kepixel.online",
    tone: "from-blue-500 to-indigo-600",
    ar: "تتبع من السيرفر بيبعت بيانات أدق لمنصات الإعلانات، عشان ميتا وجوجل وتيك توك يتعلموا من الحجوزات الحقيقية.",
    en: "Server-side tracking that sends better data to your ad platforms, so Meta, Google and TikTok learn from real bookings.",
  },
  kemarq: {
    name: "KeMarq",
    url: "https://kemarq.net",
    tone: "from-violet-500 to-fuchsia-500",
    ar: "استراتيجية حملات، محتوى، تصميم، مواقع وتقارير: فريق واحد مسؤول عن النتيجة.",
    en: "Campaign strategy, content, design, websites and reporting: one team accountable for the result.",
  },
};
