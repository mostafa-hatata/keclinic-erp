import type { FeatureId } from "./features";
import { localizeList, localizeRecord } from "./i18n/merge";
import { ruFeatureGroups, ruFeaturePages } from "./i18n/ru/feature-pages";
import { deFeatureGroups, deFeaturePages } from "./i18n/de/feature-pages";

/**
 * Extra copy for each feature's own page (/features/<id>): menu group, search title and description,
 * FAQ, and related blog articles. Keyed by FeatureId, so a feature added to features.ts without an
 * entry here fails the typecheck.
 */
export type FeatureGroup = "frontdesk" | "clinical" | "money" | "growth";

export type GroupEntry = { key: FeatureGroup; ar: { name: string; body: string }; en: { name: string; body: string } };

const baseGroups: GroupEntry[] = [
  { key: "frontdesk", ar: { name: "المواعيد والاستقبال", body: "من الحجز لحد ما المريض يدخل للدكتور" }, en: { name: "Appointments & front desk", body: "From booking to the doctor's room" } },
  { key: "clinical", ar: { name: "المرضى والملف الطبي", body: "كل اللي الدكتور محتاج يعرفه" }, en: { name: "Patients & medical record", body: "Everything the doctor needs to know" } },
  { key: "money", ar: { name: "الفلوس والمخزون", body: "فواتير وخزنة ومخزون وأرباح" }, en: { name: "Money & stock", body: "Invoices, cash, stock and profit" } },
  { key: "growth", ar: { name: "النمو والفريق", body: "مرضى جداد، رجوع، فريق وتكاملات" }, en: { name: "Growth & team", body: "New patients, recalls, team and integrations" } },
];

export const featureGroups = localizeList(baseGroups, "key", ruFeatureGroups, deFeatureGroups);

export type FeaturePageCopy = { title: string; description: string; faq: { q: string; a: string }[] };
type Copy = FeaturePageCopy;
export type FeaturePage = { group: FeatureGroup; posts: string[]; ar: Copy; en: Copy };

