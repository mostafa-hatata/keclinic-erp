import type { Post } from "../types";

export const post: Post = {
  slug: "clinic-daily-cash-closing",
  category: "clinic-management",
  date: "2026-12-10",
  ar: {
    title: "قفل الخزنة اليومي في العيادة: إزاي تعرف العجز ومين المسؤول",
    description: "خطوات قفل خزنة العيادة كل يوم: رصيد افتتاح، تسجيل كل دفعة ومصروف، عدّ الدرج، وتسجيل الفرق باسم المسؤول. مع جدول جاهز وأخطاء شائعة.",
    body: `"الخزنة ناقصة ٣٠٠ جنيه ومحدش عارف ليه" جملة بتتقال في عيادات كتير آخر اليوم. المشكلة غالباً مش سرقة، المشكلة إن مفيش طريقة واضحة للقفل. دي الطريقة اللي بتشتغل.

## الفكرة ببساطة

الخزنة = **رصيد الافتتاح + الكاش اللي دخل − المصروفات اللي اتصرفت كاش**. ده "المفروض يكون في الدرج". آخر الوردية تعد الدرج فعلاً، والفرق بين الرقمين هو العجز أو الزيادة.

| البند | المبلغ |
|---|---|
| رصيد افتتاح | ٥٠٠ |
| كاش داخل من الفواتير | ١٢٬٨٠٠ |
| مصروفات كاش | −٦٥٠ |
| **المفروض في الدرج** | **١٢٬٦٥٠** |
| المعدود فعلاً | ١٢٬٦٠٠ |
| **الفرق** | **−٥٠ (عجز)** |

## ٥ قواعد بتخلي القفل مظبوط

1. **وردية ليها صاحب**: كل وردية بتتفتح باسم موظف استقبال واحد، وهو المسؤول عن الدرج لحد ما يقفل.
2. **كل جنيه يتسجل لحظتها**: مفيش "هسجلها بعدين". الدفعة تتسجل على الفاتورة بطريقة الدفع بتاعتها.
3. **الكاش لوحده والباقي لوحده**: فيزا وإنستاباي والمحافظ مبيدخلوش الدرج. سجلهم بطريقتهم عشان متحسبهمش كاش بالغلط.
4. **المصروف بإيصال وتصنيف**: بنزين، ضيافة، صيانة. أي مصروف من غير تصنيف هيبوظ تقرير الربح.
5. **الفرق يتسجل حتى لو صغير**: ٥٠ جنيه كل يوم = ١٥٠٠ في الشهر. المهم إن العجز يتسجل باسم اللي قفل.

## أخطاء شائعة

- دفع جزئي اتسجل على إنه دفع كامل، فالمريض يبان مدفوع وهو عليه فلوس.
- مرتجع اتدفع للمريض من الدرج ومتسجلش.
- وردية الصبح سلّمت لوردية بالليل من غير ما تقفل، فمحدش عارف العجز حصل إمتى.
- الدكتور أخد سلفة من الدرج "وهيرجعها".

## إزاي تعمله في كي كلينك

في [خزنة كي كلينك](/features#cash) بتفتح الوردية برصيد، وكل دفعة كاش من الفواتير ومصروف بيتسجل عليها أوتوماتيك. وقت القفل تكتب المعدود، والنظام بيحسب الفرق ويسجله باسم اللي قفل، مع ملخص التحصيل حسب كل طريقة دفع. وكل ده بيوصل لـ[تقرير صافي الربح](/blog/clinic-net-profit-calculation).`,
    faq: [
      { q: "لازم أقفل الخزنة كل يوم؟", a: "أيوه، أو مع كل تغيير وردية. كل ما الفترة أقصر، كل ما سهل تعرف العجز جه منين." },
      { q: "أعمل إيه لو فيه زيادة في الدرج؟", a: "سجلها زي العجز بالظبط. الزيادة غالباً معناها دفعة اتحصلت ومتسجلتش على فاتورة، وده معناه إن فيه مريض باين عليه فلوس وهو دافع." },
    ],
  },
  en: {
    title: "Daily cash closing at a clinic: how to find shortages and who is responsible",
    description: "Steps to close the clinic cash drawer every day: opening float, record every payment and expense, count the drawer, log the difference against a name. With a ready table.",
    body: `"The drawer is 300 short and nobody knows why" is something many clinics hear at the end of the day. Usually it isn't theft; it's that there's no clear way to close. Here's the method that works.

## The idea, simply

Expected cash = **opening float + cash received − expenses paid in cash**. That's what "should be in the drawer". At the end of the shift you count the drawer, and the difference between the two is the shortage or overage.

| Line | Amount |
|---|---|
| Opening float | 500 |
| Cash from invoices | 12,800 |
| Cash expenses | −650 |
| **Expected in drawer** | **12,650** |
| Actually counted | 12,600 |
| **Difference** | **−50 (short)** |

## 5 rules that keep closing accurate

1. **Each shift has an owner**: a shift is opened in one receptionist's name, and they are responsible for the drawer until they close it.
2. **Record every payment immediately**: no "I'll add it later". The payment goes on the invoice with its method.
3. **Cash apart from everything else**: card, InstaPay and wallets never enter the drawer. Record them by method so they aren't counted as cash by mistake.
4. **Expenses with a receipt and a category**: fuel, hospitality, maintenance. An uncategorised expense spoils your profit report.
5. **Record the difference even when small**: 50 a day is 1,500 a month. What matters is that the shortage is logged against whoever closed.

## Common mistakes

- A partial payment recorded as full, so the patient looks paid while still owing.
- A refund paid from the drawer and never recorded.
- The morning shift handing over to the evening shift without closing, so nobody knows when the shortage happened.
- A doctor taking an advance from the drawer "to return later".

## How to do it in KeClinic

In the [KeClinic cash drawer](/en/features#cash) you open the shift with a float, and every cash payment from invoices and every expense is recorded against it automatically. At closing you enter the counted amount; KeClinic calculates the difference, logs it against whoever closed, and summarises collections by payment method. It all flows into your [net profit report](/en/blog/clinic-net-profit-calculation).`,
    faq: [
      { q: "Do I really need to close every day?", a: "Yes, or at every shift change. The shorter the period, the easier it is to find where a shortage came from." },
      { q: "What if there's extra cash in the drawer?", a: "Record it exactly like a shortage. An overage usually means a payment was collected but never put on an invoice, so a patient appears to owe money they already paid." },
    ],
  },
};
