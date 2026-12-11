import type { Post } from "../types";

export const post: Post = {
  slug: "eye-clinic-patient-flow",
  category: "clinic-management",
  date: "2026-12-10",
  ar: {
    title: "عيادة العيون: تقليل وقت الانتظار بين القياس والكشف",
    description: "زيارة العيون فيها أكتر من محطة: قياس نظر ثم كشف. إزاي تنظم غرفة القياس في الكالندر، والطابور، والحجز أونلاين، وتفكر المرضى بالكشف السنوي.",
    body: `زيارة عيادة العيون غالباً بتعدي على محطتين: **غرفة القياس** (قياس النظر والضغط وغيره) وبعدين **الدكتور**. لو المحطتين مش متنظمين مع بعض، المريض بيقعد ساعة في الانتظار، والدكتور ساعات بيبقى فاضي وغرفة القياس زحمة.

## ١. غرفة القياس ليها عمود في الكالندر

غرفة القياس أو الجهاز مورد زي الدكتور بالظبط. لما تبقى ليها عمود في الكالندر، الخدمة (مثلاً "كشف + قياس نظر") بتحجز الغرفة والدكتور، والنظام بيرفض أي حجز يتعارض. كده انت شايف فين عنق الزجاجة الحقيقي.

## ٢. الطابور بأرقام

تسجيل وصول وأرقام بيخلي المريض عارف دوره، والاستقبال يعرف مين في القياس ومين مستني الدكتور. وكشف من غير ميعاد بيدخل في نفس الكالندر.

## ٣. الحجز أونلاين في الأوقات الفاضية بس

لما المريض يحجز أونلاين، النظام بيعرض الأوقات اللي فيها الدكتور والغرفة فاضيين فعلاً، حسب مواعيد شغل الدكتور. ده بيقلل التليفونات على الاستقبال.

## ٤. الكشف الدوري

مرضى النظارات والأمراض المزمنة في العين محتاجين كشف دوري. قاعدة "كشف سنوي" بتطلعلك كل شهر مين ميعاده جه، والاستقبال يكلمهم.

## ٥. الملف الطبي

التشخيص والروشتة وملاحظات الكشف على ملف المريض، والتقارير والصور مرفقة. أي دكتور في العيادة يفتح الملف يلاقي التاريخ كله.

## في كي كلينك

لما تختار [العيون](/specialties/ophthalmology)، بيتحملك كشف عيون وقياس نظر، وقاعدة الكشف السنوي في [الـ CRM](/features/crm). [الكالندر](/features/calendar) بيحجز الدكتور والغرفة مع بعض، و[الاستقبال](/features/reception) فيه طابور بأرقام، و[الحجز أونلاين](/features/booking) بيعرض الأوقات الفاضية بس.`,
    faq: [
      { q: "ينفع القياس يبقى خدمة لوحده؟", a: "أيوه، قياس النظر خدمة جاهزة بمدتها وسعرها، وتقدر تعمل خدمة تجمع الكشف والقياس." },
      { q: "الحجز أونلاين ممكن يحجز وقت الدكتور مشغول فيه؟", a: "لأ، بيعرض بس الأوقات اللي في مواعيد شغل الدكتور ومفيهاش حجز تاني." },
    ],
  },
  en: {
    title: "Eye clinics: cutting the wait between refraction and the doctor",
    description: "An eye visit has more than one stop: refraction, then the doctor. How to put the refraction room on the calendar, run the queue, take online bookings and recall annual checks.",
    body: `An eye clinic visit usually has two stops: **the refraction room** (vision, pressure and so on) and then **the doctor**. When the two aren't coordinated, patients wait an hour while the doctor sits idle and the refraction room is packed.

## 1. The refraction room gets a calendar column

The refraction room or device is a resource just like a doctor. With its own column, a service (say "exam + refraction") books both room and doctor, and clashes are refused. You also see where the real bottleneck is.

## 2. A numbered queue

Check-in and queue numbers tell patients where they stand, and reception knows who is in refraction and who is waiting for the doctor. Walk-ins go into the same calendar.

## 3. Online booking only in free slots

When patients book online, they only see times when the doctor and room are actually free, within the doctor's working hours. Fewer calls to reception.

## 4. Routine checks

Glasses wearers and patients with chronic eye conditions need routine exams. An "annual exam" rule shows each month who is due, and reception calls them.

## 5. The medical record

Diagnosis, prescription and exam notes on the patient file, with reports and images attached. Any doctor in the clinic opens the file and sees the full history.

## In KeClinic

Pick [ophthalmology](/en/specialties/ophthalmology) and you get eye examination and refraction services, plus the annual exam rule in the [CRM](/en/features/crm). The [calendar](/en/features/calendar) books doctor and room together, the [front desk](/en/features/reception) has a numbered queue, and [online booking](/en/features/booking) shows free slots only.`,
    faq: [
      { q: "Can refraction be its own service?", a: "Yes. Refraction is a ready service with its duration and price, and you can create a combined exam-and-refraction service." },
      { q: "Can online booking take a slot when the doctor is busy?", a: "No. It only shows times within the doctor's working hours with no other booking." },
    ],
  },
};
