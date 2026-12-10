import type { Post } from "../types";

export const post: Post = {
  slug: "clinic-front-desk-checklist",
  category: "clinic-management",
  date: "2026-12-10",
  ar: {
    title: "روتين الاستقبال اليومي في العيادة: تشيك ليست من الفتح للقفل",
    description: "تشيك ليست يومية لموظف الاستقبال في العيادة: قبل الفتح، وصول المرضى، الطابور، الكشف بدون ميعاد، التحصيل، المتابعات وقفل الخزنة. اطبعها وعلقها.",
    body: `الاستقبال هو أول وآخر حاجة المريض بيشوفها في العيادة. يوم استقبال منظم = مرضى مبسوطين، فلوس متسجلة، ودكتور مش مستني. دي تشيك ليست تطبعها وتعلقها جنب الكمبيوتر.

## قبل الفتح (١٥ دقيقة)

- افتح الوردية بالرصيد اللي في الدرج.
- راجع مواعيد النهارده: مين مؤكد ومين لسه.
- كلّم أو ابعت لغير المؤكدين.
- شوف الأجهزة والغرف المحجوزة: فيه جهاز في صيانة؟
- اتأكد إن الخامات الأساسية موجودة (جل، قفازات، خامات اليوم).

## مع كل مريض بيوصل

1. **سجّل الوصول** فوراً وادّيله رقم في الطابور.
2. اتأكد من بياناته: موبايل صح؟ **جه منين أول مرة؟**
3. لو عليه رصيد قديم، فكّره بلطف قبل الكشف مش بعده.
4. لو عنده باكدج، قوله فاضله كام جلسة.

## المريض اللي من غير ميعاد

- شوف أقرب وقت فاضي عند دكتور مناسب، وما تحطوش فوق ميعاد محجوز.
- سجّله كـ walk-in عشان تعرف بعدين نسبتهم.

## الطابور وشاشة الانتظار

- نادي بالرقم مش بالاسم (خصوصية المريض).
- لو الدكتور متأخر، قول للمنتظرين الوقت التقريبي. الانتظار المعروف أسهل من المجهول.

## بعد الكشف

- اعمل الفاتورة على طول: الخدمة، الخامات، خصم الباكدج.
- سجّل الدفعة بطريقتها (كاش، فيزا، إنستاباي، محفظة). الدفع الجزئي يتسجل جزئي.
- احجز الميعاد الجاي قبل ما المريض يمشي لو محتاج متابعة.

## آخر اليوم

- سجّل الغياب وسببه لكل ميعاد مجاش.
- خلّص مهام المتابعة: مكالمات رجوع المرضى، اطمئنان بعد الإجراءات.
- اقفل الخزنة: عدّ الدرج وسجّل الفرق. شوف [إزاي تقفل الخزنة صح](/blog/clinic-daily-cash-closing).

## في كي كلينك

[شاشة الاستقبال في كي كلينك](/features/reception) بتجمع كل ده: مواعيد النهارده، تسجيل الوصول برقم، walk-in، حجز سريع وتحصيل، و[شاشة انتظار للتليفزيون](/features/reception) بتنادي الرقم. والمتابعات اليومية بتطلعلك من [CRM](/features/crm).`,
    faq: [
      { q: "أنادي المريض باسمه ولا برقم؟", a: "الرقم أفضل في الصالة عشان خصوصية المرضى، خصوصاً في التجميل والنساء والنفسي." },
      { q: "إمتى أحجز الميعاد الجاي؟", a: "قبل ما المريض يمشي من العيادة. نسبة اللي بيرجعوا بتزيد جداً لما الميعاد الجاي يتحجز في نفس الزيارة." },
    ],
  },
  en: {
    title: "The clinic front desk routine: a daily checklist from opening to closing",
    description: "A daily checklist for clinic receptionists: before opening, patient arrivals, the queue, walk-ins, payments, follow-ups and closing the cash drawer. Print it and pin it up.",
    body: `Reception is the first and last thing a patient sees. An organised front desk means happy patients, recorded payments and a doctor who isn't kept waiting. Here's a checklist to print and pin next to the computer.

## Before opening (15 minutes)

- Open the shift with the float in the drawer.
- Review today's appointments: who's confirmed and who isn't.
- Call or message anyone unconfirmed.
- Check booked devices and rooms: is anything in maintenance?
- Make sure the basics are in stock (gel, gloves, today's consumables).

## As each patient arrives

1. **Check them in** straight away and give a queue number.
2. Confirm their details: is the phone right? **Where did they first hear of us?**
3. If they have an old balance, mention it gently before the visit, not after.
4. If they have a package, tell them how many sessions are left.

## Walk-in patients

- Find the nearest free slot with a suitable doctor; never squeeze them over a booked appointment.
- Record them as a walk-in so you can see the share later.

## The queue and the waiting-room screen

- Call by number, not name (patient privacy).
- If the doctor is running late, tell waiting patients roughly how long. A known wait is easier than an unknown one.

## After the visit

- Invoice immediately: the service, consumables, package deduction.
- Record payment by method (cash, card, InstaPay, wallet). A partial payment is recorded as partial.
- Book the next appointment before the patient leaves if a follow-up is needed.

## End of day

- Record no-shows and the reason for each.
- Finish follow-up tasks: recall calls and aftercare checks.
- Close the drawer: count it and record the difference. See [how to close the cash drawer properly](/en/blog/clinic-daily-cash-closing).

## In KeClinic

The [KeClinic front desk screen](/en/features/reception) brings it all together: today's appointments, check-in with a number, walk-ins, quick booking and payment, plus a [waiting-room TV display](/en/features/reception) that calls the next number. Daily follow-ups come from the [CRM](/en/features/crm).`,
    faq: [
      { q: "Should I call patients by name or number?", a: "A number is better in the waiting room for privacy, especially in aesthetics, gynaecology and psychology." },
      { q: "When should the next appointment be booked?", a: "Before the patient leaves. Return rates rise sharply when the next visit is booked during the current one." },
    ],
  },
};
