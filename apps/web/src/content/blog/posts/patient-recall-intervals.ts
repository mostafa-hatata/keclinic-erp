import type { Post } from "../types";

export const post: Post = {
  slug: "patient-recall-intervals",
  category: "clinic-management",
  date: "2026-12-10",
  updated: "2026-12-10",
  ar: {
    title: "مواعيد رجوع المرضى حسب التخصص: إمتى تكلم المريض تاني؟",
    description: "جدول عملي لمواعيد رجوع المرضى في الأسنان والأطفال والنسا والباطنة والعلاج الطبيعي والجلدية والتجميل، وإزاي تعمل قائمة رجوع أسبوعية تملى بيها الكالندر من مرضاك الحاليين.",
    body: `أرخص مريض تجيبه هو مريض جالك قبل كده. هو عارف العيادة وواثق في الدكتور، ومحتاج بس حد يفكره في الوقت المناسب. المشكلة إن أغلب العيادات بتستنى المريض يفتكر لوحده.

## جدول رجوع تقريبي

دي مدد شائعة كبداية. **الدكتور هو اللي يحدد المدة المناسبة لكل مريض**، والجدول ده مجرد قيم افتراضية تعدلها.

| التخصص | الخدمة | الرجوع بعد تقريباً |
|---|---|---|
| أسنان | تنظيف وكشف دوري | ٦ شهور |
| أسنان | متابعة تقويم | كل ٤-٦ أسابيع |
| أسنان | اطمئنان بعد خلع | يوم |
| أطفال | التطعيم الجاي | حسب جدول التطعيمات |
| أطفال | متابعة نمو | كل ٣ شهور في السنين الأولى |
| نسا وتوليد | متابعة حمل | كل ٤ أسابيع (وأقرب في آخر الحمل) |
| باطنة | إعادة كشف | أسبوعين |
| علاج طبيعي | الجلسة الجاية / إعادة تقييم | حسب الخطة / شهر |
| جلدية | متابعة بعد العلاج | شهر |
| عيون | كشف نظر دوري | سنة |
| تغذية | متابعة وزن | أسبوعين |
| تجميل | بوتوكس | ٣-٤ شهور |
| تجميل | جلسات ليزر إزالة الشعر | ٤-٦ أسابيع بين الجلسات |

## نوعين من الرجوع

- **رجوع للعلاج**: المريض محتاج الخدمة تاني (تنظيف أسنان، تطعيم، متابعة حمل، جلسة علاج طبيعي).
- **اطمئنان بعد الإجراء**: رسالة أو مكالمة بعد يوم أو تلاتة من إجراء: "عامل إيه بعد الخلع؟". دي مش بيع، دي اهتمام، وبتفرق جداً في التقييمات والترشيحات.

## إزاي تشتغل عليها كل أسبوع

1. **كل اتنين الصبح** طلّع قائمة المرضى اللي ميعاد رجوعهم جه الأسبوع ده.
2. وزّعها على الاستقبال: كل اسم ليه مهمة (مكالمة أو واتساب).
3. سجّل النتيجة: حجز، مش دلوقتي، مش مهتم. اللي قال "مش دلوقتي" يتأجل شهر.
4. آخر الشهر شوف: كام واحد اتكلم، وكام حجز. ده معدل الرجوع بتاعك.

## رسالة رجوع بسيطة

> أهلاً يا أستاذ أحمد 👋 عدّى ٦ شهور على آخر تنظيف أسنان مع د. هالة. ميعاد الكشف الدوري جه، وعندنا مواعيد الأسبوع ده. تحب نحجزلك؟

قصيرة، باسم الدكتور، فيها سبب واضح، وفيها خطوة واحدة.

## في كي كلينك

في [CRM كي كلينك](/features/crm) بتعمل **قواعد رجوع لكل تخصص** (رجوع للعلاج أو اطمئنان بعد الإجراء)، والنظام بيطلعلك كل أسبوع مين ميعاده جه، وتعمل له مهمة مكالمة أو واتساب. و[الملف الطبي](/features/medical) بيقترح ميعاد الإعادة من نوع الإجراء. الإرسال التلقائي على واتساب جاي قريباً مع [KeChat](/blog/whatsapp-booking-for-clinics).`,
    faq: [
      { q: "مش هيضايق المريض إني أكلمه؟", a: "لو الرسالة في وقتها، باسم الدكتور، ومرة واحدة، أغلب المرضى بيشوفوها اهتمام. اللي قال مش مهتم سجّله وماتكلموش تاني." },
      { q: "مين يحدد مدة الرجوع؟", a: "الدكتور. المدد الافتراضية بداية بس، وكل مريض ممكن يتعدل له الميعاد حسب حالته." },
    ],
  },
  en: {
    title: "Patient recall intervals by specialty: when should you contact a patient again?",
    description: "A practical table of recall intervals for dental, pediatrics, OB/GYN, GP, physiotherapy, dermatology and aesthetics, and how to run a weekly recall list that fills your calendar from existing patients.",
    body: `The cheapest patient you can get is one who has been before. They know the clinic and trust the doctor; they just need a reminder at the right time. The problem is that most clinics wait for patients to remember on their own.

## A rough recall table

These are common starting points. **The doctor decides the right interval for each patient**; treat this table as defaults you adjust.

| Specialty | Service | Back after roughly |
|---|---|---|
| Dental | Cleaning and check-up | 6 months |
| Dental | Orthodontic follow-up | every 4-6 weeks |
| Dental | Check after extraction | 1 day |
| Pediatrics | Next vaccine | per the vaccine schedule |
| Pediatrics | Growth check | every 3 months in the early years |
| OB/GYN | Pregnancy follow-up | every 4 weeks (closer near term) |
| GP | Follow-up visit | 2 weeks |
| Physiotherapy | Next session / re-assessment | per plan / 1 month |
| Dermatology | Follow-up after treatment | 1 month |
| Ophthalmology | Routine eye exam | 1 year |
| Nutrition | Weight follow-up | 2 weeks |
| Aesthetics | Botox | 3-4 months |
| Aesthetics | Laser hair removal | 4-6 weeks between sessions |

## Two kinds of recall

- **Treatment recall**: the patient needs the service again (a dental cleaning, a vaccine, a pregnancy follow-up, a physio session).
- **Aftercare check**: a message or call one to three days after a procedure: "How are you feeling after the extraction?" It isn't selling, it's care, and it makes a big difference to reviews and referrals.

## Running it every week

1. **Every Monday morning** pull the list of patients due back this week.
2. Share it with reception: every name gets a task (call or WhatsApp).
3. Record the outcome: booked, not now, not interested. "Not now" moves a month later.
4. At month end check how many were contacted and how many booked. That's your recall rate.

## A simple recall message

> Hi Ahmed 👋 It's been 6 months since your last dental cleaning with Dr. Hala. Your check-up is due, and we have slots this week. Shall we book you in?

Short, in the doctor's name, with a clear reason and one next step.

## In KeClinic

In [KeClinic's CRM](/en/features/crm) you set **recall rules per specialty** (treatment recall or aftercare), and every week it shows who is due, with a call or WhatsApp task for each. The [medical record](/en/features/medical) suggests the next due date from the type of procedure. Automatic sending on WhatsApp is coming with [KeChat](/en/blog/whatsapp-booking-for-clinics).`,
    faq: [
      { q: "Won't patients find it annoying?", a: "If it's timely, in the doctor's name and sent once, most patients see it as care. Anyone who says they're not interested should be marked and not contacted again." },
      { q: "Who decides the recall interval?", a: "The doctor. Default intervals are only a starting point; each patient's date can be adjusted to their case." },
    ],
  },
};
