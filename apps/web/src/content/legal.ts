/**
 * Privacy policy and terms. Written against what the product does today and the data-protection laws
 * of its two markets: Egypt (Law 151/2020 and its executive regulations, enforceable from 1 Nov 2026)
 * and Saudi Arabia (PDPL, enforced by SDAIA). Keep them in step with the infrastructure: if hosting,
 * backups or sub-processors change, update the "where data is stored" and "service providers" sections.
 */
type Doc = { title: string; intro: string; sections: { h: string; p: string[] }[] };

const WA = "‎+20 111 981 1153";

const arPrivacy: Doc = {
  title: "سياسة الخصوصية",
  intro:
    "كي كلينك (KeClinic) نظام سحابي لإدارة العيادات من عيلة KeFamily، على الموقع keclinic.online والتطبيق app.keclinic.online. السياسة دي بتوضح بوضوح إيه البيانات اللي بنتعامل معاها، وليه، وفين بتتخزن، ومين بيوصلها، وإزاي تستخدم حقوقك. بنلتزم فيها بقوانين حماية البيانات الشخصية المطبقة، ومنها القانون المصري رقم ١٥١ لسنة ٢٠٢٠ ولائحته التنفيذية، ونظام حماية البيانات الشخصية في المملكة العربية السعودية.",
  sections: [
    {
      h: "١. دور كل طرف",
      p: [
        "بيانات المرضى: العيادة هي «المتحكم» في بيانات مرضاها، وهي اللي بتقرر تسجل إيه وليه. كي كلينك «معالج» بيشتغل على البيانات دي بتعليمات العيادة وبس، عشان يقدم الخدمة، ومش بيستخدمها لأي غرض تاني.",
        "بيانات الحساب: بالنسبة لبيانات مستخدمي النظام (صاحب العيادة وفريقها) وزوار الموقع، كي كلينك هو المتحكم.",
      ],
    },
    {
      h: "٢. البيانات اللي بنتعامل معاها",
      p: [
        "بيانات الحساب: الاسم والإيميل، وصورة الحساب لو دخلت بجوجل، وكلمة سر مخزنة بشكل مشفر (hash) لو سجلت بالإيميل، ودورك وصلاحياتك في العيادة.",
        "بيانات العيادة: اسمها وبلدها ومدينتها وتليفونها، والخدمات والأسعار والفواتير والمدفوعات والخزنة والمصروفات والمخزون.",
        "بيانات المرضى اللي العيادة بتدخلها: الاسم والموبايل والنوع وتاريخ الميلاد ومصدر المريض، والمواعيد والزيارات والفواتير والباكدجات، وأي ملاحظات العيادة بتسجلها. البيانات الصحية بتعتبر «بيانات حساسة»، وبنتعامل معاها بحماية أعلى.",
        "بيانات تقنية: عنوان IP ونوع المتصفح وسجلات الدخول وسجل التعديلات، عشان الأمان ومنع الاستخدام الغلط.",
      ],
    },
    {
      h: "٣. الدخول بحساب جوجل",
      p: [
        "لو اخترت الدخول بجوجل، بناخد بس اسمك وإيميلك وصورة حسابك، وبنستخدمهم عشان نعملك حساب أو ندخّلك عليه. مش بنوصل لإيميلاتك ولا ملفاتك ولا الكالندر ولا أي بيانات تانية في جوجل، ومش بنبيع البيانات دي أو نشاركها مع حد. استخدامنا لبيانات جوجل ملتزم بسياسة بيانات المستخدمين لخدمات Google API، بما فيها شروط «الاستخدام المحدود».",
      ],
    },
    {
      h: "٤. بنستخدم البيانات في إيه، وعلى أي أساس",
      p: [
        "تشغيل النظام وتقديم الخدمة اللي العيادة مشتركة فيها (تنفيذ العقد مع العيادة).",
        "الدعم الفني، والرد على أسئلتك، وإبلاغك بتغييرات مهمة في الخدمة.",
        "حماية النظام ومنع الاحتيال والاستخدام غير المصرح به (مصلحة مشروعة والتزام قانوني).",
        "تسجيل بيانات المرضى، وخصوصاً البيانات الصحية، مسؤولية العيادة: هي اللي بتاخد موافقة المريض أو بتعتمد على الأساس القانوني المناسب حسب قانون بلدها.",
        "مش بنستخدم بيانات المرضى في الإعلانات، ومش بنبيعها، ومش بنستخدمها لتدريب نماذج ذكاء اصطناعي.",
        "مساعد الذكاء الاصطناعي (اختياري): مقفول افتراضياً، وصاحب العيادة هو اللي يشغّله. لما الدكتور يدوس «اعمل ملخص» في ملف مريض، بنبعت التاريخ الطبي المسجل (التشخيصات والعلاجات والأدوية والحساسية والسن والنوع) لـ Anthropic (نموذج Claude) عشان يرجع ملخص للدكتور. مش بنبعت اسم المريض ولا تليفونه ولا إيميله ولا تاريخ ميلاده ولا الصور. Anthropic مش بتستخدم البيانات دي في تدريب نماذجها، وبتحتفظ بيها لفترة محدودة لأغراض الأمان بس حسب شروطها التجارية. الملخص مساعدة للدكتور ومش بديل عن قراره الطبي.",
      ],
    },
    {
      h: "٥. فين البيانات بتتخزن",
      p: [
        "السيرفر الأساسي اللي عليه النظام وقاعدة البيانات موجود حالياً في فرنسا (الاتحاد الأوروبي) عند Hostinger، والنسخ الاحتياطية بتتخزن عند Cloudflare R2 في أوروبا. يعني البيانات بتتنقل وتتخزن برّه مصر والسعودية.",
        "بنحمي النقل ده بعقود مع مزودي الخدمة وبإجراءات الأمان اللي في القسم ٧، وبنستكمل التصاريح والإجراءات اللي القوانين المحلية بتطلبها لنقل البيانات عبر الحدود. ولو العيادة محتاجة تخزين داخل بلدها، تقدر تكلمنا.",
      ],
    },
    {
      h: "٦. مين ممكن يوصل للبيانات",
      p: [
        "فريق العيادة نفسه، حسب الأدوار والصلاحيات اللي صاحب العيادة بيحددها.",
        "مزودي خدمات بنعتمد عليهم في التشغيل، وبالقدر اللازم بس: Hostinger (الاستضافة)، Cloudflare (الحماية والـ DNS وتخزين النسخ الاحتياطية)، Google (الدخول بجوجل لمن يختاره)، وAnthropic (مساعد الذكاء الاصطناعي، للعيادات اللي تشغّله بس، وبيعالج البيانات في الولايات المتحدة).",
        "فريق كي كلينك، لما يكون ده لازم للدعم الفني أو الأمان، وبالتزام بالسرية.",
        "الجهات الرسمية المختصة، لو القانون أو أمر قضائي طلب ده.",
        "مش بنبيع البيانات ومش بنشاركها مع أي طرف لأغراض تسويقية.",
      ],
    },
    {
      h: "٧. الحماية",
      p: [
        "بيانات كل عيادة منفصلة عن غيرها، ومحدش من عيادة تانية يقدر يوصل لها.",
        "الاتصال كله مشفر (HTTPS)، وكلمات السر متخزنة بشكل مشفر، والسيرفر محمي بجدار ناري وCloudflare.",
        "نسخة احتياطية من قاعدة البيانات كل يوم، متخزنة خارج السيرفر الأساسي ومشفرة أثناء التخزين.",
        "كل تعديل مهم بيتسجل باسم اللي عمله ووقته.",
        "لو حصل اختراق أو تسريب يأثر على البيانات، هنبلغ العيادة من غير تأخير، ونبلغ الجهات المختصة والأشخاص المتأثرين في المدد اللي القانون بيحددها (مثلاً خلال ٧٢ ساعة للجهة الرقابية).",
      ],
    },
    {
      h: "٨. مدة الاحتفاظ",
      p: [
        "بيانات العيادة بتفضل محفوظة طول ما الاشتراك شغال.",
        "لو الاشتراك أو التجربة انتهت، الحساب بيتوقف، والبيانات بتفضل محفوظة ٩٠ يوم عشان صاحب العيادة يقدر يجدد أو يصدّرها، وبعدها بتتمسح، إلا لو صاحب العيادة طلب المسح قبل كده.",
        "النسخ الاحتياطية بتتمسح أوتوماتيك بعد حوالي ٣٥ يوم.",
        "ممكن نحتفظ ببيانات أقل لمدة أطول لو قانون (زي قوانين الضرايب والفواتير) بيطلب ده.",
      ],
    },
    {
      h: "٩. حقوقك",
      p: [
        "من حقك تعرف إيه بياناتك اللي عندنا، وتاخد نسخة منها، وتصححها، وتطلب مسحها، وتعترض أو تسحب موافقتك، وتقفل حسابك.",
        "المرضى اللي عايزين يستخدموا حقوقهم يتواصلوا مع العيادة مباشرة لأنها المتحكم في بياناتهم، وإحنا بنساعد العيادة تنفذ الطلب بسرعة.",
        "بنرد على الطلبات في أقرب وقت وفي المدد اللي القانون بيحددها. ومن حقك تقدم شكوى لجهة حماية البيانات في بلدك (مركز حماية البيانات الشخصية في مصر، أو سدايا في السعودية).",
      ],
    },
    {
      h: "١٠. الكوكيز",
      p: [
        "بنستخدم كوكيز ضرورية بس: كوكي تسجيل الدخول، وكوكي اللغة اللي اخترتها. مفيش كوكيز إعلانات ولا تتبع من أطراف تالتة على الموقع أو التطبيق.",
      ],
    },
    {
      h: "١١. الأطفال",
      p: [
        "النظام للعيادات وفرقها، مش للأطفال. بيانات المرضى الأطفال بتسجلها العيادة، والعيادة مسؤولة عن موافقة ولي الأمر.",
      ],
    },
    {
      h: "١٢. التغييرات والتواصل",
      p: [
        "لو غيّرنا السياسة دي تغيير مهم، هنبلغ أصحاب العيادات قبلها بوقت كافي، وهنحدّث تاريخ «آخر تحديث» فوق.",
        `لأي سؤال أو طلب بخصوص الخصوصية كلمنا على واتساب ${WA} أو من صفحة «تواصل معنا».`,
      ],
    },
  ],
};

