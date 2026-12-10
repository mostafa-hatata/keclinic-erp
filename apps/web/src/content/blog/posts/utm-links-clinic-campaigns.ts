import type { Post } from "../types";

export const post: Post = {
  slug: "utm-links-clinic-campaigns",
  category: "ad-tracking",
  partner: "kepixel",
  date: "2026-12-10",
  ar: {
    title: "روابط UTM للعيادات: إزاي تعرف كل مريض جه من أنهي إعلان",
    description: "شرح بسيط لروابط UTM لأصحاب العيادات: utm_source وutm_medium وutm_campaign، أمثلة جاهزة لإنستجرام وتيك توك وجوجل، وقواعد تسمية تمنع لخبطة التقارير.",
    body: `UTM هي كلمات بتتضاف في آخر اللينك بتقول جه منين. المريض مش بيشوفها تقريباً، بس نظامك بيقراها ويسجلها. من غيرها، كل الزيارات بتبان "إنستجرام" ومش هتعرف أنهي حملة نجحت.

## التلات أجزاء المهمين

| المعامل | معناه | مثال |
|---|---|---|
| utm_source | المنصة | instagram, tiktok, google |
| utm_medium | نوع الزيارة | paid, bio, story, whatsapp |
| utm_campaign | اسم الحملة | botox_dec, laser_winter |

## أمثلة جاهزة

لينك حجز في إعلان إنستجرام لحملة بوتوكس ديسمبر:

    https://book.example.com/clinic?utm_source=instagram&utm_medium=paid&utm_campaign=botox_dec

لينك في البايو:

    https://book.example.com/clinic?utm_source=instagram&utm_medium=bio&utm_campaign=always_on

إعلان جوجل لتنظيف الأسنان:

    https://book.example.com/clinic?utm_source=google&utm_medium=paid&utm_campaign=dental_cleaning

## قواعد تسمية تمنع اللخبطة

1. **حروف إنجليزي صغيرة بس**: Instagram وinstagram هيتحسبوا مصدرين.
2. **من غير مسافات**: استخدم شرطة تحتية _ .
3. **اسم الحملة = الخدمة + الشهر أو الموسم**: botox_dec, laser_ramadan.
4. **ملف واحد بكل اللينكات**: شيت بسيط فيه كل حملة واللينك بتاعها، عشان الكل يستخدم نفس الأسماء.

## والرسايل؟

المريض اللي بيبعت واتساب من إعلان "Click to WhatsApp" مش بيعدي على لينك. هنا لازم الاستقبال يسجل الحملة يدوي، أو أداة الواتساب تسجلها من بيانات الإعلان. ده من الأسباب اللي بتخلي ربط الواتساب بنظام العيادة مهم.

## UTM لوحدها مش كفاية

UTM بتقولك المريض جه منين، بس متصفحات كتير بتمنع ملفات التتبع، ومنصة الإعلان مش بتعرف إن الزائر حجز. هنا ييجي دور **التتبع من السيرفر**: النظام يبعت الحجز للمنصة مباشرة. اقرأ [إزاي تحسب عائد كل حملة](/blog/clinic-ad-roi-per-patient).

## في كي كلينك وKePixel

[صفحة الحجز أونلاين](/features/booking) و[CRM كي كلينك](/features/crm) بيسجلوا الحملة بكود utm_campaign ويحسبوا عائدها من الفواتير. و[KePixel](https://kepixel.online) بيكمّل الصورة من ناحية منصات الإعلان، والتكامل بينهم [بيتبني](/features/integrations).`,
    faq: [
      { q: "UTM بتأثر على شكل اللينك أو السيو؟", a: "لأ، هي مجرد معاملات في آخر اللينك. وصفحات الموقع المفروض يكون ليها canonical بيشاور على اللينك من غير UTM." },
      { q: "أعمل UTM لكل بوست؟", a: "مش لازم. اعملها لكل حملة مدفوعة، وللينكات الثابتة زي البايو والواتساب، عشان تقارن بينهم." },
    ],
  },
  en: {
    title: "UTM links for clinics: know which ad every patient came from",
    description: "UTM links explained for clinic owners: utm_source, utm_medium and utm_campaign, ready examples for Instagram, TikTok and Google, and naming rules that keep reports clean.",
    body: `UTMs are words added to the end of a link that say where a visit came from. Patients barely notice them, but your system reads and records them. Without them, every visit looks like "Instagram" and you can't tell which campaign worked.

## The three parts that matter

| Parameter | Meaning | Example |
|---|---|---|
| utm_source | The platform | instagram, tiktok, google |
| utm_medium | Type of visit | paid, bio, story, whatsapp |
| utm_campaign | Campaign name | botox_dec, laser_winter |

## Ready examples

A booking link in an Instagram ad for the December Botox campaign:

    https://book.example.com/clinic?utm_source=instagram&utm_medium=paid&utm_campaign=botox_dec

A link in your bio:

    https://book.example.com/clinic?utm_source=instagram&utm_medium=bio&utm_campaign=always_on

A Google ad for dental cleaning:

    https://book.example.com/clinic?utm_source=google&utm_medium=paid&utm_campaign=dental_cleaning

## Naming rules that prevent a mess

1. **Lowercase only**: Instagram and instagram count as two sources.
2. **No spaces**: use an underscore _ .
3. **Campaign = service + month or season**: botox_dec, laser_ramadan.
4. **One file with every link**: a simple sheet listing each campaign and its link, so everyone uses the same names.

## What about messages?

A patient who messages from a "Click to WhatsApp" ad never passes through a link. Reception has to record the campaign by hand, or the WhatsApp tool records it from the ad data. That's one reason connecting WhatsApp to the clinic system matters.

## UTMs alone aren't enough

UTMs tell you where a patient came from, but many browsers block tracking cookies and the ad platform never learns the visitor booked. That's where **server-side tracking** comes in: your system sends the booking to the platform directly. Read [how to calculate the return on each campaign](/en/blog/clinic-ad-roi-per-patient).

## In KeClinic and KePixel

The [online booking page](/en/features/booking) and [KeClinic's CRM](/en/features/crm) record the campaign by utm_campaign and total its return from invoices. [KePixel](https://kepixel.online) completes the picture on the ad-platform side, and the integration between them is [being built](/en/features/integrations).`,
    faq: [
      { q: "Do UTMs hurt SEO or the look of the link?", a: "No, they're just parameters at the end of the link. Your pages should have a canonical URL pointing to the link without UTMs." },
      { q: "Do I need a UTM for every post?", a: "Not necessarily. Use them for every paid campaign and for fixed links like your bio and WhatsApp, so you can compare them." },
    ],
  },
};
