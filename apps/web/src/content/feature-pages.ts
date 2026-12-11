import type { FeatureId } from "./features";

/**
 * Extra copy for each feature's own page (/features/<id>): menu group, search title and description,
 * FAQ, and related blog articles. Keyed by FeatureId, so a feature added to features.ts without an
 * entry here fails the typecheck.
 */
export type FeatureGroup = "frontdesk" | "clinical" | "money" | "growth";

export const featureGroups: { key: FeatureGroup; ar: { name: string; body: string }; en: { name: string; body: string } }[] = [
  { key: "frontdesk", ar: { name: "المواعيد والاستقبال", body: "من الحجز لحد ما المريض يدخل للدكتور" }, en: { name: "Appointments & front desk", body: "From booking to the doctor's room" } },
  { key: "clinical", ar: { name: "المرضى والملف الطبي", body: "كل اللي الدكتور محتاج يعرفه" }, en: { name: "Patients & medical record", body: "Everything the doctor needs to know" } },
  { key: "money", ar: { name: "الفلوس والمخزون", body: "فواتير وخزنة ومخزون وأرباح" }, en: { name: "Money & stock", body: "Invoices, cash, stock and profit" } },
  { key: "growth", ar: { name: "النمو والفريق", body: "مرضى جداد، رجوع، فريق وتكاملات" }, en: { name: "Growth & team", body: "New patients, recalls, team and integrations" } },
];

type Copy = { title: string; description: string; faq: { q: string; a: string }[] };