const enPrivacy: Doc = {
  title: "Privacy policy",
  intro:
    "KeClinic is cloud clinic management software from KeFamily, at keclinic.online and app.keclinic.online. This policy explains plainly what data we handle, why, where it is stored, who can access it and how to use your rights. We follow the applicable data protection laws, including Egypt's Law No. 151 of 2020 and its executive regulations, and Saudi Arabia's Personal Data Protection Law (PDPL).",
  sections: [
    {
      h: "1. Who does what",
      p: [
        "Patient data: the clinic is the controller of its patients' data and decides what is recorded and why. KeClinic is a processor that handles this data only on the clinic's instructions, to provide the service, and for no other purpose.",
        "Account data: for the data of system users (the clinic owner and team) and website visitors, KeClinic is the controller.",
      ],
    },
    {
      h: "2. Data we handle",
      p: [
        "Account data: name, email, profile picture if you sign in with Google, a hashed password if you sign up with email, and your role and permissions in the clinic.",
        "Clinic data: name, country, city and phone, plus services, prices, invoices, payments, cash drawer, expenses and stock.",
        "Patient data the clinic enters: name, phone, gender, date of birth and source, appointments, visits, invoices, packages, and any notes the clinic records. Health data is sensitive data and gets stronger protection.",
        "Technical data: IP address, browser type, sign-in logs and an audit log, for security and abuse prevention.",
      ],
    },
    {
      h: "3. Google sign-in",
      p: [
        "If you sign in with Google we receive only your name, email address and profile picture, and use them to create your account or sign you in. We do not access your Gmail, Drive, Calendar or any other Google data, and we never sell or share this information. Our use of information received from Google APIs adheres to the Google API Services User Data Policy, including the Limited Use requirements.",
      ],
    },
    {
      h: "4. Why we use data, and on what basis",
      p: [
        "To run the system and provide the service the clinic subscribes to (performance of our contract with the clinic).",
        "To give support, answer your questions and tell you about important changes to the service.",
        "To keep the system secure and prevent fraud and unauthorised use (legitimate interest and legal obligation).",
        "Recording patient data, especially health data, is the clinic's responsibility: the clinic obtains the patient's consent or relies on the appropriate legal basis under its local law.",
        "We do not use patient data for advertising, we never sell it, and we do not use it to train AI models.",
        "AI assistant (optional): off by default and switched on only by the clinic owner. When a doctor presses \"Summarize\" on a patient file, we send the recorded medical history (diagnoses, treatments, medications, allergies, age and sex) to Anthropic (the Claude model) to return a summary to the doctor. We never send the patient's name, phone, email, date of birth or photos. Anthropic does not use this data to train its models and keeps it only for a limited time for safety purposes under its commercial terms. The summary assists the doctor and does not replace their clinical judgement.",
      ],
    },
    {
      h: "5. Where data is stored",
      p: [
        "The main server running the system and database is currently in France (EU) with Hostinger, and backups are stored with Cloudflare R2 in Europe. This means data is transferred to and stored outside Egypt and Saudi Arabia.",
        "We protect these transfers with contracts with our providers and the security measures in section 7, and we complete the permits and steps local laws require for cross-border transfers. If a clinic needs in-country storage, contact us.",
      ],
    },
    {
      h: "6. Who can access data",
      p: [
        "The clinic's own team, according to the roles and permissions the clinic owner sets.",
        "Service providers we rely on, only as far as needed: Hostinger (hosting), Cloudflare (protection, DNS and backup storage), Google (sign-in, for those who choose it), and Anthropic (the AI assistant, only for clinics that turn it on; processed in the United States).",
        "KeClinic staff, when needed for support or security, under confidentiality.",
        "Competent authorities, where the law or a court order requires it.",
        "We never sell data or share it with anyone for marketing.",
      ],
    },
    {
      h: "7. Security",
      p: [
        "Each clinic's data is isolated; no other clinic can reach it.",
        "All traffic is encrypted (HTTPS), passwords are stored hashed, and the server sits behind a firewall and Cloudflare.",
        "A database backup every day, stored away from the main server and encrypted at rest.",
        "Important changes are logged with who made them and when.",
        "If a breach affects data, we tell the clinic without undue delay and notify the authorities and affected people within the deadlines the law sets (for example within 72 hours for the regulator).",
      ],
    },
    {
      h: "8. Retention",
      p: [
        "Clinic data is kept while the subscription is active.",
        "If the subscription or trial ends, the account is paused and data is kept for 90 days so the owner can renew or export it, then deleted, unless the owner asks for deletion earlier.",
        "Backups are deleted automatically after about 35 days.",
        "Limited data may be kept longer where a law (such as tax and invoicing rules) requires it.",
      ],
    },
    {
      h: "9. Your rights",
      p: [
        "You can ask what data we hold about you, get a copy, correct it, ask for deletion, object or withdraw consent, and close your account.",
        "Patients who want to use their rights should contact their clinic directly, as the clinic controls their data; we help the clinic act on the request quickly.",
        "We answer requests as soon as possible and within legal deadlines. You may also complain to your data protection authority (Egypt's Personal Data Protection Center, or SDAIA in Saudi Arabia).",
      ],
    },
    {
      h: "10. Cookies",
      p: ["We use essential cookies only: the sign-in cookie and the language cookie. There are no advertising or third-party tracking cookies on the website or the app."],
    },
    {
      h: "11. Children",
      p: ["KeClinic is for clinics and their teams, not for children. Data about child patients is recorded by the clinic, which is responsible for the guardian's consent."],
    },
    {
      h: "12. Changes and contact",
      p: [
        "If we change this policy in an important way, we will tell clinic owners in good time beforehand and update the date above.",
        `For any privacy question or request, WhatsApp us on ${WA} or use the contact page.`,
      ],
    },
  ],
};

