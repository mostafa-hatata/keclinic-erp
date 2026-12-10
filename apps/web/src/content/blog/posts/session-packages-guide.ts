import type { Post } from "../types";

export const post: Post = {
  slug: "session-packages-guide",
  category: "clinic-management",
  date: "2026-12-10",
  ar: {
    title: "باكدجات الجلسات في عيادات التجميل والليزر: تسعير ومتابعة من غير خسارة",
    description: "إزاي تسعّر باكدج ٦ جلسات ليزر أو هيدرافيشيال من غير ما تخسر، وتتابع المتبقي لكل مريضة، وتتعامل مع الصلاحية والاسترجاع والجلسات المدفوعة اللي متاخدتش.",
    body: `الباكدجات بتجيب كاش مقدم وبتضمن إن المريضة ترجع. بس لو اتسعرت غلط أو اتتابعت في كشكول، ممكن تتحول لخسارة: جلسات اتاخدت ومتسجلتش، أو مريضة رجعت بعد سنة تطالب بجلسات.

## ١. سعّر من تكلفة الجلسة، مش من سعر المنافس

قبل ما تعمل خصم، اعرف تكلفة الجلسة الواحدة: خامات (جل، رؤوس، كريم بعد الجلسة) + وقت الجهاز + عمولة الدكتور أو الأخصائي. الخصم المعقول على الباكدج غالباً بين ١٠ و٢٥٪، بشرط إن سعر الجلسة في الباكدج يفضل أعلى من تكلفتها بهامش واضح.

| | جلسة منفردة | باكدج ٦ جلسات |
|---|---|---|
| السعر | ٢٬٠٠٠ | ١٠٬٢٠٠ (١٬٧٠٠ للجلسة) |
| تكلفة الجلسة | ٦٠٠ | ٦٠٠ |
| هامش الجلسة | ١٬٤٠٠ | ١٬١٠٠ |

## ٢. اكتب الشروط على الفاتورة

- **مدة الصلاحية**: مثلاً ٦ أو ٩ شهور من أول جلسة.
- **التحويل**: ينفع تتنقل لشخص تاني ولا لأ.
- **الاسترجاع**: لو المريضة وقفت، الجلسات اللي اتاخدت بتتحسب بسعر الجلسة المنفردة والباقي يرجع.

شروط واضحة من الأول = خناقات أقل بعدين.

## ٣. اخصم الجلسة مع الزيارة، أوتوماتيك

أكبر غلطة: الجلسة تتاخد والاستقبال ينسى يخصمها. الخصم لازم يحصل لما الزيارة تخلص، مش بإيد حد.

## ٤. راقب "الجلسات المدفوعة اللي متاخدتش"

ده رقم مهم جداً: فلوس دخلت ولسه عليك خدمة قصادها. لو كبير، معناه إن عندك مرضى ممكن يرجعوا في أي وقت ويحتاجوا مواعيد وجهاز وخامات. وكمان دول أحسن ناس تكلمهم عشان يكملوا جلساتهم في ميعادها.

## ٥. فكّر المريضة بالجلسة الجاية

جلسات الليزر محتاجة فترة ثابتة بينهم عشان النتيجة. تذكير بعد ٤-٦ أسابيع (حسب ما الدكتور يحدد) بيخلي المريضة تكمل الباكدج وتشوف نتيجة، وده أحسن إعلان ليك. شوف [مواعيد الرجوع حسب التخصص](/blog/patient-recall-intervals).

## في كي كلينك

[الباكدجات في كي كلينك](/features/packages) بتتباع بأي عدد جلسات لأي خدمة، والجلسة بتتخصم أوتوماتيك لما الزيارة تخلص، وفيه تقرير للجلسات المدفوعة اللي لسه متاخدتش. والمريضة بتشوف المتبقي بنفسها من [بوابة المريض](/features/booking). شوف كمان صفحة [عيادات العلاج الطبيعي](/specialties/physiotherapy) و[عيادات التجميل](/specialties/aesthetics).`,
    faq: [
      { q: "أعمل خصم كام على الباكدج؟", a: "الشائع بين ١٠ و٢٥٪، بس احسبه من تكلفة الجلسة عندك: لازم يفضل فيه هامش واضح بعد الخامات والعمولة." },
      { q: "الباكدج يفضل صالح لحد إمتى؟", a: "حدد مدة مكتوبة على الفاتورة، زي ٦ أو ٩ شهور من أول جلسة، عشان متتفاجئش بمطالبات بعد سنين." },
    ],
  },
  en: {
    title: "Session packages for aesthetic and laser clinics: pricing and tracking without losses",
    description: "How to price a package of 6 laser sessions or HydraFacials without losing money, track what's left for each patient, and handle expiry, refunds and unused prepaid sessions.",
    body: `Packages bring cash up front and make sure the patient comes back. But priced wrongly or tracked in a notebook, they can become a loss: sessions taken and never recorded, or a patient returning a year later asking for sessions.

## 1. Price from session cost, not a competitor's price

Before discounting, know what one session costs you: consumables (gel, tips, aftercare cream) + device time + the doctor's or therapist's commission. A sensible package discount is usually 10-25%, as long as the per-session price stays clearly above its cost.

| | Single session | 6-session package |
|---|---|---|
| Price | 2,000 | 10,200 (1,700 per session) |
| Cost per session | 600 | 600 |
| Margin per session | 1,400 | 1,100 |

## 2. Put the terms on the invoice

- **Validity**: for example 6 or 9 months from the first session.
- **Transfer**: can sessions be given to someone else or not.
- **Refunds**: if the patient stops, sessions taken are charged at the single price and the rest is refunded.

Clear terms up front mean fewer arguments later.

## 3. Deduct the session with the visit, automatically

The biggest mistake: a session is taken and reception forgets to deduct it. The deduction should happen when the visit is completed, not by hand.

## 4. Watch "prepaid sessions not yet taken"

This number matters: money received with service still owed. If it's large, many patients may come back at any time needing slots, devices and consumables. They're also the best people to contact so they complete their sessions on schedule.

## 5. Remind the patient of the next session

Laser sessions need a steady interval for results. A reminder after 4-6 weeks (as the doctor decides) keeps the patient on track, and a visible result is your best ad. See [recall intervals by specialty](/en/blog/patient-recall-intervals).

## In KeClinic

[KeClinic packages](/en/features/packages) can hold any number of sessions for any service, a session is used automatically when the visit is done, and there's a report of prepaid sessions not yet taken. Patients see what's left in their [patient portal](/en/features/booking). See also the [physiotherapy](/en/specialties/physiotherapy) and [aesthetic clinic](/en/specialties/aesthetics) pages.`,
    faq: [
      { q: "How much discount should a package have?", a: "Commonly 10-25%, but work it out from your own session cost: there must be a clear margin left after consumables and commission." },
      { q: "How long should a package stay valid?", a: "Set a written validity on the invoice, such as 6 or 9 months from the first session, so you aren't surprised by claims years later." },
    ],
  },
};