export const featurePages: Record<FeatureId, { group: FeatureGroup; posts: string[]; ar: Copy; en: Copy }> = {
  calendar: {
    group: "frontdesk",
    posts: ["reduce-clinic-no-shows", "pregnancy-follow-up-scheduling", "clinic-front-desk-checklist"],
    ar: {
      title: "برنامج مواعيد عيادات بدون تعارض للدكاترة والأجهزة · كي كلينك",
      description: "كالندر عيادات بعمود لكل دكتور وجهاز وغرفة، بيمنع الحجز المتعارض ويحترم مواعيد شغل كل دكتور، وبيسجل الغياب وسببه. مجاني دلوقتي لعيادات مصر والسعودية.",
      faq: [
        { q: "ينفع أحجز الكرسي أو جهاز السونار أو الليزر مع الدكتور؟", a: "أيوه، كل جهاز أو غرفة أو كرسي ليه عمود في الكالندر، والخدمة بتحجز الدكتور والجهاز مع بعض، والنظام بيرفض أي حجز بيتعارض." },
        { q: "النظام بيعرف مواعيد شغل كل دكتور؟", a: "أيوه، كل دكتور ليه مواعيد شغل حتى لو على فترتين، والحجز برا مواعيده مش بيتعرض في الحجز أونلاين." },
        { q: "بيسجل الغياب؟", a: "أيوه، كل ميعاد ليه حالة (مؤكد، وصل، في الجلسة، خلص، غياب) وسبب الغياب أو الإلغاء بيتسجل على ملف المريض." },
      ],
    },
    en: {
      title: "Clash-free clinic appointment software for doctors and devices · KeClinic",
      description: "A clinic calendar with a column per doctor, device and room that refuses clashing bookings, respects each doctor's hours and records no-shows. Free now for clinics in Egypt and Saudi Arabia.",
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
        { q: "المريض بيدخل البوابة إزاي؟", a: "حالياً بلينك خاص بيه. الدخول بكود على الموبايل (OTP) جاي قريباً." },
      ],
    },
    en: {
      title: "Online booking for clinics and a patient portal · KeClinic",
      description: "A booking link for your bio, ads and Google: patients pick the service, doctor and time from genuinely free slots, and get a portal with their appointments, packages and invoices.",
      faq: [
        { q: "Can a patient book an occupied slot?", a: "No. The booking page only shows genuinely free slots and respects doctor and device hours." },
        { q: "Where should I put the booking link?", a: "In your Instagram and TikTok bio, in ads with a campaign code, on your Google profile and in WhatsApp replies." },
        { q: "How do patients open their portal?", a: "Today with a private link. Sign-in with a code sent to their phone (OTP) is coming soon." },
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
        { q: "بيدعم ضريبة القيمة المضافة في السعودية؟", a: "أيوه، الضريبة ١٥٪ بتتحط تلقائياً للعيادات في السعودية. الربط مع منصة فاتورة (زاتكا) جاي قريباً." },
        { q: "ينفع المريض يدفع جزء دلوقتي والباقي بعدين؟", a: "أيوه، كل دفعة بتتسجل بطريقتها، والمتبقي بيظهر على ملف المريض وفي تقرير الديون." },
      ],
    },
    en: {
      title: "Clinic invoicing, partial payments and patient balances · KeClinic",
      description: "One invoice for services, products and packages, with discounts and tax, partial payments by any method (cash, card, InstaPay, wallets), and every patient balance in one place.",
      faq: [
        { q: "Does it handle Saudi VAT?", a: "Yes. 15% VAT is applied automatically for clinics in Saudi Arabia. Integration with ZATCA's Fatoora platform is coming soon." },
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
      title: "مساعد ذكاء اصطناعي للدكتور: ملخص التاريخ المرضي · كي كلينك",
      description: "إضافة اختيارية بتلخّص التاريخ المرضي للدكتور قبل الكشف في ثواني، من غير اسم المريض أو تليفونه أو صوره، ومش بتتستخدم في تدريب أي نماذج.",
      faq: [
        { q: "بيتبعت إيه بالظبط؟", a: "التاريخ الطبي بس (الإجراءات والتشخيصات والأدوية والسن)، من غير اسم أو تليفون أو إيميل أو تاريخ ميلاد أو صور." },
        { q: "بيكلف كام؟", a: "إضافة بتتحسب لكل دكتور بعد الإطلاق، وفيه حد أقصى للتكلفة لكل دكتور في الشهر. دلوقتي كله مجاني." },
      ],
    },
    en: {
      title: "AI assistant for doctors: medical history summaries · KeClinic",
      description: "An optional add-on that summarises the medical history before the visit in seconds, without the patient's name, phone or photos, and never used to train models.",
      faq: [
        { q: "What exactly is sent?", a: "Only the medical history (procedures, diagnoses, medication and age), with no name, phone, email, birth date or photos." },
        { q: "What does it cost?", a: "An add-on priced per doctor after launch, with a monthly cost cap per doctor. Everything is free right now." },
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
        { q: "بيبعت رسايل واتساب لوحده؟", a: "دلوقتي بيطلعلك المهام وتبعت من زرار الواتساب. الإرسال التلقائي جاي قريباً مع KeChat." },
      ],
    },
    en: {
      title: "Clinic CRM: leads, follow-ups, recalls and campaign return · KeClinic",
      description: "A CRM built for clinics: a lead pipeline to patient, follow-up tasks, recall rules per specialty, patient segments, and the return on each source and ad campaign from real invoices.",
      faq: [
        { q: "How is it different from a generic CRM?", a: "It's tied to the calendar, invoices and medical record, so it knows who is due back and how many paying patients each campaign brought." },
        { q: "Does it send WhatsApp messages on its own?", a: "Today it lists the tasks and you send with the WhatsApp button. Automatic sending is coming soon with KeChat." },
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
        { q: "أقدر أنقل مرضايا من Excel؟", a: "أيوه، ابعتلنا ملف المرضى والخدمات وفريقنا يساعدك تنقلهم." },
        { q: "البحث بيبقى إزاي؟", a: "بالاسم أو رقم الموبايل من أي مكان في النظام." },
      ],
    },
    en: {
      title: "Complete patient profiles: visits, invoices, packages and source · KeClinic",
      description: "Everything about a patient on one page: visits, invoices, packages, balance, no-shows, source, medical record and follow-ups, with a WhatsApp button that opens the chat.",
      faq: [
        { q: "Can I import my patients from Excel?", a: "Yes. Send us your patients and services file and our team helps you import them." },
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
        { q: "بكام؟", a: "مجاني دلوقتي. بعد الإطلاق فيه باقة للدكتور الفري لانس بسعرها في صفحة الأسعار." },
      ],
    },
    en: {
      title: "Software for doctors who work at several clinics · KeClinic",
      description: "One account for freelance doctors: an agenda across workplaces, monthly earnings per place, a personal booking link with WhatsApp, and patient records shared only with consent.",
      faq: [
        { q: "Will a clinic see my appointments elsewhere?", a: "No. Only the fact that you're busy at that time is shared, to prevent clashes, with no details." },
        { q: "Who owns patient records?", a: "Clinics stay the owners of their patients' records. Records you write in your own practice on KeClinic are yours." },
        { q: "What does it cost?", a: "Free right now. After launch there's a freelance doctor plan, priced on the pricing page." },
      ],
    },
  },
  integrations: {
    group: "growth",
    posts: ["whatsapp-booking-for-clinics", "meta-conversions-api-clinics", "zatca-e-invoicing-clinics"],
    ar: {
      title: "تكاملات كي كلينك: واتساب، تتبع الإعلانات، الدفع والفواتير الإلكترونية",
      description: "التكاملات اللي بنبنيها لعيادات مصر والسعودية بحالتها الحقيقية: KeChat للواتساب، KePixel لتتبع الإعلانات، بوابات الدفع، زاتكا والإيصال الإلكتروني.",
      faq: [
        { q: "إمتى KeChat وKePixel يشتغلوا؟", a: "بيتبنوا دلوقتي. أول ما يكمّلوا هيظهروا شغالين في صفحة التكاملات جوه النظام، وهنعلن عنهم في صفحة الجديد." },
        { q: "أقدر أوصّل كي كلينك بـ Zapier أو بموقعي؟", a: "أيوه، من النهارده. من صفحة التكاملات ضيف رابط webhook وكل حجز أو إلغاء أو دفع يوصله لحظياً، أو اعمل مفتاح API لموقعك يحجز من جدول الدكاترة." },
        { q: "عايز تكامل مش موجود؟", a: "كلمنا واتساب وقولنا محتاج إيه، وبنرتب الأولويات حسب طلبات العيادات." },
      ],
    },
    en: {
      title: "KeClinic integrations: WhatsApp, ad tracking, payments and e-invoicing",
      description: "The integrations we're building for clinics in Egypt and Saudi Arabia, with their real status: KeChat for WhatsApp, KePixel for ad tracking, payment gateways, ZATCA and the e-receipt.",
      faq: [
        { q: "When will KeChat and KePixel work?", a: "They're being built now. When ready they'll show as live on the integrations page inside the app and on our What's new page." },
        { q: "Can I connect KeClinic to Zapier or my website?", a: "Yes, today. On the integrations page, add a webhook URL and every booking, cancellation or payment reaches it in real time, or create an API key so your website books from the doctors' schedules." },
        { q: "Need an integration that isn't listed?", a: "Message us on WhatsApp with what you need; we prioritise by what clinics ask for." },
      ],
    },
  },
};