const arTerms: Doc = {
  title: "الشروط والأحكام",
  intro: "الشروط دي بتنظم استخدامك لكي كلينك. باستخدامك النظام إنت موافق عليها. لو بتستخدمه نيابة عن عيادة، فإنت بتأكد إن ليك صلاحية توافق باسمها، والعيادة هي الطرف الملتزم.",
  sections: [
    { h: "١. الخدمة", p: ["كي كلينك نظام سحابي بيساعد العيادات تدير المواعيد والمرضى والفواتير والخزنة والمخزون والتقارير. بنطوّره باستمرار، وممكن نضيف أو نغيّر مميزات، ولو التغيير بيقلل حاجة أساسية بتستخدمها هنبلغك قبلها.", "كي كلينك أداة إدارية، مش جهاز طبي ومش بيقدم نصيحة طبية. القرارات الطبية مسؤولية الطبيب والعيادة."] },
    { h: "٢. الحساب", p: ["إنت مسؤول عن صحة بيانات التسجيل، وعن سرية بيانات الدخول، وعن كل اللي بيتعمل من حسابك وحسابات فريقك. صاحب العيادة هو اللي بيضيف الأعضاء ويحدد صلاحياتهم. بلغنا فوراً لو شكيت في أي دخول غير مصرح به."] },
    { h: "٣. الاشتراك والدفع", p: ["الاستخدام باشتراك شهري أو سنوي حسب الباقة والسعر المعلنين في صفحة الأسعار وقت الاشتراك. لو غيّرنا الأسعار هنبلغك قبلها بوقت كافي، والسعر الجديد بيتطبق من فترة الاشتراك اللي بعدها.", "لو الاشتراك مدفعش في ميعاده، ممكن الحساب يتوقف مؤقتاً لحد السداد، وبياناتك بتفضل محفوظة زي ما هو موضح في سياسة الخصوصية.", "رسوم الأطراف التالتة زي رسايل واتساب من ميتا بتتحسب حسب الاستخدام، وبنوضحها قبل ما تفعّل الخدمة دي."] },
    { h: "٤. بياناتك وبيانات مرضاك", p: ["البيانات اللي بتدخلها ملك العيادة. إحنا بنعالجها بتعليماتك بس، زي ما هو موضح في سياسة الخصوصية اللي بتعتبر جزء من الشروط دي.", "العيادة مسؤولة إن عندها الأساس القانوني لتسجيل بيانات المرضى (زي موافقتهم)، وإنها بتتعامل معاها حسب القوانين المطبقة عليها.", "تقدر تطلب تصدير بياناتك في أي وقت، وخصوصاً قبل ما تلغي الاشتراك."] },
    { h: "٥. الاستخدام المقبول", p: ["ممنوع استخدام النظام في أي حاجة مخالفة للقانون، أو رفع محتوى ضار، أو محاولة اختراقه أو تعطيله أو الضغط عليه بشكل غير طبيعي، أو محاولة الوصول لبيانات عيادة تانية، أو إعادة بيع الخدمة من غير اتفاق مكتوب معانا."] },
    { h: "٦. الملكية", p: ["النظام وتصميمه والكود بتاعه ملك كي كلينك وعيلة KeFamily. الاشتراك بيديك حق استخدام الخدمة طول مدته، ومش بينقل أي ملكية."] },
    { h: "٧. التوفر والمسؤولية", p: ["بنعمل كل اللي نقدر عليه عشان النظام يفضل شغال وبياناتك محمية، ومعانا نسخ احتياطية يومية. ممكن يحصل توقف قصير للصيانة أو لأسباب خارجة عن إرادتنا، وهنحاول نبلغك بالصيانة المخططة قبلها.", "الخدمة بتتقدم «زي ما هي». في حدود اللي القانون بيسمح بيه، مسؤوليتنا الكاملة عن أي مطالبة محدودة بقيمة اللي دفعته لنا آخر ٣ شهور، ومش بنكون مسؤولين عن الخسائر غير المباشرة زي فوات الربح."] },
    { h: "٨. الإلغاء والإيقاف", p: ["تقدر تلغي اشتراكك في أي وقت، والإلغاء بيسري من آخر الفترة المدفوعة.", "إحنا ممكن نوقف الحساب لو حصلت مخالفة واضحة للشروط دي، وده بعد ما نبلغك ونديك فرصة تصلحها، إلا لو المخالفة بتعرض النظام أو بيانات عيادات تانية لخطر فوري."] },
    { h: "٩. تعديل الشروط", p: ["لو عدلنا الشروط دي تعديل مهم، هنبلغ أصحاب العيادات قبلها بوقت كافي. استمرارك في الاستخدام بعد كده معناه إنك موافق على الشروط الجديدة."] },
    { h: "١٠. التواصل", p: [`لأي استفسار عن الشروط كلمنا على واتساب ${WA} أو من صفحة «تواصل معنا».`] },
  ],
};

