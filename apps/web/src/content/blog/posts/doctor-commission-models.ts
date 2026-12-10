import type { Post } from "../types";

export const post: Post = {
  slug: "doctor-commission-models",
  category: "clinic-management",
  date: "2026-12-10",
  ar: {
    title: "عمولات الدكاترة في العيادة: نسبة ولا مرتب ثابت ولا الاتنين؟",
    description: "مقارنة بين أنظمة دفع الدكاترة في العيادات: نسبة من الإيراد، مبلغ ثابت للكشف، مرتب ثابت، أو مزيج. وإزاي تحسب العمولة على الباكدجات والخامات من غير خلاف.",
    body: `أكتر خلاف بيحصل بين صاحب العيادة والدكتور هو الحساب آخر الشهر. والسبب غالباً إن قواعد العمولة مش مكتوبة بوضوح، أو إن الحسبة بتتعمل يدوي من كشكول.

## الأنظمة الشائعة

| النظام | مناسب لـ | الميزة | العيب |
|---|---|---|---|
| نسبة من الإيراد | الدكتور الزائر، التجميل | الدكتور شريك في النتيجة | محتاج تعريف واضح للإيراد |
| مبلغ ثابت لكل كشف | الكشف والمتابعة | سهل ومفهوم | مش عادل للإجراءات الطويلة |
| مرتب ثابت | دكتور مقيم بدوام كامل | دخل مستقر للدكتور | مفيش حافز للشغل الزيادة |
| مرتب + نسبة | دكتور أساسي في العيادة | توازن بين الاستقرار والحافز | أعقد في الحساب |

## الأسئلة اللي لازم تتجاوب كتابة

1. **النسبة من إيه؟** من الفاتورة ولا من المحصّل؟ (الأعدل غالباً: من المحصّل فعلاً).
2. **قبل الخامات ولا بعدها؟** في التجميل خامة البوتوكس أو الفيلر ممكن تكون نص سعر الخدمة. لازم تتحدد.
3. **الخصومات على حساب مين؟** لو العيادة عملت عرض ٢٠٪، الدكتور ياخد نسبته من السعر بعد الخصم ولا قبله؟
4. **الباكدجات؟** العمولة بتتحسب وقت البيع ولا مع كل جلسة بتتاخد؟ الأعدل: مع كل جلسة، لأن الدكتور بيتعب فيها وقتها.
5. **المريض اللي مدفعش؟** العمولة بتتأجل لحد ما يدفع.

## مثال

دكتور نسبته ٣٠٪ من المحصّل. في الشهر عمل جلسات بـ٦٠٬٠٠٠ اتحصّل منهم ٥٢٬٠٠٠، و٤ جلسات من باكدجات قيمة الجلسة فيها ١٬٧٠٠.

- عمولة الخدمات: ٥٢٬٠٠٠ × ٣٠٪ = ١٥٬٦٠٠
- عمولة جلسات الباكدج: ٤ × ١٬٧٠٠ × ٣٠٪ = ٢٬٠٤٠
- **الإجمالي: ١٧٬٦٤٠**

## الشفافية بتمنع الخلاف

خلي الدكتور يشوف مواعيده وجلساته وعمولته أول بأول، مش آخر الشهر بس. لما الأرقام قدامه طول الوقت، مفيش مفاجآت.

## في كي كلينك

في كي كلينك [كل دكتور ليه نسبة عمولة](/features#team) بتتحسب على الخدمات وجلسات الباكدجات أوتوماتيك، وكل دكتور بيشوف مواعيده هو بس. ولو الدكتور بيشتغل في أكتر من مكان، [حساب الدكتور الفري لانس](/features#freelance) بيجمع أرباحه من كل مكان في الشهر.`,
    faq: [
      { q: "العمولة تتحسب من الفاتورة ولا من المحصّل؟", a: "الأعدل للطرفين من المحصّل فعلاً، والعمولة على الفلوس اللي لسه متحصلتش تتأجل لحد ما المريض يدفع." },
      { q: "عمولة الباكدج تتحسب إمتى؟", a: "الأفضل مع كل جلسة بتتاخد، لأن ده الوقت اللي الدكتور بيشتغل فيه فعلاً، وبيمنع مشاكل لو المريض استرجع الباقي." },
    ],
  },
  en: {
    title: "Doctor commissions at a clinic: percentage, fixed salary or both?",
    description: "Comparing how clinics pay doctors: a share of revenue, a fixed fee per visit, a salary, or a mix. And how to handle packages, consumables and discounts without disputes.",
    body: `The most common dispute between a clinic owner and a doctor is the month-end settlement. Usually it's because the commission rules aren't written down clearly, or the maths is done by hand from a notebook.

## The common models

| Model | Suits | Upside | Downside |
|---|---|---|---|
| Share of revenue | Visiting doctors, aesthetics | Doctor shares the result | Needs a clear definition of revenue |
| Fixed fee per visit | Consultations and follow-ups | Simple and clear | Unfair for long procedures |
| Fixed salary | Full-time resident doctor | Stable income | No incentive for extra work |
| Salary + share | A core clinic doctor | Balance of stability and incentive | More complex to calculate |

## Questions to answer in writing

1. **A share of what?** Invoiced or collected? (Usually fairest: actually collected.)
2. **Before or after consumables?** In aesthetics the Botox or filler can be half the price of the service. Decide.
3. **Who bears discounts?** If the clinic runs a 20% offer, is the share on the price before or after discount?
4. **Packages?** Is commission due at sale or with each session taken? Fairest: each session, because that's when the doctor does the work.
5. **Unpaid patients?** Commission waits until they pay.

## Example

A doctor on 30% of collected revenue. In a month they performed 60,000 of services, 52,000 collected, plus 4 package sessions worth 1,700 each.

- Commission on services: 52,000 × 30% = 15,600
- Commission on package sessions: 4 × 1,700 × 30% = 2,040
- **Total: 17,640**

## Transparency prevents disputes

Let the doctor see their appointments, sessions and commission as they go, not only at month end. When the numbers are always visible, there are no surprises.

## In KeClinic

In KeClinic [each doctor has a commission percentage](/en/features#team) calculated on services and package sessions automatically, and each doctor sees only their own appointments. Doctors who work in several places can use a [freelance doctor account](/en/features#freelance) that totals their earnings per place each month.`,
    faq: [
      { q: "Should commission be on invoiced or collected revenue?", a: "Collected is fairest to both sides; commission on money not yet received waits until the patient pays." },
      { q: "When is package commission due?", a: "Best with each session taken, since that's when the doctor actually works, and it avoids problems if the patient is refunded the rest." },
    ],
  },
};
