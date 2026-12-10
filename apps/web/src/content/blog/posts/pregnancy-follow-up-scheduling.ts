import type { Post } from "../types";

export const post: Post = {
  slug: "pregnancy-follow-up-scheduling",
  category: "clinic-management",
  date: "2026-12-10",
  ar: {
    title: "عيادة النسا والتوليد: تنظيم متابعة الحمل والسونار من غير زحمة",
    description: "إزاي عيادة النسا تنظم زيارات متابعة الحمل وغرفة السونار، وتفكر الحامل بميعادها، وتحافظ على خصوصية الملف، من غير ما الاستقبال يغرق.",
    body: `متابعة الحمل من أكتر الزيارات انتظاماً في أي عيادة: نفس المريضة بترجع كل كام أسبوع لشهور. ودي فرصة لعيادة منظمة، ومشكلة لعيادة معتمدة على الكشكول.

## كام زيارة؟

منظمة الصحة العالمية بتوصي بـ **٨ زيارات على الأقل** طول الحمل، والدكتور هو اللي يحدد المواعيد حسب حالة كل مريضة. نمط شائع: كل ٤ أسابيع في الأول، وبعدين أقرب في آخر الحمل. المهم إن الزيارة الجاية تتسجل قبل ما المريضة تخرج.

## السونار: الدكتور والغرفة مع بعض

أكبر سبب للزحمة إن السونار بيتحجز كأنه وقت الدكتور بس. لو عندك جهاز واحد ودكتورين، لازم الجهاز يبقى ليه "عمود" في الكالندر زي الدكتور، والخدمة (متابعة حمل بسونار) تحجز الاتنين مع بعض. كده مستحيل حجزين يقعوا على نفس الجهاز.

## تذكير بالميعاد

كل أسبوع اطلع قايمة بالمريضات اللي ميعاد متابعتهن جه، وابعت رسالة قصيرة:

> أهلاً منى 🤍 ميعاد متابعة الحمل الشهرية جه مع د. هالة. نحجزلك الأسبوع ده؟

ولو المريضة فوّتت الميعاد بأسبوع، دي أولوية في المكالمات.

## الخصوصية

ملف النسا والتوليد من أكتر الملفات حساسية. القاعدة: **الاستقبال يشوف المواعيد والفواتير، والفريق الطبي بس يشوف الملف والصور**، وأي تعديل يتسجل باسم اللي عمله.

## الفواتير

متابعة الحمل غالباً بتبقى كشف + سونار في نفس الزيارة. خليهم خدمتين بسعرين، عشان التقارير توريك فعلاً السونار بيدخل كام.

## في كي كلينك

لما تختار [نساء وتوليد](/specialties/obgyn)، بيتحملك كشف نساء ومتابعة حمل وسونار، وقاعدتين في [الـ CRM](/features/crm): متابعة الحمل كل ٤ أسابيع والكشف السنوي. [الكالندر](/features/calendar) بيحجز الدكتور والغرفة مع بعض ويمنع التعارض، و[الملف الطبي](/features/medical) للفريق الطبي بس. عداد أسابيع الحمل وميعاد الولادة المتوقع جايين قريباً.`,
    faq: [
      { q: "ينفع الاستقبال يحجز السونار من غير ما يشوف الملف؟", a: "أيوه. الاستقبال بيشوف المواعيد والفواتير بس، والملف الطبي والصور للفريق الطبي." },
      { q: "مين يحدد مواعيد المتابعة؟", a: "الدكتور حسب حالة كل مريضة. النظام بيقترح ميعاد افتراضي (كل ٤ أسابيع) وتقدر تغيره." },
    ],
  },
  en: {
    title: "OB/GYN clinics: running pregnancy follow-ups and scans without the crush",
    description: "How a women's clinic can organise pregnancy follow-ups and the ultrasound room, remind patients of their visits, and protect record privacy without swamping reception.",
    body: `Pregnancy follow-up is among the most regular visits any clinic has: the same patient returns every few weeks for months. An opportunity for an organised clinic, and a headache for one run from a notebook.

## How many visits?

The World Health Organization recommends **at least eight contacts** during pregnancy, and the doctor sets the schedule for each patient. A common pattern is every 4 weeks early on, then closer towards the end. What matters is that the next visit is recorded before the patient leaves.

## Ultrasound: the doctor and the room together

The main cause of crowding is booking the scan as if it were only the doctor's time. With one machine and two doctors, the machine needs its own calendar column like a doctor, and the service (follow-up with scan) books both together. Two bookings can then never land on the same machine.

## Reminding patients

Every week pull the list of patients whose follow-up is due and send a short message:

> Hi Mona 🤍 Your monthly pregnancy follow-up with Dr Hala is due. Shall we book you this week?

A patient a week overdue goes to the top of the call list.

## Privacy

OB/GYN records are among the most sensitive. The rule: **reception sees appointments and invoices; only clinical staff see the record and images**, and every change is logged with who made it.

## Invoicing

A follow-up is often a consultation plus a scan in the same visit. Keep them as two services with two prices so reports show what the scan actually earns.

## In KeClinic

Pick [OB/GYN](/en/specialties/obgyn) and you get gynecology consultation, pregnancy follow-up and ultrasound services, plus two [CRM](/en/features/crm) rules: pregnancy follow-up every 4 weeks and the annual check. The [calendar](/en/features/calendar) books doctor and room together and blocks clashes, and the [medical record](/en/features/medical) is for clinical staff only. Gestational age and expected due date are coming soon.`,
    faq: [
      { q: "Can reception book scans without seeing the record?", a: "Yes. Reception sees appointments and invoices only; the record and images are for clinical staff." },
      { q: "Who sets the follow-up dates?", a: "The doctor, per patient. The system suggests a default (every 4 weeks) that you can change." },
    ],
  },
};
