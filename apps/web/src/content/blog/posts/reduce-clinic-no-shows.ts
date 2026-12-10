import type { Post } from "../types";

export const post: Post = {
  slug: "reduce-clinic-no-shows",
  category: "clinic-management",
  date: "2026-12-10",
  featured: true,
  ar: {
    title: "إزاي تقلل غياب المرضى عن المواعيد في عيادتك: ٧ خطوات عملية",
    description: "الغياب بيضيع على العيادة آلاف كل شهر. ٧ خطوات عملية لعيادات مصر والسعودية: تأكيد، تذكير، عربون، قائمة انتظار، وقياس نسبة الغياب كل أسبوع.",
    body: `كل ميعاد المريض مبيجيش فيه هو وقت دكتور وجهاز وغرفة اتدفع تمنهم ومرجعوش. لو عيادتك فيها ٤٠٠ ميعاد في الشهر ونسبة الغياب ١٥٪، يبقى ٦٠ ميعاد ضايعين. اضربهم في متوسط قيمة الزيارة وهتعرف الرقم الحقيقي. تقدر تحسبه بنفسك من [الحاسبة في الصفحة الرئيسية](/).

## ١. اعرف نسبتك الأول

مينفعش تحسّن حاجة مش بتقيسها. سجّل كل ميعاد بحالته: مؤكد، وصل، خلص، غياب، اتلغى. وسجّل **سبب** الغياب لما تعرفه (نسي، سفر، ظروف، السعر). بعد شهر هتلاقي إن أغلب الغياب جاي من نوعين أو تلاتة بس.

## ٢. أكّد الحجز في نفس اللحظة

أول رسالة بعد الحجز بتفرق جداً: فيها اسم الدكتور، اليوم والساعة، العنوان ولينك الخريطة، وأي تحضير مطلوب (مثلاً: متجيش صايم، أو متحطيش كريمات قبل الليزر). المريض اللي استلم تأكيد واضح بيحس إن الميعاد "حقيقي".

## ٣. ذكّر مرتين، مش مرة

- **قبلها بيوم**: رسالة فيها زرارين: تأكيد أو تغيير الميعاد.
- **قبلها بساعتين**: رسالة قصيرة بالعنوان.

اللي يدوس "تغيير" ده مش خسارة، ده ميعاد هتعرف تبيعه لحد تاني بدل ما يفضل فاضي. اقرأ [أمثلة رسايل تذكير جاهزة](/blog/whatsapp-reminder-templates-clinics).

## ٤. خد عربون على الخدمات الغالية

جلسات الليزر الكبيرة، الزراعة، والإجراءات اللي بتحجز جهاز لمدة طويلة: عربون بسيط (١٠-٢٠٪) بيقلل الغياب بشكل واضح، وبيتخصم من الفاتورة. وضّح سياسة الإلغاء من الأول: لو اتلغى قبلها بـ٢٤ ساعة العربون بيرجع أو بيتنقل لميعاد تاني.

## ٥. خلي الإلغاء سهل

غريبة بس حقيقية: كل ما الإلغاء أسهل، الغياب بيقل. المريض اللي مش هييجي ومكسوف يتصل هيختفي. لكن لو عنده لينك يلغي منه أو زرار في رسالة، هيلغي وانت تلحق تملى الميعاد.

## ٦. قائمة انتظار للأيام المزحومة

احتفظ بأسماء المرضى اللي عايزين ميعاد أقرب. أول ما ميعاد يتلغى، الاستقبال يكلم أول واحد في القائمة. ميعاد اتلغى واتملى في نفس اليوم = صفر خسارة.

## ٧. راجع الأرقام كل أسبوع

كل أسبوع شوف: نسبة الغياب الكلية، الغياب حسب الدكتور، حسب الخدمة، وحسب مصدر المريض. هتلاقي مثلاً إن مرضى إعلان معين غيابهم أعلى بكتير، وده معناه إن الإعلان بيجيب ناس مش جادة، مش إن الاستقبال مقصر.

## إزاي كي كلينك بيساعدك

في [كي كلينك](/features/calendar) كل ميعاد له حالة وسبب غياب متسجل على ملف المريض، والتقارير بتوريك الغياب حسب الدكتور والخدمة والمصدر. و[صفحة الحجز أونلاين](/features/booking) بتخلي المريض يلغي بنفسه. التذكيرات التلقائية على واتساب جاية قريباً مع [KeChat](https://kechat.online).`,
    faq: [
      { q: "نسبة الغياب الطبيعية في العيادات كام؟", a: "بتختلف حسب التخصص والمدينة ومصدر المرضى. الأهم إنك تقيس نسبتك إنت كل أسبوع وتشوفها بتقل ولا لأ بعد ما تطبق التذكيرات والعربون." },
      { q: "العربون مش هيخلي المرضى يهربوا؟", a: "خليه على الخدمات الغالية أو الطويلة بس، وبمبلغ بسيط بيتخصم من الفاتورة، ووضّح إنه بيرجع لو الإلغاء بدري. أغلب المرضى الجادين بيتقبلوه." },
      { q: "أبعت التذكير إمتى بالظبط؟", a: "قبلها بيوم برسالة فيها تأكيد أو تغيير، وقبلها بساعتين برسالة قصيرة بالعنوان. أكتر من كده بيبقى إزعاج." },
    ],
  },
  en: {
    title: "How to reduce patient no-shows at your clinic: 7 practical steps",
    description: "No-shows cost clinics thousands every month. Seven practical steps for clinics in Egypt and Saudi Arabia: confirm, remind, deposits, a waitlist, and weekly tracking.",
    body: `Every appointment a patient misses is doctor time, a device and a room you paid for and never got back. If your clinic has 400 appointments a month and a 15% no-show rate, that's 60 empty slots. Multiply by your average visit value and you have the real number. Work it out with the [calculator on our home page](/en).

## 1. Know your rate first

You can't improve what you don't measure. Record every appointment with its status: confirmed, arrived, done, no-show, cancelled. Record the **reason** for a no-show when you know it (forgot, travelling, personal, price). After a month you'll see that most no-shows come from two or three causes.

## 2. Confirm the booking straight away

The first message after booking matters: doctor's name, day and time, the address and a map link, and any preparation (don't come fasting, no creams before laser). A patient who received a clear confirmation feels the appointment is real.

## 3. Remind twice, not once

- **The day before**: a message with two buttons, confirm or reschedule.
- **Two hours before**: a short message with the address.

A patient who taps "reschedule" is not a loss; it's a slot you can sell to someone else instead of leaving it empty. See [ready-to-use reminder messages](/en/blog/whatsapp-reminder-templates-clinics).

## 4. Take a deposit on expensive services

Large laser sessions, implants and procedures that hold a device for a long time: a small deposit (10-20%) cuts no-shows noticeably and is deducted from the invoice. Explain the cancellation policy up front: cancel 24 hours ahead and the deposit is refunded or moved.

## 5. Make cancelling easy

Odd but true: the easier it is to cancel, the fewer no-shows you get. A patient who won't come and feels awkward calling will simply disappear. Give them a link or a button and they'll cancel, and you get time to refill the slot.

## 6. Keep a waitlist for busy days

Keep the names of patients who want an earlier slot. When an appointment is cancelled, reception calls the first person on the list. Cancelled and refilled on the same day means zero loss.

## 7. Review the numbers every week

Every week look at: overall no-show rate, by doctor, by service and by patient source. You may find that patients from one ad no-show far more often, which means the ad brings people who aren't serious, not that reception is failing.

## How KeClinic helps

In [KeClinic](/en/features/calendar) every appointment has a status and a no-show reason saved to the patient file, and reports show no-shows by doctor, service and source. The [online booking page](/en/features/booking) lets patients cancel on their own. Automatic WhatsApp reminders are coming soon with [KeChat](https://kechat.online).`,
    faq: [
      { q: "What is a normal no-show rate for clinics?", a: "It varies by specialty, city and patient source. What matters is measuring your own rate every week and checking that it falls once reminders and deposits are in place." },
      { q: "Won't a deposit scare patients away?", a: "Keep it to expensive or long services, make it small and deducted from the invoice, and say it's refunded for early cancellations. Most serious patients accept it." },
      { q: "When exactly should reminders go out?", a: "The day before with confirm or reschedule buttons, and two hours before with a short message and the address. More than that becomes noise." },
    ],
  },
};
