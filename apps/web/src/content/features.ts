/**
 * The product's features, in one place, for the marketing site.
 *
 * This file drives the /features page (one section per entry, in this order),
 * the "everything in KeClinic" grid on the home page, and the feature links on
 * /changelog. When a feature ships in the platform:
 *   1. add or update its entry here (both languages),
 *   2. add a dated entry to changelog.ts,
 *   3. move anything still unbuilt to `soon` (it shows a "coming soon" badge).
 * See docs/website-updates.md.
 *
 * Honesty rule: `live` bullets must work in the app today. Anything that waits on
 * a partner (KeChat, KePixel, payment gateways, ZATCA, ETA) goes in `soon`.
 */

export type FeatureStatus = "live" | "soon";

export type FeatureCopy = {
  eyebrow: string;
  title: string;
  body: string;
  bullets: string[];
  soon: string[];
};

export type Feature = {
  id: string;
  status: FeatureStatus;
  /** When it first shipped (YYYY-MM-DD). */
  since: string;
  /** New since the last site update: gets a "new" badge. */
  isNew?: boolean;
  ar: FeatureCopy;
  en: FeatureCopy;
};

export const features = [
  {
    id: "calendar",
    status: "live",
    since: "2026-12-09",
    ar: {
      eyebrow: "المواعيد",
      title: "كالندر للدكاترة والأجهزة والغرف",
      body: "شوف يوم العيادة كله في شاشة واحدة: عمود لكل دكتور وكل جهاز أو غرفة. النظام بيرفض أي حجز بيتعارض قبل ما يحصل، وبيحترم مواعيد شغل كل دكتور.",
      bullets: ["عرض يومي وأسبوعي", "حجز الجهاز أو الغرفة مع الدكتور", "حالات الميعاد: مؤكد، وصل، في الجلسة، خلص، غياب", "سبب الغياب والإلغاء متسجل في ملف المريض"],
      soon: ["قائمة انتظار لما المواعيد تتملى", "سحب وإفلات المواعيد"],
    },
    en: {
      eyebrow: "Appointments",
      title: "A calendar for doctors, devices and rooms",
      body: "See the whole clinic day on one screen: a column for every doctor and every device or room. Clashing bookings are refused before they happen, and each doctor's working hours are respected.",
      bullets: ["Day and week views", "Book the device or room with the doctor", "Statuses: confirmed, arrived, in session, done, no-show", "No-show and cancellation reasons saved to the patient file"],
      soon: ["Waitlist when the day is full", "Drag and drop appointments"],
    },
  },
  {
    id: "reception",
    status: "live",
    since: "2026-12-10",
    isNew: true,
    ar: {
      eyebrow: "الاستقبال",
      title: "شاشة استقبال وطابور بأرقام وشاشة تليفزيون",
      body: "كل اللي الاستقبال محتاجه في شاشة واحدة: مواعيد النهارده، تسجيل الوصول، رقم في الطابور، كشف من غير ميعاد، حجز سريع وتحصيل. وشاشة انتظار على التليفزيون بتنادي الرقم الجاي.",
      bullets: ["مواعيد النهارده بحالاتها", "تسجيل وصول بضغطة ورقم في الطابور", "مريض من غير ميعاد (walk-in)", "حجز وتحصيل سريع من نفس الشاشة", "شاشة انتظار للتليفزيون في الصالة"],
      soon: [],
    },
    en: {
      eyebrow: "Front desk",
      title: "A front desk screen, a numbered queue and a TV display",
      body: "Everything reception needs on one screen: today's appointments, check-in, a queue number, walk-ins, quick booking and payment. A waiting-room TV screen calls the next number.",
      bullets: ["Today's appointments with their status", "One-tap check-in with a queue number", "Walk-in patients", "Quick booking and payment from the same screen", "Waiting-room TV display"],
      soon: [],
    },
  },
  {
    id: "booking",
    status: "live",
    since: "2026-12-10",
    isNew: true,
    ar: {
      eyebrow: "الحجز أونلاين",
      title: "صفحة حجز أونلاين وبوابة للمريض",
      body: "ابعت لينك الحجز في البايو أو الإعلان: المريض يختار الخدمة والدكتور والوقت، والنظام بيعرض الأوقات الفاضية بس. وكل مريض ليه بوابة يشوف فيها مواعيده وباكدجاته وفواتيره.",
      bullets: ["لينك حجز للعيادة، والمريض يختار الدكتور", "أوقات فاضية بس، من غير تعارض", "المريض يلغي أو يغيّر ميعاده من البوابة، في الأوقات الفاضية بس", "باكدجات وفواتير ورصيد المريض في البوابة", "استمارة طبية يملاها المريض قبل ما ييجي", "روشتاته وتقاريره الطبية يفتحها ويطبعها من موبايله", "المريض يقيّم زيارته، والتقييم الوحش بيعمل مهمة متابعة", "عنوان العيادة ولوكيشنها ومواعيد العمل في صفحة الحجز"],
      soon: ["دخول المريض بكود على موبايله (OTP)", "الحجز من واتساب مع KeChat"],
    },
    en: {
      eyebrow: "Online booking",
      title: "An online booking page and a patient portal",
      body: "Put the booking link in your bio or your ad: the patient picks the service, doctor and time, and only free slots are shown. Every patient also gets a portal with their appointments, packages and invoices.",
      bullets: ["One booking link; the patient picks the doctor", "Free slots only, no clashes", "Patients cancel or move their visit from the portal, to free times only", "Packages, invoices and balance in the portal", "A medical form the patient fills in before coming", "Their prescriptions and medical reports, to open and print on their phone", "Patients rate their visit; a bad rating opens a follow-up task", "Your address, map link and opening hours on the booking page"],
      soon: ["Patient sign-in with a code to their phone (OTP)", "Booking from WhatsApp with KeChat"],
    },
  },
  {
    id: "billing",
    status: "live",
    since: "2026-12-09",
    ar: {
      eyebrow: "الفواتير",
      title: "فواتير، دفع جزئي، ومتبقي على كل مريض",
      body: "خدمات ومنتجات وباكدجات في فاتورة واحدة، بخصم أو ضريبة. المريض يدفع جزء بكاش وجزء بإنستاباي، والباقي يتسجل عليه.",
      bullets: ["طرق دفع: كاش، فيزا، تحويل، إنستاباي، محافظ", "خصومات وضريبة لكل فاتورة (١٥٪ تلقائياً في السعودية)", "طباعة الفاتورة أو حفظها PDF", "ديون المرضى في مكان واحد"],
      soon: ["فاتورة إلكترونية (زاتكا ومصلحة الضرائب)", "دفع أونلاين (Paymob وMoyasar وغيرهم)"],
    },
    en: {
      eyebrow: "Invoices",
      title: "Invoices, partial payments and balances",
      body: "Services, products and packages on one invoice, with discounts or tax. A patient pays part in cash and part by InstaPay, and the rest is recorded against them.",
      bullets: ["Cash, card, transfer, InstaPay, wallets", "Discounts and tax per invoice (15% by default in Saudi Arabia)", "Print or save invoices as PDF", "Every patient balance in one place"],
      soon: ["E-invoicing (ZATCA and the Egyptian Tax Authority)", "Online payments (Paymob, Moyasar and others)"],
    },
  },
  {
    id: "cash",
    status: "live",
    since: "2026-12-09",
    ar: {
      eyebrow: "الخزنة",
      title: "خزنة يومية بتقفل بالفرق",
      body: "افتح الوردية بالرصيد، وكل دفعة كاش ومصروف بيتسجل عليها. وقت القفل تعد الدرج، والنظام يقولك فيه عجز ولا زيادة ومين المسؤول.",
      bullets: ["فتح وقفل وردية", "مصروفات بتصنيفات", "ملخص التحصيل حسب طريقة الدفع", "سجل لكل الورديات"],
      soon: [],
    },
    en: {
      eyebrow: "Cash drawer",
      title: "A daily cash drawer that closes with the difference",
      body: "Open the shift with a float; every cash payment and expense is recorded against it. At closing, count the drawer and KeClinic shows any shortage or overage and who is responsible.",
      bullets: ["Open and close shifts", "Categorised expenses", "Collections by payment method", "History of every shift"],
      soon: [],
    },
  },
  {
    id: "inventory",
    status: "live",
    since: "2026-12-09",
    ar: {
      eyebrow: "المخزون",
      title: "مخزون لكل تخصص، بيخصم لوحده ويحذرك بدري",
      body: "اربط الخامات بالخدمات، وكل جلسة بتخصم اللي استهلكته من مخزن التخصص بتاعها: خامات الأسنان من مخزن الأسنان والبوتوكس من مخزن التجميل. والأقرب في الصلاحية بيتصرف الأول.",
      bullets: ["مخزن لكل تخصص وتحويل بينهم", "باتشات بتاريخ صلاحية، والأقرب يتصرف الأول (FEFO)", "تنبيه لما الصنف يقرب يخلص أو يقرب يعدّي صلاحيته", "أوامر شراء واستلام من الموردين", "حركة كل صنف بالتاريخ", "الدكتور يعدّل الكمية اللي استخدمها فعلاً في كل زيارة (وحدات البوتوكس، كاربول بنج زيادة)، والفرق يتخصم أو يرجع المخزن", "تنبيه في الاستقبال لو الزيارة صرفت أكتر من الموجود"],
      soon: [],
    },
    en: {
      eyebrow: "Stock",
      title: "Stock per specialty that counts itself and warns you early",
      body: "Link consumables to services and every session uses up what it took from its specialty's store: dental materials from the dental store, Botox from the aesthetics store. The batch closest to expiry goes first.",
      bullets: ["A store per specialty, with transfers", "Batches with expiry dates, first-expiry-first-out (FEFO)", "Alerts for low stock and batches near expiry", "Purchase orders and supplier receipts", "Movement history per item", "Doctors correct what each visit actually used (Botox units, an extra anaesthetic carpule) and the difference is deducted or returned", "A front-desk warning when a visit used more than was in stock"],
      soon: [],
    },
  },
  {
    id: "packages",
    status: "live",
    since: "2026-12-09",
    ar: {
      eyebrow: "الباكدجات",
      title: "باكدجات جلسات بالمتبقي",
      body: "بيع ١٠ جلسات علاج طبيعي أو ٦ جلسات ليزر أو ٤ متابعات تغذية مرة واحدة، والجلسة بتتخصم أوتوماتيك لما الزيارة تخلص. المريض والاستقبال عارفين فاضل كام.",
      bullets: ["أي عدد جلسات لأي خدمة", "خصم تلقائي مع كل زيارة", "تقرير الجلسات المدفوعة اللي لسه متاخدتش", "المريض يشوف المتبقي من بوابته"],
      soon: ["تذكير واتساب بميعاد الجلسة الجاية"],
    },
    en: {
      eyebrow: "Packages",
      title: "Session packages with what's left",
      body: "Sell 10 physio sessions, 6 laser sessions or 4 nutrition follow-ups at once, and a session is used automatically when the visit is done. Patient and reception always know what's left.",
      bullets: ["Any number of sessions for any service", "Used automatically with each visit", "Report of paid sessions not yet taken", "Patients see what's left in their portal"],
      soon: ["WhatsApp reminder for the next session"],
    },
  },
  {
    id: "medical",
    status: "live",
    since: "2026-12-10",
    isNew: true,
    ar: {
      eyebrow: "الملف الطبي",
      title: "ملف طبي لكل تخصص، وملخص قبل ما تدخل للمريض",
      body: "خريطة أسنان بترقيم FDI وخطة علاج، وسجل تجميل بالمنطقة والمنتج والوحدات والباتش، وروشتات وعلامات حيوية لكل التخصصات. وقبل الكشف ملخص بآخر حاجة اتعملت وإيه اللي ميعاده جه.",
      bullets: ["حساسية وأمراض مزمنة وأدوية حالية", "خريطة أسنان بالحالة والإجراء لكل سن", "سجل حقن وليزر بالوحدات واللوت والجهاز", "روشتات وتشخيصات وعلامات حيوية", "روشتة مطبوعة باسم العيادة، وروشتات جاهزة بضغطة، وتحذير لو الدوا عامل حساسية للمريض", "شهادة مرضية وتقرير طبي وخطاب تحويل مترقمين وجاهزين للطباعة", "التمريض يسجل العلامات الحيوية من شاشة الاستقبال قبل الكشف", "صور قبل وبعد وأشعة، للفريق الطبي بس", "مفيش حاجة بتتمسح: التعديل بيتشطب ويتسجل"],
      soon: [],
    },
    en: {
      eyebrow: "Medical record",
      title: "A medical record per specialty, and a brief before you see the patient",
      body: "A dental chart with FDI numbering and a treatment plan, an aesthetics log with area, product, units and lot, and prescriptions and vitals for every specialty. Before the visit, a brief shows what was done last and what is due.",
      bullets: ["Allergies, chronic conditions and current medication", "Tooth chart with condition and procedure per tooth", "Injection and laser log with units, lot and device", "Prescriptions, diagnoses and vitals", "Printed prescriptions on your letterhead, one-click saved prescriptions, and a warning when a drug clashes with an allergy", "Numbered sick leave certificates, medical reports and referral letters, ready to print", "Nurses record vitals from the front desk screen before the visit", "Before/after photos and X-rays, clinical staff only", "Nothing is deleted: corrections are struck out and logged"],
      soon: [],
    },
  },
  {
    id: "ai",
    status: "live",
    since: "2026-12-10",
    isNew: true,
    ar: {
      eyebrow: "مساعد ذكي (إضافة)",
      title: "ملخص ذكي للتاريخ المرضي في ثواني",
      body: "إضافة اختيارية: الدكتور يدوس زرار ويطلعله ملخص قصير للتاريخ المرضي قبل ما يدخل للمريض. بيتبعت التاريخ الطبي من غير اسم المريض ولا تليفونه، ومش بيتستخدم في تدريب أي نماذج.",
      bullets: ["بيشتغل بس لما الدكتور يطلبه", "من غير اسم أو تليفون أو صور المريض", "حد أقصى للتكلفة لكل دكتور في الشهر", "عربي أو إنجليزي"],
      soon: [],
    },
    en: {
      eyebrow: "AI assistant (add-on)",
      title: "A smart summary of the medical history in seconds",
      body: "An optional add-on: the doctor presses a button and gets a short summary of the history before seeing the patient. The medical history is sent without the patient's name or phone, and is never used to train models.",
      bullets: ["Runs only when the doctor asks", "No name, phone or photos sent", "A monthly cost cap per doctor", "Arabic or English"],
      soon: [],
    },
  },
  {
    id: "crm",
    status: "live",
    since: "2026-12-10",
    isNew: true,
    ar: {
      eyebrow: "CRM والمتابعة",
      title: "ليدز ومتابعات ورجوع المرضى، وعائد كل حملة",
      body: "كل استفسار من إعلان أو ترشيح بيدخل كـ ليد لحد ما يبقى مريض. قواعد رجوع لكل تخصص بتطلعلك مين ميعاده جه (بوتوكس بعد ٤ شهور، تنظيف أسنان بعد ٦)، وتقرير بيقولك كل حملة جابت كام مريض وكام فلوس.",
      bullets: ["ليدز بمراحل من أول استفسار لحد ما يبقى مريض", "مهام متابعة: مكالمة، واتساب، طلب تقييم", "قواعد رجوع واطمئنان بعد الإجراء لكل تخصص", "شرائح مرضى (مثلاً: مجاش من ٦ شهور)", "عائد كل مصدر وحملة بكود utm_campaign"],
      soon: ["إرسال المتابعات والتذكيرات على واتساب تلقائياً (KeChat)"],
    },
    en: {
      eyebrow: "CRM & follow-up",
      title: "Leads, follow-ups, recalls and the return on every campaign",
      body: "Every enquiry from an ad or referral becomes a lead until it turns into a patient. Recall rules per specialty show who is due back (Botox after 4 months, dental cleaning after 6), and a report shows how many patients and how much revenue each campaign brought.",
      bullets: ["Lead pipeline from first enquiry to patient", "Follow-up tasks: call, WhatsApp, review request", "Recall and aftercare rules per specialty", "Patient segments (e.g. not seen in 6 months)", "Return by source and campaign via utm_campaign"],
      soon: ["Automatic WhatsApp follow-ups and reminders (KeChat)"],
    },
  },
  {
    id: "reports",
    status: "live",
    since: "2026-12-09",
    ar: {
      eyebrow: "التقارير",
      title: "تقارير بتجاوب على أسئلتك",
      body: "مين أكتر دكتور بيدخّل؟ أنهي خدمة بتكسب؟ إنستجرام ولا جوجل؟ وصافي الربح بعد المصروفات والعمولات كام؟",
      bullets: ["الإيراد حسب الدكتور والخدمة والمصدر", "المصروفات وصافي الربح", "التحصيل حسب طريقة الدفع", "رسوم بيانية واضحة"],
      soon: ["تكلفة المريض من كل حملة إعلانية (مع KePixel)"],
    },
    en: {
      eyebrow: "Reports",
      title: "Reports that answer your questions",
      body: "Which doctor brings in the most? Which service earns? Instagram or Google? And what's the net profit after expenses and commissions?",
      bullets: ["Revenue by doctor, service and source", "Expenses and net profit", "Collections by payment method", "Clear charts"],
      soon: ["Cost per patient for each ad campaign (with KePixel)"],
    },
  },
  {
    id: "patients",
    status: "live",
    since: "2026-12-09",
    isNew: true,
    ar: {
      eyebrow: "المرضى",
      title: "ملف كامل لكل مريض",
      body: "زياراته وفواتيره وباكدجاته واللي عليه ومرات غيابه، ومصدره من أول يوم، وملفه الطبي ومتابعاته. وزرار واتساب يفتح الشات معاه على طول.",
      bullets: ["بحث سريع بالاسم أو الموبايل", "مصدر المريض (إعلان، ترشيح، زيارة)", "تاريخ كامل للزيارات والفواتير", "ميعاد الرجوع والمتابعات المفتوحة على الملف", "تنبيه مهم وتاجز (VIP، كرسي متحرك، بيخاف…) بيظهروا للفريق كله وفي الاستقبال"],
      soon: ["إقرارات موافقة إلكترونية"],
    },
    en: {
      eyebrow: "Patients",
      title: "A full profile for every patient",
      body: "Visits, invoices, packages, balance and no-shows, where they came from on day one, plus their medical record and follow-ups. A WhatsApp button opens the chat straight away.",
      bullets: ["Quick search by name or phone", "Patient source (ad, referral, walk-in)", "Full history of visits and invoices", "Recall date and open follow-ups on the profile", "An important alert and tags (VIP, wheelchair, anxious…) the whole team sees, at the desk too"],
      soon: ["Electronic consent forms"],
    },
  },
  {
    id: "team",
    status: "live",
    since: "2026-12-09",
    isNew: true,
    ar: {
      eyebrow: "الفريق والعمولات",
      title: "أكتر من دكتور، مواعيد شغل، وعمولات بتتحسب لوحدها",
      body: "ضيف الدكاترة والاستقبال والمحاسب، كل واحد بصلاحياته. كل دكتور يشوف مواعيده هو بس، وليه مواعيد شغل (حتى لو على فترتين)، وعمولته على الخدمات وجلسات الباكدجات بتتحسب أوتوماتيك.",
      bullets: ["أدوار جاهزة: مالك، مدير، دكتور، تمريض، استقبال، محاسب", "كل دكتور يشوف مواعيده ومرضاه بس", "مواعيد شغل لكل دكتور بفترات مقسومة", "عمولة بنسبة لكل دكتور، على الخدمات وجلسات الباكدجات", "سجل نشاط كامل تشوفه: مين عمل إيه وامتى", "دخول بجوجل", "أجازات الدكاترة بتاريخ معين، والحجز أونلاين بيقفل فيها لوحده", "فروع العيادة بعنوان وتليفون ولوكيشن لكل فرع", "وضع نهاري وليلي، وكل واحد في الفريق يختار"],
      soon: ["مواعيد ومخزون وخزنة لكل فرع لوحده"],
    },
    en: {
      eyebrow: "Team & commissions",
      title: "Several doctors, working hours, and commissions worked out for you",
      body: "Add doctors, reception and accountants, each with their own permissions. Each doctor sees only their own appointments, has working hours (split shifts too), and their commission on services and package sessions is calculated automatically.",
      bullets: ["Ready roles: owner, admin, doctor, nurse, reception, accountant", "Doctors see only their own appointments and patients", "Working hours per doctor, with split shifts", "A commission percentage per doctor, on services and package sessions", "A full activity log you can read: who did what and when", "Google sign-in", "Doctor time off on specific dates, closed for online booking automatically", "Clinic branches with an address, phone and map link each", "Day and night mode, each person on the team picks"],
      soon: ["A calendar, stock and cash drawer per branch"],
    },
  },
  {
    id: "freelance",
    status: "live",
    since: "2026-12-10",
    isNew: true,
    ar: {
      eyebrow: "الدكتور الفري لانس",
      title: "حساب واحد للدكتور اللي بيشتغل في أكتر من مكان",
      body: "دكتور بيشتغل في كذا عيادة؟ حساب واحد باسمه: أجندة واحدة لكل مواعيده، أرباحه من كل مكان في الشهر، ولينك حجز شخصي المريض يختار منه المكان والوقت. والعيادة بتفضل مالكة ملفات مرضاها.",
      bullets: ["أجندة واحدة لكل العيادات اللي على كي كلينك", "أماكن برا كي كلينك بنظام دفع (نسبة أو مبلغ للكشف)", "أرباح كل مكان في الشهر", "لينك حجز شخصي بزرار واتساب", "مشاركة ملف مريض بموافقته ولمدة محددة"],
      soon: [],
    },
    en: {
      eyebrow: "Freelance doctors",
      title: "One account for doctors who work in several places",
      body: "A doctor at several clinics gets one account in their own name: one agenda for every visit, monthly earnings per place, and a personal booking link where patients pick the place and time. Clinics stay the owners of their patient records.",
      bullets: ["One agenda across every KeClinic workspace", "Places outside KeClinic with a pay rule (share or fee per visit)", "Monthly earnings per place", "A personal booking link with a WhatsApp button", "Patient records shared only with consent, for a set time"],
      soon: [],
    },
  },
  {
    id: "integrations",
    status: "live",
    since: "2026-12-10",
    isNew: true,
    ar: {
      eyebrow: "التكاملات",
      title: "متجر تكاملات: واتساب، إعلانات، دفع، تأمين ومحاسبة",
      body: "صفحة تكاملات جوه النظام بتوضح كل تكامل وحالته بصراحة. Webhooks وAPI شغالين من النهارده، فتقدر توصّل العيادة بـ Zapier أو Make أو أي سيستم. وأول تكاملين مع عيلة KeFamily بيتبنوا دلوقتي: واتساب مع KeChat، وتتبع الإعلانات مع KePixel.",
      bullets: ["Webhooks موقّعة لكل حجز وإلغاء ودفع وعميل محتمل، لـ Zapier وMake وn8n", "مفاتيح API لموقعك أو أي برنامج يحجز من جدول الدكاترة مباشرة", "سجل إرسال لكل تكامل، وإعادة محاولة تلقائية لمدة يوم كامل"],
      soon: ["KeChat: حجز وتأكيد وتذكير ومتابعة على واتساب", "KePixel: إرسال الحجوزات الحقيقية لميتا وجوجل وتيك توك", "بوابات دفع وتقسيط: Paymob وFawry وGeidea وMoyasar وTap وTabby وTamara وvalU", "التأمين الطبي: نفيس في السعودية وشركات إدارة التأمين في مصر", "روشتات وصفتي ونتايج المعامل (HL7 FHIR)", "فيزيتا وكشف أونلاين بجوجل ميت", "المحاسبة: وافق وزوهو بوكس", "زاتكا (فاتورة) والإيصال الإلكتروني المصري", "جوجل كالندر وتقييمات جوجل"],
    },
    en: {
      eyebrow: "Integrations",
      title: "An integrations hub: WhatsApp, ads, payments, insurance and accounting",
      body: "An integrations page inside the app shows every integration and its honest status. Webhooks and an API work today, so you can connect the clinic to Zapier, Make or any system. The first two KeFamily integrations are being built now: WhatsApp with KeChat, and ad tracking with KePixel.",
      bullets: ["Signed webhooks for every booking, cancellation, payment and lead, for Zapier, Make and n8n", "API keys so your website or any app can book straight from the doctors' schedules", "A delivery log for every integration, with automatic retries for a full day"],
      soon: ["KeChat: WhatsApp booking, confirmation, reminders and follow-up", "KePixel: send real bookings to Meta, Google and TikTok", "Payments and instalments: Paymob, Fawry, Geidea, Moyasar, Tap, Tabby, Tamara, valU", "Health insurance: NPHIES in Saudi Arabia and TPAs in Egypt", "Wasfaty prescriptions and lab results (HL7 FHIR)", "Vezeeta and online consultations with Google Meet", "Accounting: Wafeq and Zoho Books", "ZATCA (Fatoora) and the Egyptian e-receipt", "Google Calendar and Google reviews"],
    },
  },
] as const satisfies readonly Feature[];

export type FeatureId = (typeof features)[number]["id"];

export function featureCopy(l: "ar" | "en") {
  return features.map((f) => ({ id: f.id as FeatureId, status: f.status as FeatureStatus, since: f.since, isNew: "isNew" in f ? f.isNew : false, ...(f[l] as FeatureCopy) }));
}
