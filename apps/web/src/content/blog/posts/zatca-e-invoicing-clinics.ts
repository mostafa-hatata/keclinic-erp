import type { Post } from "../types";

export const post: Post = {
  slug: "zatca-e-invoicing-clinics",
  category: "clinic-management",
  date: "2026-12-10",
  ar: {
    title: "الفاتورة الإلكترونية (فاتورة) للعيادات في السعودية: الموجة ٢٥ وإيه المطلوب منك",
    description: "دليل مبسط للعيادات في السعودية: المرحلة التانية من الفوترة الإلكترونية، الموجة ٢٥ (إيرادات فوق ١٨٧٬٥٠٠ ريال) وموعد الربط ١ فبراير ٢٠٢٧، وضريبة الخدمات الصحية.",
    body: `> **تنبيه:** المقال ده للتوعية العامة ومش استشارة ضريبية. ارجع دايماً لإشعار هيئة الزكاة والضريبة والجمارك (زاتكا) الرسمي ولمحاسبك قبل أي قرار. المعلومات محدثة حتى ديسمبر ٢٠٢٦.

## المرحلتين باختصار

- **المرحلة الأولى (الإصدار)**: من ديسمبر ٢٠٢١، أي منشأة مسجلة في ضريبة القيمة المضافة لازم تصدر فواتيرها من نظام إلكتروني (مش بخط اليد ولا Word)، بالبيانات المطلوبة ورمز QR للفاتورة المبسطة.
- **المرحلة التانية (الربط والتكامل)**: نظام الفواتير بيتربط بمنصة "فاتورة" بتاعة الهيئة. الهيئة بتطبقها على موجات، وكل موجة ليها حد إيرادات وموعد.

## الموجة ٢٥: هل عيادتك داخلة؟

حسب إعلان الهيئة في يوليو ٢٠٢٦، الموجة ٢٥ بتشمل المكلفين اللي **إيراداتهم الخاضعة للضريبة تعدت ١٨٧٬٥٠٠ ريال** في أي سنة من ٢٠٢٢ أو ٢٠٢٣ أو ٢٠٢٤ أو ٢٠٢٥، و**آخر موعد للربط ١ فبراير ٢٠٢٧**. ده حد منخفض، يعني عيادات صغيرة كتير هتكون داخلة. والهيئة عادة بتبلغ المكلفين المعنيين، بس متستناش الإشعار: اسأل محاسبك دلوقتي.

## الضريبة على الخدمات الصحية الخاصة

- **المرضى غير السعوديين**: الخدمة الصحية الخاصة عليها ضريبة القيمة المضافة ١٥٪.
- **المواطنين السعوديين**: الدولة بتتحمل الضريبة عن الخدمات الصحية الخاصة للمواطنين بشروط (منها إن المنشأة مرخصة ومسجلة في الضريبة). الفاتورة لازم توضح ده، والمبالغ بتتقدم في الإقرار.
- **الأدوية والمستلزمات الطبية المؤهلة** ممكن تكون بنسبة صفر، وتتفصل في الفاتورة عن الخدمة.

التفاصيل دي بتتغير، فاتأكد من دليل الهيئة الخاص بقطاع الرعاية الصحية.

## تعمل إيه دلوقتي؟ (تشيك ليست)

1. اتأكد إن عيادتك مسجلة في ضريبة القيمة المضافة وإيراداتك في السنين اللي فاتت.
2. اسأل برنامجك الحالي: **هل هو مزود حلول متوافق للمرحلة التانية؟ وهيربط إمتى؟**
3. نضّف بيانات المرضى: الاسم، والجنسية (عشان معاملة الضريبة)، ورقم الهوية لو مطلوب.
4. افصل الخدمة عن الأدوية والمنتجات في الفاتورة.
5. متسيبش الربط لآخر أسبوع: التجربة على بيئة الاختبار بتاخد وقت.

## كي كلينك وزاتكا

النهارده كي كلينك بيطلع فواتير بضريبة ١٥٪ تلقائياً للعيادات في السعودية ([الفواتير](/features/billing))، والربط مع منصة فاتورة للمرحلة التانية [على خطتنا](/features/integrations) وعليه "قريباً". مش هنقولك إنه جاهز قبل ما يكون جاهز فعلاً. شوف [صفحة عيادات السعودية](/saudi).`,
    faq: [
      { q: "عيادتي صغيرة، هل الموجة ٢٥ بتشملني؟", a: "لو إيراداتك الخاضعة للضريبة عدّت ١٨٧٬٥٠٠ ريال في أي سنة من ٢٠٢٢ لـ٢٠٢٥، غالباً أيوه. اتأكد مع محاسبك ومن إشعار الهيئة." },
      { q: "إيه آخر موعد للربط في الموجة ٢٥؟", a: "حسب إعلان الهيئة، ١ فبراير ٢٠٢٧." },
      { q: "المريض السعودي بيدفع ضريبة على الكشف في عيادة خاصة؟", a: "الدولة بتتحمل الضريبة عن المواطنين في الخدمات الصحية الخاصة بشروط، والفاتورة لازم توضح ده. راجع دليل الهيئة لقطاع الرعاية الصحية." },
    ],
  },
  en: {
    title: "E-invoicing (Fatoora) for clinics in Saudi Arabia: wave 25 and what you need to do",
    description: "A plain guide for Saudi clinics: phase 2 of e-invoicing, wave 25 (revenue above SAR 187,500) with a 1 February 2027 integration deadline, and VAT on private healthcare.",
    body: `> **Note:** this article is general information, not tax advice. Always check the official notice from the Zakat, Tax and Customs Authority (ZATCA) and your accountant before acting. Information is current to December 2026.

## The two phases in brief

- **Phase 1 (generation)**: since December 2021, every VAT-registered business must issue invoices from an electronic system (not handwritten or in Word), with the required fields and a QR code on simplified invoices.
- **Phase 2 (integration)**: your invoicing system connects to ZATCA's Fatoora platform. ZATCA rolls this out in waves, each with a revenue threshold and a deadline.

## Wave 25: is your clinic in?

According to ZATCA's July 2026 announcement, wave 25 covers taxpayers whose **VAT-subject revenue exceeded SAR 187,500** in any of 2022, 2023, 2024 or 2025, with an **integration deadline of 1 February 2027**. That's a low threshold, so many small clinics will be included. ZATCA usually notifies taxpayers in scope, but don't wait for the letter: ask your accountant now.

## VAT on private healthcare

- **Non-Saudi patients**: private healthcare services carry 15% VAT.
- **Saudi citizens**: the state bears the VAT on private healthcare for citizens, under conditions (including that the provider is licensed and VAT-registered). The invoice must show this, and the amounts are reported in the return.
- **Qualifying medicines and medical supplies** may be zero-rated and must be shown separately from the service on the invoice.

These details change, so check ZATCA's healthcare sector guideline.

## What to do now (checklist)

1. Confirm your clinic is VAT-registered and check your revenue for past years.
2. Ask your current software: **is it a compliant phase 2 solution, and when will it integrate?**
3. Clean up patient data: name, nationality (for VAT treatment) and ID number where needed.
4. Separate services from medicines and products on the invoice.
5. Don't leave integration to the last week: testing in the sandbox takes time.

## KeClinic and ZATCA

Today KeClinic issues invoices with 15% VAT applied automatically for clinics in Saudi Arabia ([invoices](/en/features/billing)), and Fatoora phase 2 integration is [on our roadmap](/en/features/integrations), marked "soon". We won't tell you it's ready before it is. See the [Saudi clinics page](/en/saudi).`,
    faq: [
      { q: "My clinic is small. Does wave 25 include me?", a: "If your VAT-subject revenue exceeded SAR 187,500 in any year from 2022 to 2025, most likely yes. Confirm with your accountant and ZATCA's notice." },
      { q: "What is the wave 25 integration deadline?", a: "According to ZATCA's announcement, 1 February 2027." },
      { q: "Do Saudi patients pay VAT at a private clinic?", a: "The state bears the VAT for citizens on private healthcare under conditions, and the invoice must show it. See ZATCA's healthcare sector guideline." },
    ],
  },
};
