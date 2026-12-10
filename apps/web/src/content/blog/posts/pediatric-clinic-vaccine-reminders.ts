import type { Post } from "../types";

export const post: Post = {
  slug: "pediatric-clinic-vaccine-reminders",
  category: "clinic-management",
  date: "2026-12-10",
  ar: {
    title: "عيادة الأطفال: إزاي متفوّتش ميعاد تطعيم ولا متابعة نمو",
    description: "نظام بسيط لعيادات الأطفال: قايمة التطعيمات اللي ميعادها جه كل أسبوع، تذكير ولي الأمر، مخزون التطعيمات بالصلاحية، وطابور مريح وقت الذروة.",
    body: `عيادة الأطفال مختلفة عن أي عيادة تانية: المريض مش هو اللي بيحجز، ولي الأمر هو اللي بيفتكر (أو مبيفتكرش)، والزيارات بتتكرر بانتظام في السنين الأولى. لو العيادة معتمدة على ذاكرة الأهل، جرعات بتتأخر ومتابعات بتضيع.

## ١. خلي "الجاي" متسجل مع كل زيارة

أهم عادة: قبل ما الطفل يخرج، الزيارة الجاية تتسجل. مش لازم ميعاد محدد، كفاية "تطعيم بعد شهرين" أو "متابعة نمو بعد ٣ شهور". الدكتور بيحدد المدة حسب سن الطفل وجدول التطعيمات المعتمد من وزارة الصحة في بلدك، والنظام بيفتكر.

## ٢. قايمة أسبوعية بمين ميعاده جه

كل يوم سبت (أو أول يوم شغل) اطلع قايمة بالأطفال اللي التطعيم أو المتابعة بتاعتهم الأسبوع ده، والاستقبال يكلم ولي الأمر أو يبعتله رسالة:

> أهلاً 👋 ميعاد التطعيم الجاي لـ يوسف الأسبوع ده مع د. كريم. تحبوا نحجزلكم يوم إيه؟

اللي مردش يتأجل يومين ويتكلم تاني مرة واحدة بس.

## ٣. مخزون التطعيمات بالصلاحية

التطعيمات غالية وليها صلاحية وبتتحفظ في تلاجة (سلسلة التبريد من ٢ لـ ٨ درجات). اللي بيضيّع فلوس عيادات الأطفال:

- جرعات بتنتهي صلاحيتها في التلاجة من غير ما حد ياخد باله.
- تطعيم بيخلص يوم ما ٥ أطفال جايين عليه.

الحل: كل تطعيم في المخزون بالكمية ورقم التشغيلة وتاريخ الصلاحية، وتنبيه لما الكمية تقل عن حد معين أو الصلاحية تقرب. وقارن قايمة الأسبوع الجاي بالمخزون قبلها بيومين.

## ٤. الطابور وقت الذروة

عيادات الأطفال بتزحم بعد المدارس. طابور بأرقام وتسجيل وصول بيخلي الأهل عارفين دورهم، والكشف من غير ميعاد يدخل في نفس الكالندر من غير ما يلخبط المواعيد.

## ٥. الملف الطبي

الوزن والطول والحرارة في كل زيارة، والحساسية والأدوية قدام الدكتور قبل ما يكشف. ده بيوفر وقت وبيمنع أخطاء.

## في كي كلينك

لما تختار تخصص [الأطفال](/specialties/pediatrics) وقت التسجيل، بيتحملك كشف الأطفال والتطعيم، وقاعدتين في [الـ CRM](/features/crm): التطعيم الجاي ومتابعة النمو. [المخزون](/features/inventory) بينبهك بالصلاحية والكمية، و[الاستقبال](/features/reception) فيه طابور بأرقام. الملف الطبي فيه العلامات الحيوية (وزن وطول وحرارة). والتذكير التلقائي على واتساب جاي قريباً مع KeChat، ولحد ما يخلص بتبعت من زرار الواتساب على ملف المريض.`,
    faq: [
      { q: "مين يحدد ميعاد التطعيم الجاي؟", a: "الدكتور، حسب سن الطفل وجدول التطعيمات المعتمد من وزارة الصحة. النظام بس بيفتكر الميعاد ويطلعهولك في القايمة." },
      { q: "أعمل إيه مع التطعيمات اللي صلاحيتها قربت؟", a: "اعرفها بدري من تنبيه الصلاحية، واديها أولوية في الحجوزات الجاية، ولو ينفع رجّعها للمورد حسب اتفاقك معاه." },
    ],
  },
  en: {
    title: "Pediatric clinics: never miss a vaccine or growth check",
    description: "A simple system for children's clinics: a weekly list of who is due, reminding parents, vaccine stock with expiry, and a calm queue at peak times.",
    body: `A pediatric clinic is different: the patient doesn't book, the parent remembers (or doesn't), and visits repeat regularly in the early years. If the clinic relies on parents' memory, doses slip and check-ups get lost.

## 1. Record what's next at every visit

The key habit: before the child leaves, the next visit is recorded. It doesn't need a time, just "vaccine in 2 months" or "growth check in 3 months". The doctor sets the interval from the child's age and the national schedule from your Ministry of Health; the system remembers.

## 2. A weekly list of who is due

Every Saturday (or your first working day) pull the list of children due for a vaccine or check-up that week, and reception calls or messages the parent:

> Hi 👋 Youssef's next vaccine is due this week with Dr Karim. Which day suits you?

No reply? Try once more two days later, and only once.

## 3. Vaccine stock with expiry

Vaccines are expensive, expire, and live in a fridge (the 2-8°C cold chain). What costs pediatric clinics money:

- Doses expiring in the fridge without anyone noticing.
- A vaccine running out on the day five children are booked for it.

The fix: every vaccine in stock with quantity, batch and expiry, and an alert when stock falls below a minimum or expiry approaches. Compare next week's list with stock two days ahead.

## 4. The queue at peak time

Children's clinics fill up after school. A numbered queue and check-in tell parents where they stand, and walk-ins go into the same calendar without wrecking appointments.

## 5. The medical record

Weight, height and temperature every visit, with allergies and medication in front of the doctor before the examination. It saves time and prevents mistakes.

## In KeClinic

Pick [pediatrics](/en/specialties/pediatrics) at sign-up and you get pediatric consultation and vaccination services, plus two rules in the [CRM](/en/features/crm): next vaccine and growth check. [Stock](/en/features/inventory) warns on expiry and quantity, and the [front desk](/en/features/reception) has a numbered queue. The medical record holds vitals (weight, height, temperature). Automatic WhatsApp reminders are coming with KeChat; until then you send from the WhatsApp button on the patient file.`,
    faq: [
      { q: "Who decides when the next vaccine is due?", a: "The doctor, from the child's age and the national schedule. The system only remembers the date and puts it on the list." },
      { q: "What about vaccines close to expiry?", a: "Spot them early through the expiry alert, prioritise them in upcoming bookings, and return them to the supplier if your agreement allows." },
    ],
  },
};
