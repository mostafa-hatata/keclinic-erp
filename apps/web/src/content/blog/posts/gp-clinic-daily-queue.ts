import type { Post } from "../types";

export const post: Post = {
  slug: "gp-clinic-daily-queue",
  category: "clinic-management",
  date: "2026-12-10",
  ar: {
    title: "عيادة الباطنة: إدارة طابور اليوم والإعادات من غير زحمة",
    description: "عيادات الباطنة والممارس العام بتشتغل بطابور كبير ومواعيد وكشف من غير ميعاد. إزاي تنظم الطابور، والإعادة، والأمراض المزمنة، والروشتة في يوم واحد.",
    body: `عيادة الباطنة أو الممارس العام فيها عدد زيارات كبير ووقت كشف قصير: ١٠ لـ ١٥ دقيقة. وجزء كبير من المرضى إعادة، وجزء تاني جاي من غير ميعاد. لو الطابور مش منظم، الاستقبال بيقضي اليوم كله يرد على "لسه كتير؟".

## ١. طابور بأرقام وشاشة انتظار

تسجيل الوصول بيدي المريض رقم، والشاشة بتعرض الدور. المريض عارف هو فين، والاستقبال مش بيتسأل كل دقيقة. والكشف من غير ميعاد بياخد رقم في نفس الطابور.

## ٢. الإعادة خدمة لوحدها

الإعادة (غالباً خلال أسبوعين) ليها مدة وسعر غير الكشف. لما تبقى خدمة لوحدها، الفاتورة بتطلع صح، والتقارير بتوريك نسبة الإعادات.

## ٣. ملخص المريض في ثواني

المريض المزمن (سكر، ضغط، قلب) بييجي كل شهر أو اتنين. قبل ما يدخل: آخر قياس ضغط وسكر، الأدوية الحالية، الحساسية، وآخر تشخيص. ده بيوفر دقايق في كل كشف.

## ٤. العلامات الحيوية

الضغط والسكر والوزن والحرارة والنبض والأكسجين تتسجل في كل زيارة، والدكتور يشوف التغيير من زيارة للتانية.

## ٥. الإعادة اللي متجتش

كل أسبوع: مين كان المفروض يرجع إعادة ومرجعش؟ ده مهم خصوصاً للمرضى المزمنين اللي ممكن يكونوا وقفوا العلاج.

## في كي كلينك

لما تختار [الباطنة والممارس العام](/specialties/general)، بيتحملك كشف وإعادة كشف، وقاعدة إعادة بعد ١٤ يوم في [الـ CRM](/features/crm). [الاستقبال](/features/reception) فيه طابور بأرقام وشاشة انتظار وكشف من غير ميعاد، و[الملف الطبي](/features/medical) فيه العلامات الحيوية والروشتات والأمراض المزمنة وملخص قبل الكشف. ولو عايز، [المساعد الذكي](/features/ai) بيلخص التاريخ المرضي في ثواني.`,
    faq: [
      { q: "الكشف من غير ميعاد بيلخبط المواعيد؟", a: "لأ، بياخد رقم في نفس الطابور وبيظهر في الكالندر، والدكتور شايف الاتنين." },
      { q: "إيه العلامات الحيوية اللي بتتسجل؟", a: "الضغط والنبض والحرارة والوزن والطول والأكسجين والسكر." },
    ],
  },
  en: {
    title: "GP clinics: running the daily queue and follow-ups without the crush",
    description: "GP and internal medicine clinics run on a long queue of appointments and walk-ins. How to organise the queue, follow-up visits, chronic patients and prescriptions in one day.",
    body: `A GP or internal medicine clinic has many visits and short consultations: 10 to 15 minutes. Many patients are follow-ups and others walk in. Without an organised queue, reception spends the day answering "how much longer?".

## 1. A numbered queue and a waiting screen

Check-in gives the patient a number and the screen shows whose turn it is. Patients know where they stand, and reception isn't asked every minute. Walk-ins take a number in the same queue.

## 2. Follow-ups as their own service

A follow-up visit (often within two weeks) has a different duration and price from a consultation. As its own service the invoice comes out right, and reports show your follow-up share.

## 3. The patient brief in seconds

Chronic patients (diabetes, hypertension, heart disease) come every month or two. Before they walk in: the last blood pressure and sugar, current medication, allergies and last diagnosis. Minutes saved per visit.

## 4. Vitals

Blood pressure, sugar, weight, temperature, pulse and oxygen are recorded every visit, and the doctor sees the change between visits.

## 5. The follow-up that never came

Every week: who was due back and didn't come? It matters most for chronic patients who may have stopped their treatment.

## In KeClinic

Pick [general practice](/en/specialties/general) and you get consultation and follow-up services, plus a follow-up-after-14-days rule in the [CRM](/en/features/crm). The [front desk](/en/features/reception) has a numbered queue, a waiting screen and walk-ins, and the [medical record](/en/features/medical) holds vitals, prescriptions, chronic conditions and a pre-visit brief. If you like, the [AI assistant](/en/features/ai) summarises the history in seconds.`,
    faq: [
      { q: "Do walk-ins mess up appointments?", a: "No. They take a number in the same queue and appear on the calendar, and the doctor sees both." },
      { q: "Which vitals are recorded?", a: "Blood pressure, pulse, temperature, weight, height, oxygen saturation and sugar." },
    ],
  },
};