const enTerms: Doc = {
  title: "Terms of service",
  intro: "These terms govern your use of KeClinic. By using it you accept them. If you use it on behalf of a clinic, you confirm you're allowed to accept them for that clinic, and the clinic is the party bound by them.",
  sections: [
    { h: "1. The service", p: ["KeClinic is a cloud system that helps clinics manage appointments, patients, invoices, the cash drawer, stock and reports. We keep improving it and may add or change features; if a change removes something essential you use, we will tell you beforehand.", "KeClinic is an administrative tool, not a medical device, and gives no medical advice. Medical decisions are the responsibility of the doctor and the clinic."] },
    { h: "2. Your account", p: ["You're responsible for accurate sign-up details, for keeping sign-in details private, and for everything done under your and your team's accounts. The clinic owner adds members and sets their permissions. Tell us straight away if you suspect unauthorised access."] },
    { h: "3. Subscription and payment", p: ["Use is by monthly or yearly subscription at the plan and price shown on the pricing page when you subscribe. If we change prices we'll tell you well in advance, and the new price applies from your next subscription period.", "If a subscription isn't paid on time, the account may be paused until it's settled; your data is kept as described in the privacy policy.", "Third-party fees such as Meta's WhatsApp message fees depend on usage and are shown before you switch that service on."] },
    { h: "4. Your data and your patients' data", p: ["The data you enter belongs to the clinic. We process it only on your instructions, as described in the privacy policy, which forms part of these terms.", "The clinic is responsible for having a legal basis to record patient data (such as their consent) and for handling it under the laws that apply to it.", "You can ask to export your data at any time, especially before cancelling."] },
    { h: "5. Acceptable use", p: ["Don't use KeClinic for anything unlawful, upload harmful content, try to break into, disrupt or overload it, try to access another clinic's data, or resell the service without a written agreement with us."] },
    { h: "6. Ownership", p: ["The system, its design and its code belong to KeClinic and KeFamily. A subscription gives you the right to use the service for its term and transfers no ownership."] },
    { h: "7. Availability and liability", p: ["We do everything we reasonably can to keep KeClinic running and your data safe, with daily backups. Short interruptions can happen for maintenance or for reasons outside our control; we try to announce planned maintenance in advance.", "The service is provided \"as is\". As far as the law allows, our total liability for any claim is limited to what you paid us in the last 3 months, and we are not liable for indirect losses such as lost profit."] },
    { h: "8. Cancellation and suspension", p: ["You can cancel at any time; cancellation takes effect at the end of the paid period.", "We may suspend an account for a clear breach of these terms after telling you and giving you a chance to fix it, unless the breach puts the system or other clinics' data at immediate risk."] },
    { h: "9. Changes to these terms", p: ["If we change these terms in an important way, we will tell clinic owners in good time beforehand. Continuing to use KeClinic after that means you accept the new terms."] },
    { h: "10. Contact", p: [`For any question about these terms, WhatsApp us on ${WA} or use the contact page.`] },
  ],
};

export const legal = { ar: { privacy: arPrivacy, terms: arTerms }, en: { privacy: enPrivacy, terms: enTerms } };
