import type { Post } from "../types";

export const post: Post = {
  slug: "clinic-website-that-books",
  category: "clinic-marketing",
  partner: "kemarq",
  date: "2026-12-10",
  ar: {
    title: "موقع عيادة بيجيب حجوزات: ١٠ حاجات لازم تكون فيه",
    description: "موقع العيادة مش بروشور. ١٠ حاجات بتحوّل الزائر لمريض: زرار حجز ظاهر، واتساب، صفحة لكل خدمة، الدكاترة، الأسعار التقريبية، التقييمات، السرعة على الموبايل وجوجل.",
    body: `أغلب مواقع العيادات حلوة في الشكل، بس الزائر بيدخل ويخرج من غير ما يحجز. السبب إن الموقع معمول عشان "يعرّف بالعيادة" مش عشان "يجيب حجز". دي ١٠ حاجات بتفرق.

## ١. زرار حجز ظاهر في كل صفحة
فوق في الهيدر، وفي آخر كل صفحة، وثابت على الموبايل. لينك لصفحة حجز بتعرض الأوقات الفاضية فعلاً.

## ٢. زرار واتساب
ناس كتير مش هتحجز قبل ما تسأل. خلي الزرار يفتح رسالة جاهزة فيها اسم الخدمة اللي الزائر كان بيقرا عنها.

## ٣. صفحة لكل خدمة
"بوتوكس" صفحة، و"تنظيف أسنان" صفحة. كل صفحة فيها: إيه هي، لمين، الخطوات، المدة، النتيجة المتوقعة بواقعية، الأسئلة الشائعة، وزرار حجز. دي اللي بتطلع في جوجل لما حد يدوّر.

## ٤. الدكاترة بصورهم
صورة حقيقية، التخصص، سنين الخبرة، والشهادات. المريض عايز يعرف هيقابل مين.

## ٥. سعر تقريبي أو "يبدأ من"
إخفاء السعر بيخلي ناس كتير تمشي. "يبدأ من" بيصفّي الاستفسارات ويطمّن الزائر.

## ٦. التقييمات الحقيقية
من جوجل، بأسماء وتواريخ. التقييم المتفبرك بيبان وبيضر.

## ٧. العنوان والخريطة ومواعيد العمل
في الفوتر وفي صفحة التواصل، مع خريطة جوجل ولينك للاتجاهات.

## ٨. سريع على الموبايل
أغلب الزوار من الموبايل وعلى نت مش دايماً قوي. صور مضغوطة، خطوط قليلة، ومن غير فيديو تقيل في أول الصفحة. جوجل بيقيس ده (Core Web Vitals) وبيأثر على الترتيب.

## ٩. سيو تقني مظبوط
عنوان ووصف لكل صفحة، نسخة عربي وإنجليزي مربوطين ببعض (hreflang)، خريطة موقع، وبيانات منظمة (Schema) للعيادة والأسئلة الشائعة. ومقالات بتجاوب على أسئلة المرضى الحقيقية.

## ١٠. تتبع من غير ما تتجسس
اعرف الزائر جه منين وحجز ولا لأ، بلينكات بأكواد الحملة ([UTM](/blog/utm-links-clinic-campaigns)) وتتبع من السيرفر، من غير ما تبعت أي بيانات طبية لمنصات الإعلان. شوف [Conversions API للعيادات](/blog/meta-conversions-api-clinics).

## مين يعمل إيه؟

- [KeMarq](https://kemarq.net) بيصمم ويبني مواقع العيادات والمحتوى بتاعها.
- [صفحة الحجز أونلاين في كي كلينك](/features/booking) تتحط في أي موقع، وبتعرض الأوقات الفاضية بس وبتسجل مصدر الحجز.
- [KePixel](https://kepixel.online) بيتتبع الحجوزات من السيرفر لمنصات الإعلان.`,
    faq: [
      { q: "محتاج موقع لو عندي إنستجرام؟", a: "إنستجرام بيجيب ناس بتعرفك، والموقع بيجيب ناس بتدوّر على جوجل على خدمة في منطقتك. الاتنين بيكمّلوا بعض." },
      { q: "أحط لينك الحجز ولا رقم الواتساب؟", a: "الاتنين. لينك الحجز للي عارف عايز إيه، والواتساب للي عايز يسأل الأول." },
    ],
  },
  en: {
    title: "A clinic website that gets bookings: 10 things it must have",
    description: "A clinic website isn't a brochure. Ten things that turn visitors into patients: a visible booking button, WhatsApp, a page per service, doctors, guide prices, reviews, mobile speed and Google.",
    body: `Most clinic websites look good, yet visitors leave without booking. The reason: the site was built to "introduce the clinic", not to "get a booking". Here are ten things that make the difference.

## 1. A visible booking button on every page
In the header, at the end of every page, and sticky on mobile. It links to a booking page that shows genuinely free slots.

## 2. A WhatsApp button
Many people won't book before asking. Make the button open a pre-filled message naming the service the visitor was reading about.

## 3. A page per service
"Botox" is a page; "dental cleaning" is a page. Each covers what it is, who it's for, the steps, duration, a realistic expected result, FAQs and a booking button. These are the pages that show up when someone searches Google.

## 4. Doctors with photos
A real photo, specialty, years of experience and qualifications. Patients want to know who they'll see.

## 5. A guide price or "from"
Hiding prices makes many visitors leave. "From" filters enquiries and reassures visitors.

## 6. Real reviews
From Google, with names and dates. Fake reviews show, and they hurt.

## 7. Address, map and opening hours
In the footer and on the contact page, with a Google map and a directions link.

## 8. Fast on mobile
Most visitors are on phones, often on a weak connection. Compressed images, few fonts, no heavy video at the top. Google measures this (Core Web Vitals) and it affects ranking.

## 9. Solid technical SEO
A title and description per page, Arabic and English versions linked to each other (hreflang), a sitemap, and structured data (Schema) for the clinic and FAQs. Plus articles that answer real patient questions.

## 10. Tracking without spying
Know where a visitor came from and whether they booked, using campaign-tagged links ([UTM](/en/blog/utm-links-clinic-campaigns)) and server-side tracking, without sending any medical data to ad platforms. See [Conversions API for clinics](/en/blog/meta-conversions-api-clinics).

## Who does what?

- [KeMarq](https://kemarq.net) designs and builds clinic websites and their content.
- [KeClinic's online booking page](/en/features/booking) fits into any website, shows only free slots and records where each booking came from.
- [KePixel](https://kepixel.online) tracks bookings server-side for ad platforms.`,
    faq: [
      { q: "Do I need a website if I have Instagram?", a: "Instagram reaches people who already know you; a website reaches people searching Google for a service near them. They complement each other." },
      { q: "Booking link or WhatsApp number?", a: "Both. The booking link for people who know what they want, WhatsApp for people who want to ask first." },
    ],
  },
};
