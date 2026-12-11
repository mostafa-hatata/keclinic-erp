import type { Post } from "../types";

export const post: Post = {
  slug: "therapy-practice-privacy-scheduling",
  category: "clinic-management",
  date: "2026-12-10",
  ar: {
    title: "العيادة النفسية: مواعيد منتظمة وخصوصية من غير تنازل",
    description: "العيادات النفسية محتاجة حاجتين: جلسات منتظمة في نفس الميعاد، وملاحظات محدش يشوفها غير المعالج. إزاي تنظم ده مع الاستقبال والفواتير.",
    body: `العلاج النفسي بيعتمد على الانتظام: نفس اليوم ونفس الساعة كل أسبوع غالباً. وفي نفس الوقت، ملاحظات الجلسة من أكتر البيانات حساسية في أي عيادة. العيادة المنظمة لازم تحل الاتنين مع بعض.

## ١. الجلسة الجاية قبل ما العميل يمشي

الجلسة الأسبوعية تتسجل قبل ما العميل يخرج. لو فوّت جلسة، النظام يطلعه في قايمة "ميعاده جه" بعد ٧ أيام، والاستقبال يتواصل معاه بلطف ومن غير تفاصيل:

> أهلاً، ده تذكير بميعادك الأسبوعي مع د. سلمى. تحب نثبت نفس الميعاد؟

لاحظ إن الرسالة مفيهاش أي حاجة عن سبب الزيارة.

## ٢. الاستقبال يشوف المواعيد والفواتير بس

القاعدة: **الاستقبال والمحاسب مش بيفتحوا الملف الطبي**. بيشوفوا الميعاد والفاتورة والمدفوع، وده كفاية لشغلهم. الملاحظات والتشخيص للمعالج والفريق الطبي بس.

## ٣. كل تعديل متسجل

في الملف الطبي، مفيش حاجة بتتمسح. التعديل بيتشطب ويفضل ظاهر، ومتسجل باسم اللي عمله وإمتى. ده بيحمي المريض والمعالج.

## ٤. الجلسات بالباكدج

بعض العيادات بتبيع ٤ أو ٨ جلسات مرة واحدة. الباكدج بيتخصم مع كل جلسة، والعميل عارف فاضله كام.

## ٥. المعالج اللي بيشتغل في أكتر من مكان

معالجين كتير بيشتغلوا في عيادتين أو تلاتة. حساب واحد بيجمع مواعيده وأرباحه من كل الأماكن بيوفر عليه لخبطة كبيرة.

## في كي كلينك

لما تختار [النفسي](/specialties/psychology)، بيتحملك جلسة ٥٠ دقيقة وقاعدة الجلسة الجاية بعد ٧ أيام في [الـ CRM](/features/crm). [الملف الطبي](/features/medical) للفريق الطبي بس، وكل تعديل متسجل. و[الفريق والصلاحيات](/features/team) بيخلي الاستقبال يشوف المواعيد والفواتير بس. والمعالج الفري لانس ليه [حساب واحد](/features/freelance) لكل أماكن شغله.`,
    faq: [
      { q: "الاستقبال ممكن يشوف ملاحظات الجلسة؟", a: "لأ. الملف الطبي للفريق الطبي بس (المالك والمدير والدكتور)." },
      { q: "الملاحظات بتتبعت لأي حد بره العيادة؟", a: "لأ. المساعد الذكي إضافة اختيارية، ولو اشتغل بيبعت التاريخ الطبي من غير اسم أو تليفون، ولما الدكتور يطلب بس." },
    ],
  },
  en: {
    title: "Therapy practices: regular sessions and privacy without compromise",
    description: "Mental health practices need two things: regular sessions at the same time, and notes only the therapist can see. How to run both alongside reception and invoicing.",
    body: `Therapy depends on regularity: often the same day and hour every week. At the same time, session notes are among the most sensitive data in any clinic. A well-run practice solves both together.

## 1. The next session before the client leaves

The weekly session is booked before the client leaves. If one is missed, the client appears on the "due" list after 7 days and reception reaches out gently, without details:

> Hi, this is a reminder of your weekly appointment with Dr Salma. Shall we keep the same time?

Note the message says nothing about the reason for the visit.

## 2. Reception sees appointments and invoices only

The rule: **reception and accountants don't open the medical record**. They see the appointment, the invoice and what was paid, which is all their job needs. Notes and diagnosis are for the therapist and clinical staff.

## 3. Every change is logged

Nothing in the record is deleted. A correction is struck out and stays visible, logged with who made it and when. That protects patient and therapist.

## 4. Sessions as packages

Some practices sell 4 or 8 sessions at once. The package counts down with each session, and the client knows how many are left.

## 5. Therapists in several places

Many therapists work in two or three practices. One account that brings together their appointments and earnings from every place saves a lot of confusion.

## In KeClinic

Pick [psychology](/en/specialties/psychology) and you get a 50-minute session and a next-session-after-7-days rule in the [CRM](/en/features/crm). The [medical record](/en/features/medical) is for clinical staff only, with every change logged, and [team permissions](/en/features/team) keep reception to appointments and invoices. Freelance therapists get [one account](/en/features/freelance) for all their workplaces.`,
    faq: [
      { q: "Can reception read session notes?", a: "No. The medical record is for clinical staff only (owner, admin and doctor)." },
      { q: "Are notes sent anywhere outside the clinic?", a: "No. The AI assistant is an optional add-on; when used it sends the history without name or phone, and only when the doctor asks." },
    ],
  },
};
