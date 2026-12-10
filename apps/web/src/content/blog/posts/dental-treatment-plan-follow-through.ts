import type { Post } from "../types";

export const post: Post = {
  slug: "dental-treatment-plan-follow-through",
  category: "clinic-management",
  date: "2026-12-10",
  ar: {
    title: "عيادة الأسنان: إزاي خطة العلاج متقفش في نصها",
    description: "علاج العصب والتركيبات والزراعة على أكتر من زيارة بيقف كتير في النص. خطوات عملية: خطة على خريطة الأسنان، الزيارة الجاية، الأقساط، ومتابعة المتأخرين.",
    body: `في عيادة الأسنان، جزء كبير من الإيراد في علاجات على أكتر من زيارة: عصب، كراون، زراعة، تقويم. ولما المريض يقف في النص، الخسارة مزدوجة: سنة مش متعالجة وممكن تبوظ، وإيراد ضايع.

## ١. الخطة مكتوبة على السن

"هنعمل عصب في ٤٦ وبعدين كراون" لو اتقالت بس، بتتنسي. لما تتسجل على **خريطة الأسنان** (ترقيم FDI) بالإجراء المخطط لكل سن، أي دكتور في العيادة يفتح الملف يعرف فين المريض في خطته.

## ٢. ملخص قبل ما المريض يقعد على الكرسي

قبل كل زيارة: آخر حاجة اتعملت، وإيه المفتوح في الخطة، والحساسية. ده بيمنع إن الدكتور يسأل المريض "إحنا كنا عاملين إيه؟".

## ٣. الزيارة الجاية بميعادها

العصب محتاج يتكمل في ميعاده، والكراون بعد ما المعمل يجهز، والزراعة على مراحل بشهور. كل علاج من دول ليه مدة متابعة افتراضية، والمريض بيظهر في قايمة "ميعاده جه" لو مرجعش.

## ٤. الأقساط والمتبقي

المرضى بيقفوا أحياناً عشان الفلوس. الدفع الجزئي على الفاتورة والمتبقي الواضح في ملف المريض بيخلي الكلام عن الفلوس سهل ومن غير إحراج.

## ٥. المتأخرين

كل أسبوع: مين عنده علاج مفتوح ومجاش من أسبوعين أو أكتر؟ مكالمة باسم الدكتور:

> أهلاً يا أستاذ علي، د. هالة حابة تطمن على سنة ٤٦. علاج العصب محتاج نكمله قريب عشان السنة تفضل سليمة. نحجزلك امتى؟

## في كي كلينك

لما تختار [الأسنان](/specialties/dental)، بيتحملك ٩ خدمات بمددها، و[الملف الطبي](/features/medical) فيه خريطة أسنان بترقيم FDI بالحالة والإجراء لكل سن وخطة علاج، وملخص قبل الكشف. [الـ CRM](/features/crm) فيه قواعد جاهزة: استكمال العصب، تركيب الكراون، مرحلة الزراعة، التقويم الشهري، والتنظيف كل ٦ شهور. و[الفواتير](/features/billing) بالدفع الجزئي والمتبقي. أسعار خطة العلاج وموافقة المريض عليها، وطلبات المعمل، جايين قريباً.`,
    faq: [
      { q: "أي دكتور يقدر يكمل خطة دكتور تاني؟", a: "أيوه، الخطة على ملف المريض والخريطة، وأي دكتور في الفريق الطبي يشوفها. وكل تعديل بيتسجل باسم اللي عمله." },
      { q: "أعرف إزاي الفلوس اللي على المرضى؟", a: "كل فاتورة فيها المدفوع والمتبقي، وديون كل المرضى بتظهر في مكان واحد." },
    ],
  },
  en: {
    title: "Dental clinics: keeping treatment plans from stalling halfway",
    description: "Root canals, crowns and implants across several visits often stall midway. Practical steps: a plan on the tooth chart, the next visit, instalments, and chasing late patients.",
    body: `In a dental clinic, much of the revenue comes from multi-visit treatment: root canals, crowns, implants, orthodontics. When a patient stops halfway the loss is double: an untreated tooth that can get worse, and lost revenue.

## 1. Write the plan on the tooth

"Root canal on 46, then a crown" gets forgotten if it's only said. Recorded on the **tooth chart** (FDI numbering) with the planned procedure per tooth, any doctor who opens the file knows where the patient is in their plan.

## 2. A brief before the patient sits down

Before each visit: what was done last, what is still open in the plan, and allergies. No more asking the patient "what were we doing?".

## 3. The next visit, on time

A root canal must be finished on time, a crown follows the lab, an implant runs in stages over months. Each has a default follow-up interval, and the patient appears on the "due" list if they don't come back.

## 4. Instalments and balances

Patients sometimes stop because of money. Part-payments on the invoice and a clear balance on the patient file make the money conversation easy and less awkward.

## 5. Chasing late patients

Every week: who has open treatment and hasn't come for two weeks or more? A call in the doctor's name:

> Hi Ali, Dr Hala wanted to check on tooth 46. The root canal needs finishing soon to keep the tooth healthy. When shall we book you?

## In KeClinic

Pick [dental](/en/specialties/dental) and you get 9 services with durations, and the [medical record](/en/features/medical) has an FDI tooth chart with condition and procedure per tooth, a treatment plan, and a brief before the visit. The [CRM](/en/features/crm) has ready rules: finish the root canal, crown fitting, next implant stage, monthly ortho and 6-monthly cleaning. [Invoices](/en/features/billing) take part-payments and show the balance. Treatment plan prices with patient approval, and lab orders, are coming soon.`,
    faq: [
      { q: "Can one doctor continue another doctor's plan?", a: "Yes. The plan is on the patient file and chart, visible to all clinical staff, and every change is logged with who made it." },
      { q: "How do I see what patients owe?", a: "Every invoice shows paid and balance, and every patient's debt shows in one place." },
    ],
  },
};
