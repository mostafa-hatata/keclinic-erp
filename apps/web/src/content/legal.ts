/**
 * Privacy policy and terms. Plain, honest descriptions of what the product does today.
 * Have them reviewed by a lawyer for Egypt (PDPL 151/2020) and Saudi Arabia (PDPL) before scaling.
 */
type Doc = { title: string; intro: string; sections: { h: string; p: string[] }[] };

const arPrivacy: Doc = {
  title: "سياسة الخصوصية",
  intro: "كي كلينك (KeClinic) نظام لإدارة العيادات من عيلة KeFamily. السياسة دي بتوضح البيانات اللي بنجمعها، وبنستخدمها في إيه، وإزاي بنحميها.",
  sections: [
    { h: "مين المسؤول عن البيانات", p: ["العيادة هي المسؤولة عن بيانات مرضاها اللي بتدخلها على النظام، وإحنا بنعالج البيانات دي نيابة عنها وبس عشان نقدم الخدمة.", "بالنسبة لبيانات حسابك إنت (المستخدم)، كي كلينك هو المسؤول عنها."] },
    { h: "البيانات اللي بنجمعها", p: ["بيانات الحساب: الاسم والإيميل وصورة الحساب لو سجلت بجوجل، وكلمة سر مشفرة لو سجلت بالإيميل.", "بيانات العيادة اللي إنت بتدخلها: المواعيد والمرضى والخدمات والفواتير والمدفوعات والمخزون والمصروفات.", "بيانات تقنية بسيطة: عنوان IP ونوع المتصفح وسجلات الدخول، عشان الأمان ومنع الاستخدام الغلط."] },
    { h: "تسجيل الدخول بجوجل", p: ["لو اخترت الدخول بحساب جوجل، بناخد اسمك وإيميلك وصورتك بس، وبنستخدمهم عشان نعمل حسابك ونعرّفك لما تدخل. مش بنوصل لإيميلاتك ولا ملفاتك ولا أي بيانات تانية في جوجل، ومش بنبيع أو نشارك البيانات دي مع حد."] },
    { h: "بنستخدم البيانات في إيه", p: ["تشغيل النظام وتقديم الخدمة للعيادة.", "الدعم الفني والرد على أسئلتك.", "تحسين الأمان ومنع الاستخدام غير المصرح به.", "مش بنستخدم بيانات المرضى في إعلانات، ومش بنبيعها لأي طرف."] },
    { h: "التخزين والحماية", p: ["بيانات كل عيادة منفصلة عن غيرها. الاتصال كله مشفر (HTTPS)، وكلمات السر متخزنة بشكل مشفر.", "بناخد نسخة احتياطية مشفرة كل يوم ونخزنها خارج السيرفر الأساسي (Cloudflare R2).", "كل تعديل مهم بيتسجل باسم اللي عمله وتاريخه."] },
    { h: "مين ممكن يشوف البيانات", p: ["فريق العيادة حسب الصلاحيات اللي صاحب العيادة بيحددها.", "مزودين خدمات بنعتمد عليهم في التشغيل (الاستضافة، التخزين، الدخول بجوجل) وبالقدر اللازم بس.", "الجهات الرسمية لو القانون طلب ده."] },
    { h: "مدة الاحتفاظ", p: ["بنحتفظ ببيانات العيادة طول ما الاشتراك شغال. لو الاشتراك وقف، البيانات بتفضل فترة محدودة عشان تقدر تصدّرها، وبعدها بتتمسح بطلب من صاحب العيادة أو بعد انتهاء الفترة."] },
    { h: "حقوقك", p: ["تقدر تطلب نسخة من بياناتك أو تعديلها أو مسحها، أو تقفل حسابك، بالتواصل معانا.", "المرضى اللي عايزين يوصلوا لبياناتهم يتواصلوا مع العيادة مباشرة، وإحنا بنساعد العيادة تنفذ الطلب."] },
    { h: "التواصل", p: ["لأي سؤال عن الخصوصية كلمنا على واتساب ‎+20 111 981 1153 أو من صفحة تواصل معنا."] },
  ],
};

