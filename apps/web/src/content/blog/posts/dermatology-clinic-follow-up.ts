import type { Post } from "../types";

export const post: Post = {
  slug: "dermatology-clinic-follow-up",
  category: "clinic-management",
  date: "2026-12-10",
  ar: {
    title: "عيادة الجلدية: إزاي المريض يكمّل علاجه ويرجع للمتابعة",
    description: "علاج الجلدية بياخد أسابيع، وأغلب المرضى مبيرجعوش للمتابعة. خطوات عملية: ميعاد المتابعة قبل الخروج، صور قبل وبعد، ملخص قبل الكشف، وقايمة أسبوعية.",
    body: `أغلب علاجات الجلدية مش بتخلص في زيارة: حب الشباب، الإكزيما، الصدفية، التصبغات. الدكتور بيكتب علاج ويقول "تعالى بعد شهر". ونسبة كبيرة من المرضى مبترجعش، إما لأنهم اتحسنوا شوية، أو لأنهم نسيوا، أو لأنهم مش شايفين فرق.

## ١. المتابعة تتسجل قبل ما المريض يخرج

بدل "تعالى بعد شهر"، الاستقبال يسجل المتابعة على ملف المريض قبل ما يمشي. ولو مش عايز يحجز ميعاد دلوقتي، يتسجل إن المتابعة مستحقة بعد ٣٠ يوم.

## ٢. صور قبل وبعد بتقنع المريض يكمّل

أقوى سبب يخلي مريض الجلدية يكمّل إنه **يشوف الفرق**. صورة في أول زيارة وصورة في كل متابعة، بنفس الزاوية والإضاءة. الصور تتحفظ على ملف المريض جوه النظام، مش على موبايل الدكتور، والفريق الطبي بس يشوفها.

## ٣. ملخص قبل الكشف

قبل ما المريض يدخل: التشخيص الأخير، العلاج اللي اتكتب، الإجراء اللي اتعمل (كي، تبريد، تقشير) والحساسية. الدكتور مش محتاج يقلب في ورق.

## ٤. الإجراءات بسجلها

الكي والتبريد والتقشير والحقن ليها سجل: المنطقة، المنتج، والملاحظات. ده بيفرق جداً لو المريض رجع بعد شهور، أو اتعالج مع دكتور تاني في نفس العيادة.

## ٥. قايمة المتابعات كل أسبوع

كل أسبوع اطلع قايمة بالمرضى اللي متابعتهم جت ومحجزوش:

> أهلاً يا أستاذة ريم، د. كريم حابب يطمن على نتيجة العلاج بعد شهر. نحجزلك متابعة الأسبوع ده؟

## في كي كلينك

لما تختار [الجلدية](/specialties/dermatology)، بيتحملك كشف جلدية ومتابعة وكي/تبريد، وقاعدة متابعة بعد ٣٠ يوم في [الـ CRM](/features/crm). [الملف الطبي](/features/medical) فيه سجل إجراءات بالمنطقة والمنتج، وصور قبل وبعد للفريق الطبي بس، وملخص قبل الكشف.`,
    faq: [
      { q: "الصور بتتحفظ فين؟", a: "على ملف المريض جوه النظام، وبتدخل في النسخة الاحتياطية اليومية، والفريق الطبي بس يشوفها." },
      { q: "ينفع أغير مدة المتابعة؟", a: "أيوه، الـ٣٠ يوم قيمة افتراضية، والدكتور يحدد المدة المناسبة لكل حالة." },
    ],
  },
  en: {
    title: "Dermatology clinics: getting patients to finish treatment and come back",
    description: "Skin treatments take weeks and most patients skip the follow-up. Practical steps: book the follow-up before they leave, before/after photos, a pre-visit brief and a weekly list.",
    body: `Most dermatology treatments don't finish in one visit: acne, eczema, psoriasis, pigmentation. The doctor prescribes and says "come back in a month", and many patients don't, because they feel a bit better, forget, or don't see a difference.

## 1. Record the follow-up before the patient leaves

Instead of "come back in a month", reception records the follow-up on the patient file before they leave. If they won't book a time now, it's marked as due in 30 days.

## 2. Before/after photos keep patients going

The strongest reason a dermatology patient continues is **seeing the difference**. A photo at the first visit and at each follow-up, same angle and light. Photos live on the patient file in the system, not on the doctor's phone, and only clinical staff can see them.

## 3. A brief before the visit

Before the patient walks in: the last diagnosis, the prescribed treatment, any procedure done (cautery, cryotherapy, peel) and allergies. No digging through paper.

## 4. Procedures with their log

Cautery, cryotherapy, peels and injections get a log: area, product and notes. It matters when the patient returns months later, or sees another doctor in the same clinic.

## 5. The weekly follow-up list

Every week pull the patients whose follow-up is due and who haven't booked:

> Hi Reem, Dr Karim would like to check how the treatment is going after a month. Shall we book your follow-up this week?

## In KeClinic

Pick [dermatology](/en/specialties/dermatology) and you get consultation, follow-up and cautery/cryotherapy services, plus a 30-day follow-up rule in the [CRM](/en/features/crm). The [medical record](/en/features/medical) has a procedure log with area and product, before/after photos for clinical staff only, and a pre-visit brief.`,
    faq: [
      { q: "Where are photos stored?", a: "On the patient file in the system, included in the daily backup, visible to clinical staff only." },
      { q: "Can I change the follow-up interval?", a: "Yes. 30 days is a default; the doctor sets the right interval for each case." },
    ],
  },
};