const basePages: Record<FeatureId, FeaturePage> = {
  calendar: {
    group: "frontdesk",
    posts: ["reduce-clinic-no-shows", "pregnancy-follow-up-scheduling", "clinic-front-desk-checklist"],
    ar: {
      title: "برنامج مواعيد عيادات بدون تعارض للدكاترة والأجهزة · كي كلينك",
      description: "كالندر عيادات بعمود لكل دكتور وجهاز وغرفة، بيمنع الحجز المتعارض ويحترم مواعيد شغل كل دكتور، وبيسجل الغياب وسببه. لعيادات مصر والسعودية.",
      faq: [
        { q: "ينفع أحجز الكرسي أو جهاز السونار أو الليزر مع الدكتور؟", a: "أيوه، كل جهاز أو غرفة أو كرسي ليه عمود في الكالندر، والخدمة بتحجز الدكتور والجهاز مع بعض، والنظام بيرفض أي حجز بيتعارض." },
        { q: "النظام بيعرف مواعيد شغل كل دكتور؟", a: "أيوه، كل دكتور ليه مواعيد شغل حتى لو على فترتين، والحجز برا مواعيده مش بيتعرض في الحجز أونلاين." },
        { q: "بيسجل الغياب؟", a: "أيوه، كل ميعاد ليه حالة (مؤكد، وصل، في الجلسة، خلص، غياب) وسبب الغياب أو الإلغاء بيتسجل على ملف المريض." },
      ],
    },
    en: {
      title: "Clash-free clinic appointment software for doctors and devices · KeClinic",
      description: "A clinic calendar with a column per doctor, device and room that refuses clashing bookings, respects each doctor's hours and records no-shows. For clinics in Egypt and Saudi Arabia.",
      faq: [
        { q: "Can I book the chair, ultrasound or laser with the doctor?", a: "Yes. Every device, room or chair has its own calendar column; a service books the doctor and the device together, and clashing bookings are refused." },
        { q: "Does it know each doctor's working hours?", a: "Yes. Each doctor has working hours, split shifts included, and times outside them are never offered for online booking." },
        { q: "Does it record no-shows?", a: "Yes. Every appointment has a status (confirmed, arrived, in session, done, no-show), and no-show or cancellation reasons are saved to the patient file." },
      ],
    },
  },
  reception: {
    group: "frontdesk",
    posts: ["clinic-front-desk-checklist", "pediatric-clinic-vaccine-reminders", "clinic-daily-cash-closing"],
    ar: {
      title: "شاشة استقبال للعيادة وطابور بأرقام وشاشة انتظار للتليفزيون · كي كلينك",
      description: "شاشة واحدة للاستقبال: مواعيد النهارده، تسجيل الوصول برقم في الطابور، كشف بدون ميعاد، حجز سريع وتحصيل، وشاشة انتظار على التليفزيون بتنادي الرقم الجاي.",
      faq: [
        { q: "شاشة الانتظار محتاجة جهاز مخصوص؟", a: "لأ، أي تليفزيون فيه متصفح أو كمبيوتر صغير متوصل بيه يفتح صفحة شاشة الانتظار وخلاص." },
        { q: "المريض اللي من غير ميعاد بيتسجل إزاي؟", a: "من شاشة الاستقبال بتسجله walk-in عند أقرب دكتور فاضي، وبياخد رقم في الطابور زي أي مريض." },
      ],
    },
    en: {
      title: "Clinic front desk screen, numbered queue and waiting-room TV · KeClinic",
      description: "One screen for reception: today's appointments, check-in with a queue number, walk-ins, quick booking and payment, plus a waiting-room TV display that calls the next number.",
      faq: [
        { q: "Does the waiting-room screen need special hardware?", a: "No. Any TV with a browser, or a small computer connected to it, opens the waiting-room page." },
        { q: "How are walk-ins handled?", a: "Reception adds them as walk-ins with the nearest free doctor from the front desk screen, and they get a queue number like everyone else." },
      ],
    },
  },
  booking: {
    group: "frontdesk",
    posts: ["clinic-website-that-books", "whatsapp-booking-for-clinics"],
    ar: {
      title: "حجز أونلاين للعيادات وبوابة للمريض · كي كلينك",
      description: "لينك حجز للعيادة تحطه في البايو والإعلانات وجوجل: المريض يختار الخدمة والدكتور والوقت من الأوقات الفاضية بس، وليه بوابة يشوف فيها مواعيده وباكدجاته وفواتيره.",
      faq: [
        { q: "المريض ممكن يحجز في وقت محجوز؟", a: "لأ، صفحة الحجز بتعرض الأوقات الفاضية فعلاً بس، وبتحترم مواعيد شغل الدكتور والأجهزة." },
        { q: "أحط لينك الحجز فين؟", a: "في بايو إنستجرام وتيك توك، وفي إعلاناتك بكود الحملة، وفي صفحة جوجل، وفي ردود الواتساب." },
        { q: "المريض بيدخل البوابة إزاي؟", a: "بلينك خاص بيه بيوصله من العيادة، ومنه يشوف مواعيده وفواتيره وروشتاته." },
      ],
    },
    en: {
      title: "Online booking for clinics and a patient portal · KeClinic",
      description: "A booking link for your bio, ads and Google: patients pick the service, doctor and time from genuinely free slots, and get a portal with their appointments, packages and invoices.",
      faq: [
        { q: "Can a patient book an occupied slot?", a: "No. The booking page only shows genuinely free slots and respects doctor and device hours." },
        { q: "Where should I put the booking link?", a: "In your Instagram and TikTok bio, in ads with a campaign code, on your Google profile and in WhatsApp replies." },
        { q: "How do patients open their portal?", a: "With a private link the clinic sends them, where they see their visits, invoices and prescriptions." },
      ],
    },
  },
  billing: {
    group: "money",
    posts: ["clinic-net-profit-calculation", "zatca-e-invoicing-clinics"],
    ar: {
      title: "فواتير العيادة والدفع الجزئي وديون المرضى · كي كلينك",
      description: "فاتورة واحدة للخدمات والمنتجات والباكدجات، بخصم وضريبة، ودفع جزئي بأكتر من طريقة (كاش، فيزا، إنستاباي، محافظ)، وديون المرضى في مكان واحد.",
      faq: [
        { q: "بيدعم ضريبة القيمة المضافة في السعودية؟", a: "أيوه، الضريبة ١٥٪ بتتحط تلقائياً للعيادات في السعودية." },
        { q: "ينفع المريض يدفع جزء دلوقتي والباقي بعدين؟", a: "أيوه، كل دفعة بتتسجل بطريقتها، والمتبقي بيظهر على ملف المريض وفي تقرير الديون." },
      ],
    },
    en: {
      title: "Clinic invoicing, partial payments and patient balances · KeClinic",
      description: "One invoice for services, products and packages, with discounts and tax, partial payments by any method (cash, card, InstaPay, wallets), and every patient balance in one place.",
      faq: [
        { q: "Does it handle Saudi VAT?", a: "Yes. 15% VAT is applied automatically for clinics in Saudi Arabia." },
        { q: "Can a patient pay part now and the rest later?", a: "Yes. Each payment is recorded with its method, and the balance shows on the patient file and in the balances report." },
      ],
    },
  },
  cash: {
    group: "money",
    posts: ["clinic-daily-cash-closing", "clinic-net-profit-calculation"],
    ar: {
      title: "خزنة العيادة اليومية: فتح وقفل الوردية ومعرفة العجز · كي كلينك",
      description: "افتح الوردية برصيد، وكل دفعة كاش ومصروف بيتسجل عليها، ووقت القفل النظام بيحسب العجز أو الزيادة باسم المسؤول، مع ملخص التحصيل حسب طريقة الدفع.",
      faq: [
        { q: "الفيزا وإنستاباي بيدخلوا الخزنة؟", a: "لأ، بيتسجلوا بطريقة دفعهم في ملخص التحصيل، والخزنة بتحسب الكاش بس عشان العدّ يبقى صح." },
        { q: "أقدر أشوف الورديات اللي فاتت؟", a: "أيوه، فيه سجل لكل وردية بالرصيد والتحصيل والمصروفات والفرق واسم اللي قفلها." },
      ],
    },
    en: {
      title: "Daily clinic cash drawer: open and close shifts, find shortages · KeClinic",
      description: "Open a shift with a float, record every cash payment and expense against it, and at closing KeClinic shows any shortage or overage against a name, with collections by payment method.",
      faq: [
        { q: "Do card and InstaPay payments go in the drawer?", a: "No. They're recorded by method in the collections summary; the drawer counts cash only so the count is right." },
        { q: "Can I see past shifts?", a: "Yes. There's a history of every shift with float, collections, expenses, difference and who closed it." },
      ],
    },
  },
  payments: {
    group: "money",
    posts: ["reduce-clinic-no-shows", "clinic-daily-cash-closing"],
    ar: {
      title: "دفع أونلاين للعيادة: عربون وباقات بفوري وإنستاباي والتقسيط · كي كلينك",
      description: "لينك دفع للعربون والباقات وباقي الفواتير بالكارت والمحافظ وكود فوري وإنستاباي، وتقسيط valU وتابي وتمارا، والدفعة تتسجل لوحدها على حساب العيادة.",
      faq: [
        { q: "الفلوس بتروح فين؟", a: "على حساب العيادة نفسها عند Paymob أو فوري أو حسابك في إنستاباي. كي كلينك مش بيمسك فلوس ومش بياخد عمولة على الدفع، ورسوم شركة الدفع حسب عقدك معاها." },
        { q: "إزاي إنستاباي بيتأكد؟", a: "المريض بيكتب العنوان أو الرقم اللي حوّل منه ويرفع صورة التحويل. الـ AI بيقرا المبلغ والحساب المحوّل عليه والتاريخ ورقم العملية ويقولك لو فيه حاجة مش مظبوطة أو رقم عملية متكرر، وانت بتأكد بعد ما تشوف تطبيق البنك. وتقدر تخليه يأكد لوحده لما كل حاجة تطابق." },
        { q: "المريض يقدر يقسّط؟", a: "أيوه، لو مفعّل valU أو سهولة أو سيمبل أو أمان في مصر، أو تابي أو تمارا في السعودية، على حساب Paymob بتاعك، هيظهروا للمريض في صفحة الدفع." },
      ],
    },
    en: {
      title: "Online payments for clinics: deposits and packages by Fawry, InstaPay and installments · KeClinic",
      description: "Payment links for deposits, packages and invoice balances by card, wallet, Fawry code and InstaPay, with valU, Tabby and Tamara installments, recorded by themselves in the clinic's own account.",
      faq: [
        { q: "Where does the money go?", a: "To the clinic's own account at Paymob or Fawry, or your InstaPay account. KeClinic never holds the money and takes no cut of payments; the payment company's fees follow your contract with them." },
        { q: "How is InstaPay checked?", a: "The patient enters the address or number they paid from and uploads the transfer screenshot. AI reads the amount, receiver, date and transaction number and tells you if something is off or the number was used before; you confirm after checking your bank app, or let clean matches confirm themselves." },
        { q: "Can patients pay in installments?", a: "Yes. If valU, Souhoola, Sympl or Aman in Egypt, or Tabby or Tamara in Saudi Arabia, are turned on in your Paymob account, patients see them on the payment page." },
      ],
    },
  },
  inventory: {
    group: "money",
    posts: ["clinic-inventory-expiry", "pediatric-clinic-vaccine-reminders", "clinic-net-profit-calculation"],
    ar: {
      title: "مخزون العيادة بالصلاحية والباتشات وخصم تلقائي مع الجلسة · كي كلينك",
      description: "مخزن لكل تخصص، باتشات بتاريخ صلاحية وصرف الأقرب انتهاءً أولاً، خامات بتتخصم مع كل جلسة، تنبيهات النواقص، وأوامر شراء من الموردين.",
      faq: [
        { q: "الخامات بتتخصم لوحدها؟", a: "أيوه، بتربط كل خدمة بالخامات اللي بتستهلكها، ولما الزيارة تخلص الخامات بتتخصم من مخزن التخصص." },
        { q: "بيحذرني قبل الصلاحية ما تنتهي؟", a: "أيوه، فيه تنبيه للباتشات اللي قربت صلاحيتها وللأصناف اللي نزلت تحت الحد الأدنى." },
        { q: "لو الدكتور استخدم أكتر أو أقل من المعتاد؟", a: "بعد ما الزيارة تخلص، الدكتور بيعدّل الكمية اللي استخدمها فعلاً من الكالندر. الزيادة بتتخصم والفرق بيرجع المخزن، ولو الزيارة صرفت أكتر من الموجود بتظهر علامة حمرا في الاستقبال." },
      ],
    },
    en: {
      title: "Clinic inventory with batches, expiry and automatic deduction · KeClinic",
      description: "A store per specialty, batches with expiry dates and first-expiry-first-out, consumables deducted with each session, low-stock alerts and supplier purchase orders.",
      faq: [
        { q: "Are consumables deducted automatically?", a: "Yes. Link each service to what it uses; when the visit is completed, consumables are deducted from that specialty's store." },
        { q: "Will it warn me before stock expires?", a: "Yes. There are alerts for batches nearing expiry and items below their minimum." },
        { q: "What if the doctor used more or less than usual?", a: "Once the visit is done, the doctor corrects the amount actually used from the calendar. Extra is deducted and the rest goes back to stock, and a visit that used more than was in stock is flagged on the front desk." },
      ],
    },
  },
  packages: {
    group: "money",
    posts: ["physiotherapy-patient-dropout", "session-packages-guide", "patient-recall-intervals"],
    ar: {
      title: "باكدجات جلسات بالمتبقي: علاج طبيعي، ليزر، تغذية · كي كلينك",
      description: "بيع باكدج ١٠ جلسات علاج طبيعي أو ٦ جلسات ليزر أو متابعات تغذية، والجلسة بتتخصم أوتوماتيك مع الزيارة، والمريض والاستقبال عارفين المتبقي، وتقرير للجلسات المدفوعة اللي لسه متاخدتش.",
      faq: [
        { q: "الجلسة بتتخصم إمتى؟", a: "لما الزيارة تخلص، أوتوماتيك، من غير ما الاستقبال يفتكر." },
        { q: "ينفع باكدج لأي خدمة؟", a: "أيوه، أي عدد جلسات لأي خدمة: علاج طبيعي، ليزر، متابعات تغذية، جلسات نفسية، زيارات تقويم وغيرها." },
      ],
    },
    en: {
      title: "Session packages with what's left: physio, laser, nutrition · KeClinic",
      description: "Sell a 10-session physio, 6-session laser or nutrition follow-up package, sessions are used automatically with each visit, patients and reception see what's left, and a report shows prepaid sessions not yet taken.",
      faq: [
        { q: "When is a session deducted?", a: "Automatically when the visit is completed, without reception having to remember." },
        { q: "Can any service be a package?", a: "Yes. Any number of sessions for any service: physiotherapy, laser, nutrition follow-ups, therapy sessions, ortho visits and more." },
      ],
    },
  },
  medical: {
    group: "clinical",
    posts: ["dental-treatment-plan-follow-through", "pregnancy-follow-up-scheduling", "before-after-content-consent"],
    ar: {
      title: "ملف طبي إلكتروني لكل تخصص: روشتات وعلامات حيوية وخريطة أسنان · كي كلينك",
      description: "ملف طبي للعيادات: خريطة أسنان FDI وخطة علاج، سجل تجميل بالمنطقة والمنتج والوحدات واللوت، روشتات وعلامات حيوية، صور قبل وبعد، وملخص قبل الكشف.",
      faq: [
        { q: "مين يشوف الملف الطبي؟", a: "الفريق الطبي بس (المالك والمدير والدكتور). الاستقبال والمحاسب مش بيشوفوه." },
        { q: "ينفع أعدّل أو أمسح حاجة اتكتبت؟", a: "مفيش حاجة بتتمسح. التعديل بيتشطب ويفضل ظاهر ومتسجل باسم اللي عمله، زي أي سجل طبي مظبوط." },
        { q: "الصور بتتحفظ فين؟", a: "على ملف المريض جوه النظام، وبتدخل في النسخة الاحتياطية اليومية، والفريق الطبي بس اللي يشوفها." },
      ],
    },
    en: {
      title: "Medical records per specialty: prescriptions, vitals, tooth chart · KeClinic",
      description: "Medical records for clinics: an FDI dental chart and treatment plan, an aesthetics log with area, product, units and lot, prescriptions and vitals, before/after photos and a pre-visit brief.",
      faq: [
        { q: "Who can see the medical record?", a: "Clinical staff only (owner, admin and doctors). Reception and accountants can't." },
        { q: "Can entries be edited or deleted?", a: "Nothing is deleted. A correction strikes the entry out, keeps it visible and logs who did it, like any proper medical record." },
        { q: "Where are photos stored?", a: "On the patient file inside KeClinic, included in the daily backup, and visible to clinical staff only." },
      ],
    },
  },
  ai: {
    group: "clinical",
    posts: ["meta-conversions-api-clinics"],
    ar: {
      title: "مساعد ذكاء اصطناعي للعيادة: كشف بالصوت ومدير مالي · كي كلينك",
      description: "الدكتور يقول الكشف بصوته والسيستم يكتب الملاحظات والروشتة، ومساعد ترد عليه من أرقام عيادتك، وتقرير مالي كل أسبوع. من غير ما أسماء المرضى أو تليفوناتهم تتبعت للذكاء الاصطناعي.",
      faq: [
        { q: "بيتبعت إيه بالظبط؟", a: "اللي محتاجه عشان يرد بس: الكلام اللي الدكتور قاله، أو الأرقام (الإيراد والكشوفات والخدمات)، أو التاريخ الطبي للملخص. من غير اسم أو تليفون أو إيميل أو تاريخ ميلاد أو صور المريض، والمريض بيظهر برقم بس." },
        { q: "الكلام بيتحول لكتابة إزاي؟", a: "في المتصفح نفسه (Chrome أو Edge أو Safari) وانت بتتكلم، وبعدين المساعد يرتب الكشف والروشتة وانت تراجع قبل الحفظ. تقدر تكتب بإيدك كمان." },
        { q: "بيكلف كام؟", a: "إضافة بتتحسب لكل دكتور: ١٤٩ ج.م في الشهر في مصر أو ٢٩ ر.س في السعودية، وبتتضاف لأي باقة. فيها الكشف بالصوت والمساعد والتقرير المالي والملخص، والحصة الشهرية لكل شخص تكفي حوالي ٤٨٠ كشف بالصوت." },
      ],
    },
    en: {
      title: "AI assistant for clinics: voice visit notes and a financial manager · KeClinic",
      description: "The doctor speaks and the system writes the visit note and prescription, an assistant answers from your clinic's numbers, and a weekly money report. Patient names and phones are never sent to the AI.",
      faq: [
        { q: "What exactly is sent?", a: "Only what's needed to answer: what the doctor said, the numbers (revenue, visits, services), or the medical history for a summary. Never the patient's name, phone, email, birth date or photos; patients appear only as an id." },
        { q: "How does speech become text?", a: "Inside the browser (Chrome, Edge or Safari) while you speak. Then the assistant sorts out the visit note and prescription and you check it before saving. You can also type." },
        { q: "What does it cost?", a: "An add-on priced per doctor: EGP 149 a month in Egypt or SAR 29 in Saudi Arabia, on top of any plan. It includes voice notes, the assistant, the weekly report and history summaries; each person's monthly allowance covers about 480 voice notes." },
      ],
    },
  },
  crm: {
    group: "growth",
    posts: ["patient-recall-intervals", "pediatric-clinic-vaccine-reminders", "clinic-ad-roi-per-patient"],
    ar: {
      title: "CRM للعيادات: ليدز ومتابعة ورجوع المرضى وعائد الحملات · كي كلينك",
      description: "CRM معمول للعيادات: ليدز بمراحل لحد ما تبقى مرضى، مهام متابعة، قواعد رجوع لكل تخصص، شرائح مرضى، وعائد كل مصدر وحملة إعلانية من الفواتير الحقيقية.",
      faq: [
        { q: "إيه الفرق بينه وبين أي CRM عادي؟", a: "مربوط بالكالندر والفواتير والملف الطبي، فبيعرف مين ميعاد رجوعه جه، وكل حملة جابت كام مريض دفع فعلاً." },
        { q: "بيبعت رسايل واتساب لوحده؟", a: "بيطلعلك المهام كل يوم، وتبعت لكل مريض من زرار الواتساب برسالة جاهزة بضغطة." },
      ],
    },
    en: {
      title: "Clinic CRM: leads, follow-ups, recalls and campaign return · KeClinic",
      description: "A CRM built for clinics: a lead pipeline to patient, follow-up tasks, recall rules per specialty, patient segments, and the return on each source and ad campaign from real invoices.",
      faq: [
        { q: "How is it different from a generic CRM?", a: "It's tied to the calendar, invoices and medical record, so it knows who is due back and how many paying patients each campaign brought." },
        { q: "Does it send WhatsApp messages on its own?", a: "It lists the tasks each day, and you message each patient from the WhatsApp button with a ready-made text in one tap." },
      ],
    },
  },
  reports: {
    group: "money",
    posts: ["clinic-net-profit-calculation", "clinic-ad-roi-per-patient"],
    ar: {
      title: "تقارير العيادة: الإيراد حسب الدكتور والخدمة والمصدر وصافي الربح · كي كلينك",
      description: "تقارير بتجاوب على أسئلة صاحب العيادة: أنهي دكتور وخدمة ومصدر بيدخّلوا أكتر، المصروفات، صافي الربح، والتحصيل حسب طريقة الدفع.",
      faq: [
        { q: "التقارير بتحسب العمولات والمصروفات؟", a: "أيوه، صافي الربح بيطلع بعد المصروفات، والعمولات بتتحسب لكل دكتور." },
        { q: "أقدر أعرف إنستجرام جاب كام؟", a: "أيوه، كل مريض متسجل بمصدره، والإيراد بيتقسم حسب المصدر والحملة." },
      ],
    },
    en: {
      title: "Clinic reports: revenue by doctor, service and source, and net profit · KeClinic",
      description: "Reports that answer an owner's questions: which doctor, service and source bring in the most, expenses, net profit, and collections by payment method.",
      faq: [
        { q: "Do reports include commissions and expenses?", a: "Yes. Net profit is shown after expenses, and commissions are calculated per doctor." },
        { q: "Can I see what Instagram brought in?", a: "Yes. Every patient has a source, and revenue is split by source and campaign." },
      ],
    },
  },
  patients: {
    group: "clinical",
    posts: ["patient-recall-intervals", "reduce-clinic-no-shows"],
    ar: {
      title: "ملف المريض الكامل: زيارات وفواتير وباكدجات ومصدره · كي كلينك",
      description: "كل حاجة عن المريض في صفحة واحدة: زياراته وفواتيره وباكدجاته واللي عليه وغيابه ومصدره وملفه الطبي ومتابعاته، وزرار واتساب يفتح الشات على طول.",
      faq: [
        { q: "أقدر أنقل مرضايا من Excel؟", a: "أيوه. من صفحة المرضى اضغط «استيراد»، نزّل التيمبليت أو ارفع ملفك القديم، وهتشوف الجداد والمكرر والأخطاء قبل ما يتحفظوا. والمكرر بيتعرف بالموبايل حتى لو مكتوب بشكل مختلف. ولو محتاج مساعدة فريقنا معاك." },
        { q: "البحث بيبقى إزاي؟", a: "بالاسم أو رقم الموبايل من أي مكان في النظام." },
      ],
    },
    en: {
      title: "Complete patient profiles: visits, invoices, packages and source · KeClinic",
      description: "Everything about a patient on one page: visits, invoices, packages, balance, no-shows, source, medical record and follow-ups, with a WhatsApp button that opens the chat.",
      faq: [
        { q: "Can I import my patients from Excel?", a: "Yes. On the Patients page press Import, download the template or upload your old file, and you see new patients, duplicates and errors before anything is saved. Duplicates are matched by mobile number even when it's written differently. Our team can help too." },
        { q: "How does search work?", a: "By name or phone number, from anywhere in the app." },
      ],
    },
  },
  team: {
    group: "growth",
    posts: ["polyclinic-management-guide", "doctor-commission-models", "clinic-front-desk-checklist"],
    ar: {
      title: "إدارة فريق العيادة: صلاحيات ومواعيد شغل وعمولات الدكاترة · كي كلينك",
      description: "ضيف الدكاترة والاستقبال والمحاسب بصلاحيات لكل دور، مواعيد شغل لكل دكتور، كل دكتور يشوف مواعيده بس، وعمولات بتتحسب أوتوماتيك على الخدمات والباكدجات.",
      faq: [
        { q: "كام مستخدم ينفع أضيف؟", a: "الباقة الثابتة لحد ٢٥ مستخدم، ولو عندك أكتر كلمنا." },
        { q: "الدكتور يشوف فلوس العيادة؟", a: "لأ، الدكتور بيشوف مواعيده ومرضاه بس. الأرقام للمالك والمدير والمحاسب." },
      ],
    },
    en: {
      title: "Clinic team management: roles, working hours and doctor commissions · KeClinic",
      description: "Add doctors, reception and accountants with role permissions, working hours per doctor, each doctor seeing only their own schedule, and commissions calculated on services and packages.",
      faq: [
        { q: "How many users can I add?", a: "The fixed plan covers up to 25 users; talk to us if you need more." },
        { q: "Can doctors see the clinic's finances?", a: "No. Doctors see their own appointments and patients; the numbers are for owners, admins and accountants." },
      ],
    },
  },
  freelance: {
    group: "growth",
    posts: ["doctor-commission-models"],
    ar: {
      title: "برنامج للدكتور اللي بيشتغل في أكتر من عيادة · كي كلينك",
      description: "حساب واحد للدكتور الفري لانس: أجندة لكل أماكن شغله، أرباح كل مكان في الشهر، لينك حجز شخصي بزرار واتساب، ومشاركة ملف المريض بموافقته بس.",
      faq: [
        { q: "العيادة هتشوف مواعيدي في الأماكن التانية؟", a: "لأ، بيتشارك بس إنك مشغول في الوقت ده عشان ميحصلش تعارض، من غير أي تفاصيل." },
        { q: "ملفات المرضى ملك مين؟", a: "العيادة بتفضل مالكة ملفات مرضاها. والملفات اللي بتكتبها في عيادتك الخاصة على كي كلينك ملكك." },
        { q: "بكام؟", a: "باقة الدكتور الفري لانس بـ ١٩٩ ج.م في الشهر في مصر أو ٥٩ ر.س في السعودية. ولو شغال في عيادات على كي كلينك بس، العيادة هي اللي بتدفع." },
      ],
    },
    en: {
      title: "Software for doctors who work at several clinics · KeClinic",
      description: "One account for freelance doctors: an agenda across workplaces, monthly earnings per place, a personal booking link with WhatsApp, and patient records shared only with consent.",
      faq: [
        { q: "Will a clinic see my appointments elsewhere?", a: "No. Only the fact that you're busy at that time is shared, to prevent clashes, with no details." },
        { q: "Who owns patient records?", a: "Clinics stay the owners of their patients' records. Records you write in your own practice on KeClinic are yours." },
        { q: "What does it cost?", a: "The freelance doctor plan is EGP 199 a month in Egypt or SAR 59 in Saudi Arabia. If you only work at clinics on KeClinic, the clinic pays." },
      ],
    },
  },
  integrations: {
    group: "growth",
    posts: ["whatsapp-booking-for-clinics", "meta-conversions-api-clinics", "zatca-e-invoicing-clinics"],
    ar: {
      title: "Webhooks وAPI لعيادتك: وصّل كي كلينك بأي سيستم",
      description: "Webhooks موقّعة لكل حجز وإلغاء ودفع، ومفاتيح API لموقعك يحجز من جدول الدكاترة. وصّل كي كلينك بـ Zapier وMake وn8n أو أي برنامج.",
      faq: [
        { q: "أقدر أوصّل كي كلينك بـ Zapier أو بموقعي؟", a: "أيوه، من النهارده. من صفحة التكاملات ضيف رابط webhook وكل حجز أو إلغاء أو دفع يوصله لحظياً، أو اعمل مفتاح API لموقعك يحجز من جدول الدكاترة." },
        { q: "عايز تكامل مش موجود؟", a: "كلمنا واتساب وقولنا محتاج إيه، وبنرتب الأولويات حسب طلبات العيادات." },
      ],
    },
    en: {
      title: "Webhooks and API for clinics: connect KeClinic to anything",
      description: "Signed webhooks for every booking, cancellation and payment, and API keys so your website books from doctors' schedules. Connect KeClinic to Zapier, Make, n8n or any system.",
      faq: [
        { q: "Can I connect KeClinic to Zapier or my website?", a: "Yes, today. On the integrations page, add a webhook URL and every booking, cancellation or payment reaches it in real time, or create an API key so your website books from the doctors' schedules." },
        { q: "Need an integration that isn't listed?", a: "Message us on WhatsApp with what you need; we prioritise by what clinics ask for." },
      ],
    },
  },
  waitlist: {
    group: "frontdesk",
    posts: ["reduce-clinic-no-shows", "physiotherapy-patient-dropout"],
    ar: {
      title: "قائمة انتظار للعيادة ومواعيد متكررة للكورسات · كي كلينك",
      description: "سجّل المرضى اللي عايزين ميعاد أقرب، وأول ما ميعاد يتلغى شوف مين يناسبه وابعتله على واتساب. واحجز كورس الجلسات كله مرة واحدة بدون تعارض.",
      faq: [
        { q: "النظام بيعرف مين يناسب الميعاد اللي اتلغى إزاي؟", a: "بيقارن الميعاد بالخدمة والدكتور والأيام والوقت اللي المريض اختارهم في قائمة الانتظار، ويعرضلك المناسبين جنب الميعاد." },
        { q: "ينفع أحجز ١٠ جلسات علاج طبيعي مرة واحدة؟", a: "أيوه، اختار التكرار (كل أسبوع مثلاً) وعدد المرات، والنظام يتأكد إن مفيش ولا ميعاد فيهم عليه تعارض قبل ما يحجز." },
      ],
    },
    en: {
      title: "Clinic waitlist and repeat bookings for courses · KeClinic",
      description: "Keep a list of patients who want an earlier slot; when a visit is cancelled, see who fits and offer it on WhatsApp. Book a whole course of sessions at once, clash-free.",
      faq: [
        { q: "How does it know who fits a cancelled slot?", a: "It matches the slot against the service, doctor, dates and time of day each waitlisted patient picked, and shows the matches next to it." },
        { q: "Can I book 10 physio sessions at once?", a: "Yes. Pick the repeat (every week, say) and the number of times, and every date is checked for clashes before anything is booked." },
      ],
    },
  },
  noshow: {
    group: "frontdesk",
    posts: ["reduce-clinic-no-shows"],
    ar: {
      title: "توقع غياب المرضى عن المواعيد وتقليله · كي كلينك",
      description: "نسبة غياب متوقعة لكل ميعاد من تاريخ المريض وتاريخ عيادتك، بالأسباب. ابعت تأكيد زيادة أو اطلب عربون بضغطة، والمريض يأكد من موبايله، وشوف مين من قائمة الانتظار ياخد مكانه.",
      faq: [
        { q: "النسبة بتتحسب إزاي؟", a: "بنبدأ من غياب المريض نفسه وإلغاءه في آخر لحظة، معدّلة على متوسط عيادتك عشان المريض الجديد ميبانش ١٠٠٪. وبعدين بنزوّد أو نقلل حسب: حاجز من بدري، أول زيارة، حجز أونلاين، أكد ولا لأ، وساعة الميعاد. وكل نسبة معاها أسبابها." },
        { q: "محتاج أعمل حاجة عشان تشتغل؟", a: "لأ. بتشتغل من أول يوم على مواعيدك، وكل ما عيادتك تسجل حضور وغياب أكتر، الأرقام بتبقى أدق." },
        { q: "أطلب عربون إمتى؟", a: "انت بتحدد من أي نسبة. المواعيد اللي فوقها بيظهر جنبها زرار «اطلب عربون» برسالة واتساب جاهزة، والعربون بيتسجل رصيد للمريض ويتخصم من فاتورته." },
      ],
    },
    en: {
      title: "Predict and reduce patient no-shows · KeClinic",
      description: "An expected no-show chance for every visit from the patient's history and your clinic's, with reasons. Send an extra confirmation or ask for a deposit in one tap, let patients confirm from their phone, and see who on the waitlist could take the slot.",
      faq: [
        { q: "How is the chance worked out?", a: "We start from the patient's own no-shows and last-minute cancellations, leaning on your clinic's average so a new patient doesn't read as 100%. Then we adjust for booking far ahead, first visit, online booking, confirmation and the hour of the visit. Every score comes with its reasons." },
        { q: "Do I need to set anything up?", a: "No. It works from day one on your bookings, and gets more accurate as your clinic records more attendance." },
        { q: "When should I ask for a deposit?", a: "You pick the level. Visits above it show an Ask for a deposit button with a ready WhatsApp message; the deposit is saved as patient credit and comes off their bill." },
      ],
    },
  },
  plans: {
    group: "clinical",
    posts: ["dental-treatment-plan-follow-through", "session-packages-guide"],
    ar: {
      title: "خطط علاج وعروض أسعار بموافقة إلكترونية من المريض · كي كلينك",
      description: "اعمل خطة علاج بسعرها لكذا جلسة أو إجراء، وابعتها للمريض على واتساب يوافق ويوقّع من موبايله، وتابع اللي اتعمل واعمل فاتورة بيه.",
      faq: [
        { q: "المريض بيوافق إزاي؟", a: "بيوصله لينك خاص على واتساب، يشوف البنود والسعر ويكتب اسمه ويوقّع بصباعه. أو يوقّع على تابلت العيادة." },
        { q: "ينفع أعمل فاتورة بجزء من الخطة بس؟", a: "أيوه، بتختار البنود اللي اتعملت وتعمل بيها فاتورة بأسعار الخطة، وخصم الخطة بيتقسم عليها بالنسبة." },
      ],
    },
    en: {
      title: "Treatment plans and quotes with patient e-approval · KeClinic",
      description: "Build a priced treatment plan for several sessions or procedures, send it on WhatsApp for the patient to approve and sign on their phone, then track and invoice what's done.",
      faq: [
        { q: "How does the patient approve?", a: "They get a private WhatsApp link, see the items and price, type their name and sign with a finger. Or they sign on the clinic tablet." },
        { q: "Can I invoice part of the plan?", a: "Yes. Pick the items that were done and invoice them at the plan's prices; the plan discount is shared across them in proportion." },
      ],
    },
  },
  consents: {
    group: "clinical",
    posts: ["before-after-content-consent", "whatsapp-broadcast-patients-consent"],
    ar: {
      title: "إقرارات موافقة إلكترونية بتوقيع المريض للعيادات · كي كلينك",
      description: "نماذج إقرار جاهزة للحقن والليزر والأسنان والعلاج الطبيعي والتصوير، يوقّعها المريض على التابلت أو من لينك واتساب، وتتحفظ في ملفه بالتوقيع والوقت.",
      faq: [
        { q: "النماذج الجاهزة قانونية؟", a: "دي نقطة بداية مكتوبة بلغة بسيطة. راجعها مع المستشار القانوني بتاعك وعدّلها، والنص اللي المريض وقّع عليه بيتحفظ زي ما هو." },
        { q: "لو عدّلت النموذج، الإقرارات القديمة بتتغير؟", a: "لأ، كل إقرار بيحفظ نسخة من النص وقت ما اتعمل، فتعديل النموذج مش بيغيّر أي حاجة اتوقعت." },
      ],
    },
    en: {
      title: "Electronic consent forms with patient signatures for clinics · KeClinic",
      description: "Ready consent templates for injectables, laser, dental, physiotherapy and photos, signed on a tablet or from a WhatsApp link and kept on the patient's file with the signature and time.",
      faq: [
        { q: "Are the ready templates legally binding?", a: "They're a plain-language starting point. Review them with your legal adviser and edit them; the exact text the patient signed is kept as it was." },
        { q: "If I edit a template, do old forms change?", a: "No. Each form keeps a copy of the text from when it was created, so editing a template never changes anything already signed." },
      ],
    },
  },
  labs: {
    group: "clinical",
    posts: ["dental-treatment-plan-follow-through", "clinic-net-profit-calculation"],
    ar: {
      title: "متابعة طلبات المعامل وملفات التحاليل والأشعة للمريض · كي كلينك",
      description: "سجّل كل شغل رايح لمعمل أسنان أو تحاليل أو أشعة بميعاد رجوعه وتكلفته، واعرف المتأخر، وارفع النتايج والأشعة على ملف المريض.",
      faq: [
        { q: "مين يشوف التحاليل والأشعة؟", a: "الفريق الطبي بس. الاستقبال يقدر يرفع ويشوف البطاقة وكارت التأمين، لكن مش الملفات الطبية." },
        { q: "أقصى حجم للملف قد إيه؟", a: "لحد ٢٫٥ ميجا لكل ملف، PDF أو صورة." },
      ],
    },
    en: {
      title: "Lab order tracking and patient files for results and scans · KeClinic",
      description: "Log every job sent to a dental lab, medical lab or imaging centre with its due date and cost, see what's late, and upload results and scans to the patient's file.",
      faq: [
        { q: "Who can see lab results and scans?", a: "Clinical staff only. Reception can upload and see ID and insurance cards, but not clinical files." },
        { q: "How large can a file be?", a: "Up to 2.5 MB per file, PDF or image." },
      ],
    },
  },
  insurance: {
    group: "money",
    posts: ["clinic-net-profit-calculation", "zatca-e-invoicing-clinics"],
    ar: {
      title: "إدارة التأمين الطبي ومطالبات شركات التأمين للعيادات · كي كلينك",
      description: "شركات التأمين ونسبة تغطيتها، بوليصة كل مريض، مطالبة بنصيب الشركة من الفاتورة، ومتابعة الموافقة والرفض والدفع والمطالبات المتأخرة.",
      faq: [
        { q: "المريض بيدفع إيه؟", a: "نصيبه بس. لما تعمل مطالبة على الفاتورة، نصيب الشركة بيتحجز ليها، والدفع من الاستقبال أو من رصيد المريض بيكون على الباقي." },
      ],
    },
    en: {
      title: "Medical insurance and claims management for clinics · KeClinic",
      description: "Insurers and their coverage, each patient's policy, claims for the insurer's share from the invoice, and tracking of approvals, rejections, payments and late claims.",
      faq: [
        { q: "What does the patient pay?", a: "Only their share. Once you claim on an invoice, the insurer's share is held for the claim and desk or credit payments cover the rest." },
      ],
    },
  },
  promos: {
    group: "growth",
    posts: ["clinic-marketing-plan", "clinic-ad-roi-per-patient"],
    ar: {
      title: "أكواد خصم للعيادات والعروض والمؤثرين · كي كلينك",
      description: "أكواد خصم بنسبة أو مبلغ، بحد أدنى وأقصى، لعدد مرات أو مرة لكل مريض أو للجداد بس، والخصم والضريبة بيتحسبوا على الفاتورة لوحدهم.",
      faq: [
        { q: "أعرف كل كود جاب كام؟", a: "أيوه، كل كود قدامه عدد مرات استخدامه وإجمالي الخصم اللي اتعمل بيه." },
        { q: "ينفع أكتر من كود على نفس الفاتورة؟", a: "لأ، كود واحد لكل فاتورة، عشان الخصومات متتراكبش." },
      ],
    },
    en: {
      title: "Promo codes for clinic offers and influencers · KeClinic",
      description: "Percent or fixed promo codes with a minimum and a cap, limited uses, once per patient or new patients only; discount and tax are worked out on the invoice.",
      faq: [
        { q: "Can I see what each code brought in?", a: "Yes. Each code shows how many times it was used and the total discount given." },
        { q: "Can an invoice take more than one code?", a: "No, one code per invoice, so discounts never stack." },
      ],
    },
  },
  loyalty: {
    group: "growth",
    posts: ["patient-recall-intervals", "clinic-marketing-plan"],
    ar: {
      title: "نقاط ولاء وترشيحات ورصيد ومقدمات للمرضى · كي كلينك",
      description: "برنامج نقاط على كل دفعة، مكافأة للترشيحات، تحويل النقاط لرصيد، وعربون ودفعات مقدمة بتتسجل رصيد للمريض يدفع بيه أي فاتورة.",
      faq: [
        { q: "المريض بياخد نقاط لما يدفع من رصيده؟", a: "لأ، النقاط على الفلوس الحقيقية بس، عشان النقاط متجيبش نقاط." },
        { q: "العربون بيظهر في الخزنة؟", a: "أيوه، العربون الكاش بيدخل الوردية المفتوحة، ورد الفلوس الكاش بيتخصم منها." },
      ],
    },
    en: {
      title: "Patient loyalty points, referrals, credit and deposits · KeClinic",
      description: "Points on every payment, rewards for referrals, points turned into credit, and deposits and advances kept as patient credit that pays any invoice.",
      faq: [
        { q: "Do patients earn points when paying from credit?", a: "No, points are earned on real money only, so points never earn points." },
        { q: "Do deposits show in the cash drawer?", a: "Yes. Cash deposits go into the open drawer session, and cash refunds come out of it." },
      ],
    },
  },
  directory: {
    group: "growth",
    posts: ["clinic-website-that-books"],
    ar: {
      title: "دليل كي كلينك للمرضى: عيادتك قدام مرضى بيدوروا على تخصصك في مدينتك · كي كلينك",
      description: "اظهر في دليل كي كلينك العام: المرضى بيدوروا بالتخصص والمدينة في مصر والسعودية، بيشوفوا أسعارك وتقييمات زياراتك الحقيقية، وبيحجزوا في جدولك على طول. ضمن الاشتراك.",
      faq: [
        { q: "بدفع زيادة عشان أظهر في الدليل؟", a: "لأ. الظهور في الدليل ضمن اشتراكك في كي كلينك. بتشغّله من الإعدادات، ومحتاج بس يكون الحجز أونلاين شغال." },
        { q: "مين بيقيّم العيادة؟", a: "المرضى اللي زاروك بس، من بوابتهم بعد الزيارة. مفيش تقييمات من ناس ماجوش، والتقييم الوحش بيعمل لك مهمة متابعة." },
        { q: "أعرف منين إن المريض جالي من الدليل؟", a: "الحجز بيظهر في الاستقبال بعلامة «دليل كي كلينك»، وفي الإعدادات بتشوف عدد الحجوزات اللي جت من الدليل في آخر ٣٠ يوم." },
      ],
    },
    en: {
      title: "KeClinic patient directory: get found by patients searching your specialty in your city · KeClinic",
      description: "List your clinic on the public KeClinic directory: patients in Egypt and Saudi Arabia search by specialty and city, see your prices and ratings from real visits, and book straight into your calendar. Included in your subscription.",
      faq: [
        { q: "Do I pay extra to be listed?", a: "No. Being in the directory is part of your KeClinic subscription. Turn it on in Settings; online booking just needs to be on." },
        { q: "Who rates the clinic?", a: "Only patients who visited, from their portal after the visit. Nobody who didn't come can rate you, and a bad rating opens a follow-up task." },
        { q: "How do I know a patient came from the directory?", a: "The booking shows at reception with a KeClinic directory tag, and Settings shows how many bookings the directory brought in the last 30 days." },
      ],
    },
  },
  website: {
    group: "growth",
    posts: ["clinic-website-that-books", "clinic-marketing-plan"],
    ar: {
      title: "عمل موقع لعيادتك بتصميم جاهز ومحتوى لتخصصك · كي كلينك",
      description: "موقع عيادة في دقايق: ٥ تصميمات، ألوانك، نصوص لـ ١١ تخصص، والخدمات والأسعار والدكاترة والمواعيد من البرنامج، مع زرار حجز وفورم بيدخل الحالات على الـCRM.",
      faq: [
        { q: "محتاج أعرف برمجة أو تصميم؟", a: "لأ. بتختار التصميم والألوان، والنصوص بتتكتب حسب تخصصك، والخدمات والأسعار بتتسحب من البرنامج. تقدر تغيّر العنوان والنبذة بكلامك." },
        { q: "لو غيّرت سعر خدمة في البرنامج، الموقع بيتغير؟", a: "أيوه، الموقع بيقرا الخدمات والأسعار والمواعيد من البرنامج على طول، فمش محتاج تعدّل في مكانين." },
        { q: "الحالات اللي بتسيب رقمها بتروح فين؟", a: "بتتسجل حالة جديدة في الـCRM ومعاها المصدر، والاستقبال يقدر يكلمها على طول." },
      ],
    },
    en: {
      title: "Build a clinic website with ready designs and copy for your specialty · KeClinic",
      description: "A clinic website in minutes: 5 designs, your colours, copy for 11 specialties, and services, prices, doctors and hours from the app, with a booking button and a form that sends leads to the CRM.",
      faq: [
        { q: "Do I need to know code or design?", a: "No. You pick the design and colours, the copy is written for your specialty, and services and prices come from the app. You can change the headline and about text in your own words." },
        { q: "If I change a price in the app, does the site change?", a: "Yes. The site reads services, prices and hours from the app, so you never edit two places." },
        { q: "Where do call-me-back requests go?", a: "Each one becomes a new CRM lead with its source, so reception can call right away." },
      ],
    },
  },
  marketing: {
    group: "growth",
    posts: ["clinic-marketing-plan", "utm-links-clinic-campaigns", "clinic-content-ideas", "patient-recall-intervals"],
    ar: {
      title: "أدوات تسويق للعيادات: تقييمات جوجل وQR وفورم وتحليلات · كي كلينك",
      description: "١٠ إضافات تسويق للعيادات: طلب تقييمات جوجل، روابط وQR بتتبع، فورم حالات، خطة سوشيال، تهاني المناسبات، رجوع المنقطعين، وتحليلات المرضى الجداد والرجوع والموقع.",
      faq: [
        { q: "لازم أشترك في الأدوات العشرة؟", a: "لأ، كل أداة بتتشغل لوحدها وتدفع عليها بالشهر، ولو شغّلتهم كلهم بتدفع سعر الباقة بس." },
        { q: "الرسايل بتتبعت إزاي؟", a: "من واتساب العيادة بضغطة لكل مريض والرسالة مكتوبة باسمه، ولو KeChat متوصل تقدر تبعت للكل مرة واحدة." },
        { q: "التقييمات بتروح جوجل كلها؟", a: "أي مريض يقدر يكتب على جوجل. اللي مش مبسوط بيلاقي كمان فورم يوصلك إنت الأول عشان تتواصل معاه." },
      ],
    },
    en: {
      title: "Clinic marketing tools: Google reviews, QR, lead forms and analytics · KeClinic",
      description: "10 marketing add-ons for clinics: Google review requests, tracked links and QR, lead forms, a social planner, holiday greetings, win-back, and analytics for new patients, retention and your website.",
      faq: [
        { q: "Do I have to take all ten tools?", a: "No. Each tool is switched on by itself and billed monthly; with all of them on you pay the bundle price only." },
        { q: "How are messages sent?", a: "From the clinic's WhatsApp in one tap per patient, written with their name. With KeChat connected you can send to everyone at once." },
        { q: "Do all reviews go to Google?", a: "Any patient can review you on Google. Unhappy patients also get a form that reaches you first so you can follow up." },
      ],
    },
  },
  benchmarks: {
    group: "money",
    posts: ["reduce-clinic-no-shows", "patient-recall-intervals"],
    ar: {
      title: "قارن عيادتك بعيادات تخصصك: الإشغال والأسعار والرجوع · كي كلينك",
      description: "شوف نسبة الإشغال ورجوع المرضى والغياب ومتوسط الفاتورة والمرضى الجداد جنب متوسط عيادات تخصصك في مدينتك، وأسعار خدماتك جنب السوق، من غير أسماء.",
      faq: [
        { q: "العيادات التانية هتشوف أرقامي؟", a: "لأ. محدش بيشوف رقم عيادة لوحدها ولا اسمها. بنعرض المتوسط وأحسن ربع بس، وأي رقم لازم يكون محسوب من ٥ عيادات على الأقل." },
        { q: "بتقارنوني بمين بالظبط؟", a: "بعيادات نفس تخصصك في مدينتك. لو مدينتك فيها أقل من ٥ عيادات على كي كلينك، بنقارنك بعيادات تخصصك في بلدك كلها." },
        { q: "أقدر أوقف مشاركة أرقامي؟", a: "أيوه، بضغطة من صفحة المقارنة. ساعتها أرقامك مش بتدخل في المتوسط، ومش هتشوف المقارنة كمان." },
      ],
    },
    en: {
      title: "Benchmark your clinic: occupancy, prices and return rate vs. your specialty · KeClinic",
      description: "See your occupancy, return rate, no-shows, average invoice and new patients next to the middle of clinics in your specialty and city, and your prices next to the market, with no names.",
      faq: [
        { q: "Can other clinics see my numbers?", a: "No. Nobody sees a single clinic's number or name. We show only the middle and the top quarter, and every number comes from at least 5 clinics." },
        { q: "Who am I compared with?", a: "Clinics in your specialty in your city. If your city has fewer than 5 such clinics on KeClinic, we compare you with your specialty across your country." },
        { q: "Can I stop sharing my numbers?", a: "Yes, in one click on the benchmarks page. Your numbers then leave the averages, and you no longer see the comparison either." },
      ],
    },
  },
  "before-after": {
    group: "clinical",
    posts: ["clinic-website-that-books", "clinic-content-ideas"],
    ar: {
      title: "صور قبل وبعد للعيادات بموافقة المريض ونشر على موقعك · كي كلينك",
      description: "اعمل حالات قبل وبعد من صور ملف المريض، واطلب موافقة النشر بتوقيع إلكتروني على واتساب، وانشرها على موقع العيادة بسلايدر من غير اسم المريض.",
      faq: [
        { q: "ينفع أنشر صور مريض من غير موافقته؟", a: "لأ. النشر مش بيشتغل غير بعد ما المريض يوقّع على موافقة النشر، ولو سحب موافقته الصور بتتشال من الموقع فوراً." },
        { q: "اسم المريض بيظهر؟", a: "لأ. الموقع بيعرض الصورتين واسم العلاج ووصف قصير بس، وبيانات الصورة المخفية زي المكان بتتشال." },
        { q: "محتاج موقع العيادة عشان أستخدمها؟", a: "الحالات والموافقات شغالة في الملف الطبي لأي عيادة. النشر على الموقع محتاج إضافة موقع العيادة." },
      ],
    },
    en: {
      title: "Before and after photos for clinics, with consent and website publishing · KeClinic",
      description: "Make before/after cases from the patient's file photos, collect publishing consent with an e-signature on WhatsApp, and show them on your clinic website as a slider, without the patient's name.",
      faq: [
        { q: "Can I publish a patient's photos without consent?", a: "No. Publishing only works once the patient has signed the publishing consent, and if they withdraw it the photos come off the website at once." },
        { q: "Is the patient's name shown?", a: "No. The website shows the two photos, the treatment and a short caption only, and hidden photo data such as location is removed." },
        { q: "Do I need the clinic website to use it?", a: "Cases and consents work in the medical record for every clinic. Publishing on the website needs the Clinic website add-on." },
      ],
    },
  },
};

export const featurePages = localizeRecord(basePages, ruFeaturePages, deFeaturePages);
