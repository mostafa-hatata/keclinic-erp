import type { Post } from "../types";

export const post: Post = {
  slug: "clinic-ad-roi-per-patient",
  category: "ad-tracking",
  partner: "kepixel",
  date: "2026-12-10",
  featured: true,
  ar: {
    title: "إعلانات العيادة جابت كام مريض بجد؟ حساب تكلفة المريض وعائد كل حملة",
    description: "مش اللايكات ولا الرسايل: إزاي تحسب تكلفة المريض الحقيقي وعائد كل حملة إعلانية للعيادة، من الإعلان للحجز للزيارة للفاتورة، بأرقام بسيطة.",
    body: `"صرفنا ٢٠ ألف على الإعلانات الشهر ده وجالنا ٤٠٠ رسالة." سؤال: كام واحد منهم بقى مريض؟ وكام دفع؟ أغلب العيادات بتقف عند رقم الرسايل، وده بيخليها تزوّد الميزانية على إعلان بيجيب استفسارات مش مرضى.

## القمع الحقيقي للعيادة

| المرحلة | مثال |
|---|---|
| ميزانية الإعلان | ٢٠٬٠٠٠ |
| رسايل واستفسارات | ٤٠٠ |
| حجوزات | ٨٠ |
| حضروا فعلاً | ٦٠ |
| دفعوا | ٥٥ |
| إيراد من الحملة | ٩٩٬٠٠٠ |

من الجدول ده:
- **تكلفة الاستفسار** = ٢٠٬٠٠٠ ÷ ٤٠٠ = ٥٠
- **تكلفة الحجز** = ٢٠٬٠٠٠ ÷ ٨٠ = ٢٥٠
- **تكلفة المريض اللي دفع** = ٢٠٬٠٠٠ ÷ ٥٥ ≈ ٣٦٤
- **العائد على الإعلان (ROAS)** = ٩٩٬٠٠٠ ÷ ٢٠٬٠٠٠ ≈ ٥ أضعاف

الرقم المهم هو تكلفة **المريض اللي دفع**، مش تكلفة الرسالة.

## ليه الأرقام بتبقى ناقصة؟

1. **المصدر مش متسجل**: الاستقبال مش بيسأل "عرفتنا منين؟" أو بيكتب "سوشيال" لكل حاجة.
2. **الحملة مش معروفة**: إنستجرام فيه ٥ حملات، أنهي واحدة؟
3. **منصة الإعلان مش عارفة مين حجز**: ميتا شايفة الرسايل بس، فبتحسّن الإعلان على اللي بيبعت رسايل كتير، مش اللي بيحجز.

## الحل في ٣ طبقات

- **سجّل المصدر والحملة على كل مريض** من أول رسالة. استخدم [روابط بأكواد UTM](/blog/utm-links-clinic-campaigns) لكل حملة.
- **اربط الحملة بالفاتورة**: نظام العيادة يحسب الإيراد لكل حملة من الفواتير الحقيقية.
- **رجّع الحجوزات لمنصة الإعلان** عن طريق التتبع من السيرفر، عشان الخوارزمية تتعلم مين بيحجز فعلاً. شوف [Conversions API للعيادات](/blog/meta-conversions-api-clinics).

## KePixel + كي كلينك

النهارده [CRM كي كلينك](/features#crm) بيوريك عائد كل مصدر وكل حملة بكود utm_campaign: كام مريض وكام فلوس. و[KePixel](https://kepixel.online) بيبعت الأحداث من السيرفر لميتا وجوجل وتيك توك وسناب. التكامل بينهم (إن الحجز والزيارة يتبعتوا لمنصة الإعلان أوتوماتيك) [بيتبني دلوقتي](/features#integrations).`,
    faq: [
      { q: "تكلفة المريض الكويسة كام؟", a: "بتعتمد على قيمة الخدمة. القاعدة: تكلفة المريض لازم تكون أقل بوضوح من هامش الربح من زيارته الأولى، أو من قيمته على مدار السنة لو بيرجع." },
      { q: "أعرف الإيراد لكل حملة إزاي؟", a: "سجّل الحملة على المريض من أول استفسار (بكود utm_campaign مثلاً)، وخلي نظام العيادة يجمع فواتيره تحت الحملة دي." },
    ],
  },
  en: {
    title: "How many real patients did your clinic's ads bring? Cost per patient and campaign return",
    description: "Not likes or messages: how to calculate the true cost per patient and the return on every clinic ad campaign, from ad to booking to visit to invoice, with simple numbers.",
    body: `"We spent 20,000 on ads this month and got 400 messages." Question: how many became patients? How many paid? Most clinics stop at the message count, and end up raising the budget on an ad that brings enquiries, not patients.

## The real clinic funnel

| Stage | Example |
|---|---|
| Ad budget | 20,000 |
| Messages and enquiries | 400 |
| Bookings | 80 |
| Actually attended | 60 |
| Paid | 55 |
| Revenue from the campaign | 99,000 |

From this table:
- **Cost per enquiry** = 20,000 ÷ 400 = 50
- **Cost per booking** = 20,000 ÷ 80 = 250
- **Cost per paying patient** = 20,000 ÷ 55 ≈ 364
- **Return on ad spend (ROAS)** = 99,000 ÷ 20,000 ≈ 5×

The number that matters is the cost per **paying patient**, not per message.

## Why the numbers are incomplete

1. **The source isn't recorded**: reception doesn't ask "how did you hear about us?" or writes "social" for everything.
2. **The campaign is unknown**: Instagram has five campaigns; which one?
3. **The ad platform doesn't know who booked**: Meta sees only messages, so it optimises for people who send lots of messages, not people who book.

## The fix in three layers

- **Record source and campaign on every patient** from the first message. Use [UTM-tagged links](/en/blog/utm-links-clinic-campaigns) for each campaign.
- **Tie the campaign to invoices**: the clinic system totals revenue per campaign from real invoices.
- **Send bookings back to the ad platform** with server-side tracking, so the algorithm learns who actually books. See [Conversions API for clinics](/en/blog/meta-conversions-api-clinics).

## KePixel + KeClinic

Today [KeClinic's CRM](/en/features#crm) shows the return on each source and campaign by utm_campaign: how many patients and how much revenue. [KePixel](https://kepixel.online) sends events server-side to Meta, Google, TikTok and Snapchat. The integration between them (bookings and visits sent to the ad platform automatically) is [being built now](/en/features#integrations).`,
    faq: [
      { q: "What's a good cost per patient?", a: "It depends on the value of the service. Rule of thumb: cost per patient should be clearly below the margin on their first visit, or their yearly value if they return." },
      { q: "How do I get revenue per campaign?", a: "Record the campaign on the patient from the first enquiry (for example with utm_campaign), and let the clinic system total their invoices under that campaign." },
    ],
  },
};