const enPrivacy: Doc = {
  title: "Privacy policy",
  intro: "KeClinic is clinic management software from KeFamily. This policy explains what data we collect, what we use it for and how we protect it.",
  sections: [
    { h: "Who is responsible", p: ["The clinic is the controller of the patient data it enters, and we process that data on its behalf only to provide the service.", "For your own account data as a user, KeClinic is the controller."] },
    { h: "What we collect", p: ["Account data: your name, email and profile picture if you sign in with Google, or a hashed password if you sign up with email.", "Clinic data you enter: appointments, patients, services, invoices, payments, stock and expenses.", "Basic technical data: IP address, browser type and sign-in logs, for security and abuse prevention."] },
    { h: "Google sign-in", p: ["If you sign in with Google we receive only your name, email address and profile picture, and use them to create your account and recognise you when you sign in. We do not access your Gmail, Drive or any other Google data, and we never sell or share this information."] },
    { h: "How we use data", p: ["To run the system and provide the service to the clinic.", "To give support and answer your questions.", "To keep the service secure and prevent unauthorised use.", "We do not use patient data for advertising and we never sell it."] },
    { h: "Storage and security", p: ["Each clinic's data is isolated from every other clinic. All traffic is encrypted (HTTPS) and passwords are stored hashed.", "We take an encrypted backup every day and store it away from the main server (Cloudflare R2).", "Important changes are logged with who made them and when."] },
    { h: "Who can see data", p: ["The clinic's team, according to the permissions the clinic owner sets.", "Service providers we rely on to run KeClinic (hosting, storage, Google sign-in), only as far as needed.", "Authorities where the law requires it."] },
    { h: "Retention", p: ["We keep clinic data while the subscription is active. If it ends, data is kept for a limited period so it can be exported, then deleted at the owner's request or when that period ends."] },
    { h: "Your rights", p: ["You can ask for a copy of your data, a correction or deletion, or close your account, by contacting us.", "Patients who want access to their data should contact their clinic directly; we help the clinic carry out the request."] },
    { h: "Contact", p: ["For any privacy question, WhatsApp us on +20 111 981 1153 or use the contact page."] },
  ],
};

const arTerms: Doc = {
  title: "الشروط والأحكام",
  intro: "باستخدامك كي كلينك إنت موافق على الشروط دي. لو بتستخدمه نيابة عن عيادة، فإنت بتأكد إن ليك صلاحية توافق باسمها.",
  sections: [
    { h: "الخدمة", p: ["كي كلينك نظام سحابي لإدارة المواعيد والمرضى والفواتير والمخزون والتقارير للعيادات. بنطوّره باستمرار، وممكن نضيف أو نغيّر مميزات مع إبلاغك بالتغييرات المهمة."] },
    { h: "الحساب", p: ["إنت مسؤول عن سرية بيانات الدخول وعن اللي بيتعمل من حسابك وحسابات فريقك. بلغنا فوراً لو شكيت في أي استخدام غير مصرح بيه."] },
    { h: "التجربة والاشتراك", p: ["التجربة المجانية ١٤ يوم. بعدها الاستخدام بيكون باشتراك حسب الباقة والسعر المتفق عليه. لو الاشتراك مدفعش، ممكن الحساب يتوقف مؤقتاً لحد السداد."] },
    { h: "بياناتك", p: ["البيانات اللي بتدخلها ملكك إنت أو ملك العيادة. إنت مسؤول إن عندك الحق تسجل بيانات المرضى، وإنك بتتعامل معاها حسب القوانين في بلدك. تقدر تصدّر بياناتك في أي وقت."] },
    { h: "الاستخدام المقبول", p: ["ممنوع استخدام النظام في أي حاجة مخالفة للقانون، أو محاولة اختراقه أو تعطيله، أو الوصول لبيانات عيادة تانية."] },
    { h: "التوفر والمسؤولية", p: ["بنعمل كل اللي نقدر عليه عشان النظام يفضل شغال وبياناتك محمية، ومعانا نسخ احتياطية يومية. لكن الخدمة بتتقدم \"زي ما هي\"، ومسؤوليتنا في حدود قيمة الاشتراك المدفوع آخر ٣ شهور."] },
    { h: "الإنهاء", p: ["تقدر تلغي اشتراكك في أي وقت. وإحنا ممكن نوقف الحساب لو حصلت مخالفة واضحة للشروط دي بعد ما نبلغك."] },
    { h: "التواصل", p: ["لأي استفسار عن الشروط كلمنا على واتساب ‎+20 111 981 1153."] },
  ],
};

const enTerms: Doc = {
  title: "Terms of service",
  intro: "By using KeClinic you agree to these terms. If you use it on behalf of a clinic, you confirm you're allowed to accept them for that clinic.",
  sections: [
    { h: "The service", p: ["KeClinic is a cloud system for clinics to manage appointments, patients, invoices, stock and reports. We improve it continuously and may add or change features, telling you about important changes."] },
    { h: "Your account", p: ["You're responsible for keeping your sign-in details private and for activity under your and your team's accounts. Tell us straight away if you suspect unauthorised use."] },
    { h: "Trial and subscription", p: ["The free trial lasts 14 days. After that, use is by subscription at the agreed plan and price. An unpaid subscription may be paused until it's settled."] },
    { h: "Your data", p: ["The data you enter belongs to you or your clinic. You're responsible for having the right to record patient data and for handling it under the laws of your country. You can export your data at any time."] },
    { h: "Acceptable use", p: ["Don't use KeClinic for anything unlawful, try to break into or disrupt it, or access another clinic's data."] },
    { h: "Availability and liability", p: ["We do everything we reasonably can to keep KeClinic running and your data safe, with daily backups. The service is provided \"as is\", and our liability is limited to the fees paid in the last 3 months."] },
    { h: "Ending", p: ["You can cancel at any time. We may suspend an account for a clear breach of these terms after telling you."] },
    { h: "Contact", p: ["For any question about these terms, WhatsApp us on +20 111 981 1153."] },
  ],
};

export const legal = { ar: { privacy: arPrivacy, terms: arTerms }, en: { privacy: enPrivacy, terms: enTerms } };
