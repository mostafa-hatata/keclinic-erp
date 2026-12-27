/**
 * The product's features, in one place, for the marketing site.
 *
 * This file drives the /features page (one section per entry, in this order),
 * the "everything in KeClinic" grid on the home page, and the feature links on
 * /changelog. When a feature ships in the platform:
 *   1. add or update its entry here (both languages),
 *   2. add a dated entry to changelog.ts,
 *   3. move anything still unbuilt to `soon` (kept in the data, never shown on the site).
 * See docs/website-updates.md.
 *
 * Honesty rule: `live` bullets must work in the app today. Anything that waits on
 * a partner (KeChat, KePixel, payment gateways, ZATCA, ETA) goes in `soon`.
 */
import type { Locale } from "@/lib/site";
import { withFallback } from "./i18n/merge";
import { ruFeatures } from "./i18n/ru/features";
import { deFeatures } from "./i18n/de/features";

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
      soon: ["سحب وإفلات المواعيد"],
    },
    en: {
      eyebrow: "Appointments",
      title: "A calendar for doctors, devices and rooms",
      body: "See the whole clinic day on one screen: a column for every doctor and every device or room. Clashing bookings are refused before they happen, and each doctor's working hours are respected.",
      bullets: ["Day and week views", "Book the device or room with the doctor", "Statuses: confirmed, arrived, in session, done, no-show", "No-show and cancellation reasons saved to the patient file"],
      soon: ["Drag and drop appointments"],
    },
  },
  {
    id: "reception",
    status: "live",
    since: "2026-12-10",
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
    id: "directory",
    status: "live",
    since: "2026-12-13",
    ar: {
      eyebrow: "دليل كي كلينك للمرضى",
      title: "اشتراكك بيجيب لك مرضى جداد من دليل كي كلينك",
      body: "دليل عام فيه كل العيادات المشتركة في كي كلينك: المريض بيدوّر بالتخصص والمدينة، بيشوف الخدمات والأسعار والدكاترة ومواعيد العمل وتقييمات الزيارات الحقيقية، وبيحجز على طول في جدولك. بتظهر فيه بضغطة من الإعدادات، وده ضمن اشتراكك.",
      bullets: ["بحث بالتخصص والمدينة في مصر والسعودية، أو باسم العيادة والمنطقة", "صفحة لعيادتك فيها الخدمات والأسعار والدكاترة والعنوان والمواعيد", "تقييمات من المرضى اللي زاروك بس، بعد الزيارة", "الحجز بيدخل جدولك على طول في الأوقات الفاضية بس", "الحجوزات اللي جاية من الدليل متعلّم عليها في الاستقبال، وبتشوف عددها كل شهر", "الدليل بـ ٤ لغات: عربي وإنجليزي وروسي وألماني، وصفحاته بتظهر في جوجل", "بتظهر أو تختفي بضغطة، وده ضمن الاشتراك"],
      soon: [],
    },
    en: {
      eyebrow: "KeClinic patient directory",
      title: "Your subscription brings you new patients from the KeClinic directory",
      body: "A public directory of every clinic on KeClinic: patients search by specialty and city, see your services, prices, doctors, opening hours and ratings from real visits, and book straight into your calendar. Turn it on with one click in Settings; it's part of your subscription.",
      bullets: ["Search by specialty and city in Egypt and Saudi Arabia, or by clinic name and area", "A page for your clinic with services, prices, doctors, address and hours", "Ratings only from patients who visited, after their visit", "Bookings land in your calendar, in free slots only", "Directory bookings are marked at reception, and you see how many came each month", "The directory is in 4 languages (Arabic, English, Russian, German) and its pages show in Google", "Show or hide your clinic with one click, included in your subscription"],
      soon: [],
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
      bullets: ["طرق دفع: كاش، فيزا، تحويل، إنستاباي، محافظ", "لينك دفع لباقي الفاتورة: المريض يدفع أونلاين والدفعة تتسجل لوحدها", "خصومات وضريبة لكل فاتورة (١٥٪ تلقائياً في السعودية)", "طباعة الفاتورة أو حفظها PDF", "ديون المرضى في مكان واحد"],
      soon: ["فاتورة إلكترونية (زاتكا ومصلحة الضرائب)", "Moyasar وTap للدفع في السعودية"],
    },
    en: {
      eyebrow: "Invoices",
      title: "Invoices, partial payments and balances",
      body: "Services, products and packages on one invoice, with discounts or tax. A patient pays part in cash and part by InstaPay, and the rest is recorded against them.",
      bullets: ["Cash, card, transfer, InstaPay, wallets", "A payment link for the balance: the patient pays online and it records itself", "Discounts and tax per invoice (15% by default in Saudi Arabia)", "Print or save invoices as PDF", "Every patient balance in one place"],
      soon: ["E-invoicing (ZATCA and the Egyptian Tax Authority)", "Moyasar and Tap for payments in Saudi Arabia"],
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
    id: "payments",
    status: "live",
    since: "2026-12-13",
    ar: {
      eyebrow: "الدفع أونلاين",
      title: "عربون وباقات بالفيزا وفوري وإنستاباي، وبالتقسيط",
      body: "ابعت للمريض لينك دفع للعربون أو الباقة أو باقي الفاتورة، أو خلّي لينك الحجز يطلب العربون لوحده. المريض يدفع بالكارت أو المحفظة أو كود فوري أو إنستاباي، أو يقسّط مع valU وتابي وتمارا، والدفعة تتسجل في السيستم لوحدها. الفلوس بتنزل على حساب العيادة مباشرة.",
      bullets: [
        "لينك دفع للعربون والباقات وباقي الفواتير، تبعته واتساب في ثانية",
        "لينك الحجز يطلب عربون ثابت أو نسبة، والحجز يتأكد أول ما يتدفع",
        "Paymob: كارت ومحافظ وتقسيط valU وسهولة وسيمبل وأمان في مصر، وتابي وتمارا ومدى في السعودية",
        "كود فوري يدفعه المريض في أي منفذ أو من تطبيق فوري",
        "إنستاباي: المريض يرفع صورة التحويل، والـ AI يراجع المبلغ والحساب والتاريخ ورقم العملية، وانت تأكد بضغطة",
        "المريض يشتري الباقة من صفحة الحجز ويقسّطها",
        "العربون يتسجل رصيد للمريض، والباقة تتعمل لوحدها بفاتورتها",
        "لغي الحجز لوحده لو العربون ماتدفعش في المهلة",
      ],
      soon: ["Moyasar وTap في السعودية"],
    },
    en: {
      eyebrow: "Online payments",
      title: "Deposits and packages by card, Fawry and InstaPay, or in installments",
      body: "Send the patient a payment link for a deposit, a package or an invoice balance, or let your booking link ask for the deposit by itself. They pay by card, wallet, Fawry code or InstaPay, or split it with valU, Tabby or Tamara, and the payment records itself. Money goes straight to the clinic's own account.",
      bullets: [
        "Payment links for deposits, packages and invoice balances, sent on WhatsApp in a second",
        "Your booking link asks for a fixed or percent deposit; the visit is confirmed once it's paid",
        "Paymob: cards, wallets and installments with valU, Souhoola, Sympl and Aman in Egypt, Tabby, Tamara and mada in Saudi Arabia",
        "A Fawry code the patient pays at any outlet or in the Fawry app",
        "InstaPay: the patient uploads the transfer screenshot, AI checks amount, receiver, date and transaction number, and you confirm in one click",
        "Patients buy packages from the booking page and pay in installments",
        "Deposits land as patient credit; packages are created with their invoice",
        "Unpaid bookings cancel themselves when the deposit time runs out",
      ],
      soon: ["Moyasar and Tap in Saudi Arabia"],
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
      bullets: ["مخزن لكل تخصص وتحويل بينهم", "خامات كل خدمة من صفحة الخدمة نفسها، مع تكلفة الخامات في الجلسة والباقي من السعر", "باتشات بتاريخ صلاحية، والأقرب يتصرف الأول (FEFO)", "تنبيه لما الصنف يقرب يخلص أو يقرب يعدّي صلاحيته", "أوامر شراء واستلام من الموردين", "حركة كل صنف بالتاريخ", "الدكتور يعدّل الكمية اللي استخدمها فعلاً في كل زيارة (وحدات البوتوكس، كاربول بنج زيادة)، والفرق يتخصم أو يرجع المخزن", "تنبيه في الاستقبال لو الزيارة صرفت أكتر من الموجود", "منتجات بالوحدة والمل: فيال بوتوكس ١٠٠ وحدة بيتفتح ويتقسم على كذا مريض، والباقي فيه ظاهر", "تخفيف البوتوكس: الدكتور يكتب خففه بكام مل، ويسجل اللي اتحقن بالمل أو بالوحدة (١ مل على تخفيف ٢.٥ مل = ٤٠ وحدة)", "الفيال اللي عدّى مدته بعد الفتح بيتسجل هدر بتكلفته، ويتفتح غيره", "الحجز بيحجز خاماته: لو المخزون مش مكفي الحجوزات الجاية الاستقبال بيعرف وقت الحجز", "بيع منتج أو خدمة في الفاتورة بيخصم من المخزون، وإلغاء الفاتورة بيرجّعه"],
      soon: [],
    },
    en: {
      eyebrow: "Stock",
      title: "Stock per specialty that counts itself and warns you early",
      body: "Link consumables to services and every session uses up what it took from its specialty's store: dental materials from the dental store, Botox from the aesthetics store. The batch closest to expiry goes first.",
      bullets: ["A store per specialty, with transfers", "Each service's materials set on the service itself, with the materials cost per session and what's left of the price", "Batches with expiry dates, first-expiry-first-out (FEFO)", "Alerts for low stock and batches near expiry", "Purchase orders and supplier receipts", "Movement history per item", "Doctors correct what each visit actually used (Botox units, an extra anaesthetic carpule) and the difference is deducted or returned", "A front-desk warning when a visit used more than was in stock", "Unit and ml products: a 100 U Botox vial is opened and shared across patients, with what's left on screen", "Botox dilution: the doctor enters how many ml the vial was reconstituted with, then records the dose in ml or units (1 ml at 2.5 ml dilution = 40 U)", "A vial past its time after opening is booked as waste at cost, and a new one is opened", "Bookings hold their materials: if stock won't cover the upcoming visits, the desk knows when booking", "Selling a product or service on an invoice deducts stock, and voiding the invoice puts it back"],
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
    ar: {
      eyebrow: "الملف الطبي",
      title: "ملف طبي لكل تخصص، وملخص قبل ما تدخل للمريض",
      body: "خريطة أسنان بترقيم FDI وخطة علاج، وسجل تجميل بالمنطقة والمنتج والوحدات والباتش، وروشتات وعلامات حيوية لكل التخصصات. وقبل الكشف ملخص بآخر حاجة اتعملت وإيه اللي ميعاده جه.",
      bullets: ["حساسية وأمراض مزمنة وأدوية حالية", "خريطة أسنان بالحالة والإجراء لكل سن", "سجل حقن وليزر بالوحدات واللوت والجهاز", "روشتات وتشخيصات وعلامات حيوية", "روشتة مطبوعة باسم العيادة، وروشتات جاهزة بضغطة، وتحذير لو الدوا عامل حساسية للمريض",
        "روشتة رقمية بكود QR: الصيدلية تمسحه تتأكد إنها حقيقية وتسجّل الصرف، والمريض يستلمها على واتساب", "شهادة مرضية وتقرير طبي وخطاب تحويل مترقمين وجاهزين للطباعة", "التمريض يسجل العلامات الحيوية من شاشة الاستقبال قبل الكشف", "صور قبل وبعد وأشعة، للفريق الطبي بس", "مفيش حاجة بتتمسح: التعديل بيتشطب ويتسجل", "شاشة الدكتور لكل زيارة: ملخص المريض والكيس شيت والخامات والتحاليل في مكان واحد، وبتفتح بزرار \"ابدأ الكشف\" من المواعيد أو الاستقبال أو ملف المريض", "كيس شيت إلكترونية لكل خدمة حسب تخصص العيادة (بوتوكس بالمناطق، فيلر، ليزر، كشف أسنان، متابعة حمل، أطفال، علاج طبيعي...) وقوالب خاصة بيكم", "انسخ آخر شيت، قارن زيارتين ببعض، واقفل الشيت بإمضاء الدكتور", "سجل بكل مرة حد فتح ملف مريض، وقفل الشاشة بعد وقت من غير استخدام", "شكل الطباعة: A4 أو A5 أو طابعة إيصالات، وهوامش لورق العيادة المطبوع"],
      soon: ["تذكير المريض بمواعيد الدوا على واتساب (KeChat)"],
    },
    en: {
      eyebrow: "Medical record",
      title: "A medical record per specialty, and a brief before you see the patient",
      body: "A dental chart with FDI numbering and a treatment plan, an aesthetics log with area, product, units and lot, and prescriptions and vitals for every specialty. Before the visit, a brief shows what was done last and what is due.",
      bullets: ["Allergies, chronic conditions and current medication", "Tooth chart with condition and procedure per tooth", "Injection and laser log with units, lot and device", "Prescriptions, diagnoses and vitals", "Printed prescriptions on your letterhead, one-click saved prescriptions, and a warning when a drug clashes with an allergy",
        "Digital prescriptions with a QR code: the pharmacy scans it to check it's real and records the dispensing, and the patient gets it on WhatsApp", "Numbered sick leave certificates, medical reports and referral letters, ready to print", "Nurses record vitals from the front desk screen before the visit", "Before/after photos and X-rays, clinical staff only", "Nothing is deleted: corrections are struck out and logged", "A doctor screen for every visit: patient summary, case sheet, materials and labs in one place, one tap on \"Start visit\" from the calendar, front desk or patient file", "Electronic case sheets per service for your specialty (Botox by area, filler, laser, dental exam, antenatal, pediatrics, physio...) plus your own templates", "Copy the last sheet, compare two visits, and lock a sheet with the doctor's signature", "A log of every time someone opens a patient record, and a screen lock after idle time", "Print layout: A4, A5 or a receipt printer, with margins for pre-printed letterhead"],
      soon: ["Medicine-time reminders for the patient on WhatsApp (KeChat)"],
    },
  },
  {
    id: "ai",
    status: "live",
    since: "2026-12-10",
    ar: {
      eyebrow: "المساعد الذكي (إضافة)",
      title: "مساعد ذكي يكتب الكشف بصوتك ويرد عليك من أرقام عيادتك",
      body: "الدكتور يقول الكشف بالعربي والسيستم يكتب الملاحظات والروشتة في ملف المريض. تسأل المساعد بالصوت أو الكتابة عن أي حاجة في عيادتك، والرد من بياناتك انت. ومدير مالي بيكتبلك كل أسبوع الإيراد وأكتر خدمات بتكسب وتعمل إيه.",
      bullets: [
        "كشف بالصوت: الشكوى والكشف والتشخيص والعلامات الحيوية والروشتة، وانت تراجع قبل الحفظ",
        "تحذير لو دوا في الروشتة بيتعارض مع حساسية المريض",
        "اسأل: «مين عليه فلوس؟» أو «مين ماجاش من ٣ شهور؟» أو «إيه أكتر يوم زحمة؟»",
        "تقرير مالي أسبوعي: الفواتير والمحصّل والمصاريف والصافي، والمكسب من كل خدمة بعد تكلفة الخامات",
        "المساعد جنبك في كل صفحة: زرار في الركن، يفهم انت في أنهي صفحة، وينبّهك بنفسه لفواتير متأخرة ومرضى غابوا ونواقص في المخزن",
        "زرار «لخّص بالذكاء الاصطناعي» في ملف المريض: تقرير للدكتور (التاريخ المرضي، آخر مرة، المطلوب النهارده) أو ملخص قصير للاستقبال (الزيارات والحجوزات والفلوس والباكدجات)",
        "أسماء المرضى وتليفوناتهم مش بتتبعت للذكاء الاصطناعي، ومش بتتستخدم في تدريب أي نماذج",
        "كل واحد بيشوف اللي صلاحياته تسمح بيه بس",
        "عربي أو إنجليزي أو روسي أو ألماني",
      ],
    soon: ["سكرتيرة واتساب AI على كي شات: ترد ٢٤ ساعة بالعامية، تحجز وتأكد وتلغي وتأجل، وتحوّل للريسبشن", "رسالة متابعة بعد الكشف حسب التخصص، والسكرتيرة تقرا الرد وتنبّه الدكتور لو المريض مش كويس"],
    },
    en: {
      eyebrow: "AI assistant (add-on)",
      title: "An AI assistant that writes up the visit from your voice and answers from your clinic's numbers",
      body: "The doctor speaks, and the system writes the visit note and prescription into the patient's file. Ask the assistant anything about your clinic by voice or text, answered from your own data. And a financial manager writes you a weekly report: revenue, your most profitable services, and what to do next.",
      bullets: [
        "Voice notes: complaint, examination, diagnosis, vitals and prescription, checked by you before saving",
        "A warning when a prescribed drug clashes with the patient's allergy",
        "Ask: \"Who owes us money?\", \"Who hasn't been back in 3 months?\" or \"What's our busiest day?\"",
        "Weekly money report: billed, collected, expenses, net, and the profit on each service after consumables",
        "The assistant stays beside you on every page: a button in the corner that knows which page you're on and points out unpaid invoices, patients who stopped coming and low stock on its own",
        "A Summarize with AI button on the patient's file: a doctor report (history, last time, what's due today) or a short reception brief (visits, bookings, money and packages)",
        "Patient names and phone numbers are never sent to the AI, and nothing is used to train models",
        "Everyone sees only what their role allows",
        "Arabic, English, Russian or German",
      ],
    soon: ["AI WhatsApp secretary on KeChat: answers 24/7 in the patient's dialect, books, confirms, cancels and reschedules, hands off to the front desk", "Post-visit follow-up by specialty; the secretary reads the answer and alerts the doctor when a patient isn't well"],
    },
  },
  {
    id: "crm",
    status: "live",
    since: "2026-12-10",
    ar: {
      eyebrow: "CRM والمتابعة",
      title: "ليدز ومتابعات ورجوع المرضى، وعائد كل حملة",
      body: "كل استفسار من إعلان أو ترشيح بيدخل كـ ليد لحد ما يبقى مريض. قواعد رجوع لكل تخصص بتطلعلك مين ميعاده جه (بوتوكس بعد ٤ شهور، تنظيف أسنان بعد ٦)، وتقرير بيقولك كل حملة جابت كام مريض وكام فلوس.",
      bullets: ["ليدز بمراحل من أول استفسار لحد ما يبقى مريض، وتتوزع بالدور على الاستقبال", "مهام متابعة: مكالمة، واتساب، طلب تقييم", "قواعد رجوع واطمئنان بعد الإجراء لكل تخصص، وتذكير الرجوع يتبعت على واتساب لوحده (KeChat) بحد يومي وساعات إرسال", "خطط العلاج اللي مستنية موافقة أو ماكملتش، برسالة فيها لينك الموافقة", "شرائح مرضى (مثلاً: مجاش من ٦ شهور، أو عيد ميلاده الأسبوع ده)", "أداء الفريق: سرعة أول رد ونسبة التحويل لكل موظف", "عائد كل مصدر وحملة بكود utm_campaign"],
      soon: [],
    },
    en: {
      eyebrow: "CRM & follow-up",
      title: "Leads, follow-ups, recalls and the return on every campaign",
      body: "Every enquiry from an ad or referral becomes a lead until it turns into a patient. Recall rules per specialty show who is due back (Botox after 4 months, dental cleaning after 6), and a report shows how many patients and how much revenue each campaign brought.",
      bullets: ["Lead pipeline from first enquiry to patient, shared round-robin across the front desk", "Follow-up tasks: call, WhatsApp, review request", "Recall and aftercare rules per specialty, with recall reminders sent on WhatsApp automatically (KeChat) within a daily cap and sending hours", "Treatment plans waiting for approval or left unfinished, with a message that carries the approval link", "Patient segments (e.g. not seen in 6 months, or birthday this week)", "Team performance: time to first reply and conversion per person", "Return by source and campaign via utm_campaign"],
      soon: [],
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
      bullets: ["الإيراد حسب الدكتور والخدمة والمصدر", "المصروفات وصافي الربح", "التحصيل حسب طريقة الدفع", "رسوم بيانية واضحة", "أكتر من ٤٠ تقرير في ٨ مجموعات: المواعيد، المرضى، الملف الطبي، الماليات، المخزون، التحاليل، الفريق، الأمان", "المرضى اللي بيلغوا أكتر من مرة، والإلغاء في آخر لحظة", "تصدير CSV لأي تقرير، ومتسجل مين صدّر وليه"],
      soon: ["تكلفة المريض من كل حملة إعلانية (مع KePixel)"],
    },
    en: {
      eyebrow: "Reports",
      title: "Reports that answer your questions",
      body: "Which doctor brings in the most? Which service earns? Instagram or Google? And what's the net profit after expenses and commissions?",
      bullets: ["Revenue by doctor, service and source", "Expenses and net profit", "Collections by payment method", "Clear charts", "Over 40 reports in 8 groups: appointments, patients, medical record, finance, stock, labs, team, security", "Patients who cancel more than once, and last-minute cancellations", "CSV export for any report, logged with who exported it and why"],
      soon: ["Cost per patient for each ad campaign (with KePixel)"],
    },
  },
  {
    id: "patients",
    status: "live",
    since: "2026-12-09",
    ar: {
      eyebrow: "المرضى",
      title: "ملف كامل لكل مريض",
      body: "زياراته وفواتيره وباكدجاته واللي عليه ومرات غيابه، ومصدره من أول يوم، وملفه الطبي ومتابعاته. وزرار واتساب يفتح الشات معاه على طول.",
      bullets: ["بحث سريع بالاسم أو الموبايل", "مصدر المريض (إعلان، ترشيح، زيارة)", "تاريخ كامل للزيارات والفواتير", "ميعاد الرجوع والمتابعات المفتوحة على الملف", "تنبيه مهم وتاجز (VIP، كرسي متحرك، بيخاف…) بيظهروا للفريق كله وفي الاستقبال", "ضيف مرضاك القدام من Excel أو CSV بتيمبليت جاهز، وتشوف المكرر والأخطاء قبل الحفظ", "صدّر كل مرضاك في ملف Excel أو CSV في أي وقت", "علامة على المريض اللي بيلغي كتير، في الاستقبال وفي ملفه"],
      soon: [],
    },
    en: {
      eyebrow: "Patients",
      title: "A full profile for every patient",
      body: "Visits, invoices, packages, balance and no-shows, where they came from on day one, plus their medical record and follow-ups. A WhatsApp button opens the chat straight away.",
      bullets: ["Quick search by name or phone", "Patient source (ad, referral, walk-in)", "Full history of visits and invoices", "Recall date and open follow-ups on the profile", "An important alert and tags (VIP, wheelchair, anxious…) the whole team sees, at the desk too", "Add your existing patients from Excel or CSV with a ready template, and see duplicates and errors before saving", "Export all your patients to Excel or CSV at any time", "A badge on patients who cancel often, at the desk and on their profile"],
      soon: [],
    },
  },
  {
    id: "team",
    status: "live",
    since: "2026-12-09",
    ar: {
      eyebrow: "الفريق والعمولات",
      title: "أكتر من دكتور، مواعيد شغل، وعمولات بتتحسب لوحدها",
      body: "ضيف الدكاترة والاستقبال والمحاسب، كل واحد بصلاحياته. كل دكتور يشوف مواعيده هو بس، وليه مواعيد شغل (حتى لو على فترتين)، وعمولته على الخدمات وجلسات الباكدجات بتتحسب أوتوماتيك.",
      bullets: ["أدوار جاهزة: مالك، مدير، دكتور، تمريض، استقبال، محاسب", "كل دكتور يشوف مواعيده ومرضاه بس", "مواعيد شغل لكل دكتور بفترات مقسومة", "عمولة بنسبة لكل دكتور، على الخدمات وجلسات الباكدجات", "سجل نشاط كامل تشوفه: مين عمل إيه وامتى", "دخول بجوجل", "أجازات الدكاترة بتاريخ معين، والحجز أونلاين بيقفل فيها لوحده", "فروع العيادة بعنوان وتليفون ولوكيشن لكل فرع", "وضع نهاري وليلي، وكل واحد في الفريق يختار", "أول ما تفتح حساب: ٤ أسئلة (مين، التخصص، حجم الفريق، المواعيد) والعيادة بتتجهز لوحدها بالخدمات والغرف والأجهزة والإقرارات والمتابعات", "جولة إعداد بتفتح لوحدها أول ما تدخل، خطوة بخطوة، ومعاها فيديو لكل خطوة", "فيديو شرح قصير لكل صفحة في البرنامج، بترجمة عربي وإنجليزي: زرار «إزاي الصفحة دي بتشتغل» فوق، وكل الفيديوهات مترتبة حسب القسم", "الواجهة بالعربي والإنجليزي والروسي والألماني: كل واحد في الفريق يختار لغته", "لو دكتور مش موجود، حجوزاته تتنقل لدكتور تاني فاضي بموافقة الاستقبال أو المدير"],
      soon: ["مواعيد ومخزون وخزنة لكل فرع لوحده"],
    },
    en: {
      eyebrow: "Team & commissions",
      title: "Several doctors, working hours, and commissions worked out for you",
      body: "Add doctors, reception and accountants, each with their own permissions. Each doctor sees only their own appointments, has working hours (split shifts too), and their commission on services and package sessions is calculated automatically.",
      bullets: ["Ready roles: owner, admin, doctor, nurse, reception, accountant", "Doctors see only their own appointments and patients", "Working hours per doctor, with split shifts", "A commission percentage per doctor, on services and package sessions", "A full activity log you can read: who did what and when", "Google sign-in", "Doctor time off on specific dates, closed for online booking automatically", "Clinic branches with an address, phone and map link each", "Day and night mode, each person on the team picks", "On sign-up, 4 questions (who, specialty, team size, hours) and the clinic sets itself up: services, rooms, devices, consent forms and recalls", "A guided setup that opens on your first login, step by step, with a video for each step", "A short how-to video for every page in the app, with Arabic and English captions: a How this page works button at the top, and every video grouped by section", "The app in Arabic, English, Russian and German: each person on the team picks their language", "If a doctor is away, their bookings move to a free doctor once the desk or a manager approves"],
      soon: ["A calendar, stock and cash drawer per branch"],
    },
  },
  {
    id: "freelance",
    status: "live",
    since: "2026-12-10",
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
    ar: {
      eyebrow: "التكاملات",
      title: "Webhooks وAPI: وصّل العيادة بأي سيستم",
      body: "صفحة تكاملات جوه النظام فيها Webhooks وAPI، فتقدر توصّل العيادة بـ Zapier أو Make أو n8n أو موقعك أو أي سيستم، وكل حجز أو دفع يوصل لحظياً.",
      bullets: ["Webhooks موقّعة لكل حجز وإلغاء ودفع وعميل محتمل، لـ Zapier وMake وn8n", "مفاتيح API لموقعك أو أي برنامج يحجز من جدول الدكاترة مباشرة", "سجل إرسال لكل تكامل، وإعادة محاولة تلقائية لمدة يوم كامل"],
      soon: ["KeChat: حجز وتأكيد وتذكير ومتابعة على واتساب", "KePixel: إرسال الحجوزات الحقيقية لميتا وجوجل وتيك توك", "بوابات دفع وتقسيط: Paymob وFawry وGeidea وMoyasar وTap وTabby وTamara وvalU", "التأمين الطبي: نفيس في السعودية وشركات إدارة التأمين في مصر", "روشتات وصفتي ونتايج المعامل (HL7 FHIR)", "فيزيتا وكشف أونلاين بجوجل ميت", "المحاسبة: وافق وزوهو بوكس", "زاتكا (فاتورة) والإيصال الإلكتروني المصري", "جوجل كالندر وتقييمات جوجل"],
    },
    en: {
      eyebrow: "Integrations",
      title: "Webhooks and API: connect the clinic to anything",
      body: "The integrations page inside the app has webhooks and an API, so you can connect the clinic to Zapier, Make, n8n, your website or any system, and every booking or payment arrives in real time.",
      bullets: ["Signed webhooks for every booking, cancellation, payment and lead, for Zapier, Make and n8n", "API keys so your website or any app can book straight from the doctors' schedules", "A delivery log for every integration, with automatic retries for a full day"],
      soon: ["KeChat: WhatsApp booking, confirmation, reminders and follow-up", "KePixel: send real bookings to Meta, Google and TikTok", "Payments and instalments: Paymob, Fawry, Geidea, Moyasar, Tap, Tabby, Tamara, valU", "Health insurance: NPHIES in Saudi Arabia and TPAs in Egypt", "Wasfaty prescriptions and lab results (HL7 FHIR)", "Vezeeta and online consultations with Google Meet", "Accounting: Wafeq and Zoho Books", "ZATCA (Fatoora) and the Egyptian e-receipt", "Google Calendar and Google reviews"],
    },
  },
  {
    id: "waitlist",
    status: "live",
    since: "2026-12-11",
    ar: {
      eyebrow: "قائمة الانتظار والمواعيد المتكررة",
      title: "ميعاد اتلغى؟ النظام يقولك مين يستاهله",
      body: "المريض اللي عايز ميعاد أقرب بيتسجل في قائمة الانتظار بالخدمة والدكتور والوقت اللي يناسبه. أول ما ميعاد يتلغى، بتشوف مين من القائمة يناسبه وتبعتله على واتساب بضغطة. ولكورسات العلاج بتحجز كل الجلسات مرة واحدة.",
      bullets: ["قائمة انتظار بالخدمة والدكتور والأيام والوقت (صبح، ضهر، ليل)", "المواعيد اللي اتلغت في الأسبوعين الجايين ومين يناسبها", "عرض الميعاد على المريض في رسالة واتساب جاهزة", "حجز متكرر: كل أسبوع أو أسبوعين أو ٤ أسابيع، لحد ٣٠ مرة", "لو أي ميعاد في السلسلة عليه تعارض، مفيش حاجة بتتحجز"],
      soon: ["إرسال الميعاد الفاضي أوتوماتيك على واتساب (KeChat)"],
    },
    en: {
      eyebrow: "Waitlist & repeat bookings",
      title: "A visit was cancelled? See who should get it",
      body: "Patients who want an earlier slot join the waitlist with the service, doctor and time that suit them. When a visit is cancelled you see who fits it and offer it on WhatsApp in one tap. For courses of treatment, book every session at once.",
      bullets: ["Waitlist by service, doctor, dates and time of day", "Cancelled visits in the next two weeks and who fits each one", "Offer the slot in a ready WhatsApp message", "Repeat bookings: every week, 2 weeks or 4 weeks, up to 30 times", "If any date in the series clashes, nothing is booked"],
      soon: ["Offer freed slots on WhatsApp automatically (KeChat)"],
    },
  },
  {
    id: "noshow",
    status: "live",
    since: "2026-12-13",
    ar: {
      eyebrow: "توقع الغياب",
      title: "اعرف مين غالباً مش هييجي قبل الميعاد",
      body: "كل ميعاد جاي واخد نسبة غياب متوقعة من تاريخ المريض نفسه وتاريخ عيادتك، ومعاها السبب: غاب قبل كده، حاجز من بدري، أول زيارة، لسه ما أكدش. وجنب كل ميعاد عالي المخاطرة: ابعتله تأكيد زيادة، اطلب عربون، أو شوف مين من قائمة الانتظار ياخد مكانه.",
      bullets: [
        "نسبة غياب متوقعة لكل ميعاد، بالأسباب",
        "شارة على كروت الاستقبال للمواعيد العالية المخاطرة",
        "رسالة تأكيد زيادة أو طلب عربون جاهزة على واتساب بضغطة",
        "طلب العربون فيه لينك دفع (كارت، محفظة، فوري، إنستاباي)، والميعاد يتأكد أول ما يتدفع",
        "المريض يأكد حضوره من صفحته بزرار واحد",
        "مين من قائمة الانتظار يناسب الميعاد لو صاحبه ما جاش",
        "انت بتحدد من أي نسبة الميعاد يبقى عالي المخاطرة ومن أي نسبة تطلب عربون",
      ],
      soon: ["تأكيد زيادة أوتوماتيك على واتساب قبل الميعاد بيوم (KeChat)"],
    },
    en: {
      eyebrow: "No-show prediction",
      title: "Know who will likely miss their visit, before it happens",
      body: "Every upcoming visit gets an expected no-show chance from the patient's own history and your clinic's, with the reasons: missed before, booked far ahead, first visit, not confirmed. Next to each high-risk visit: send an extra confirmation, ask for a deposit, or see who on the waitlist could take the slot.",
      bullets: [
        "Expected no-show chance for every visit, with reasons",
        "A badge on front desk cards for high-risk visits",
        "A ready WhatsApp message for an extra confirmation or a deposit, in one tap",
        "The deposit request carries a payment link (card, wallet, Fawry, InstaPay), and the visit is confirmed once it's paid",
        "Patients confirm from their own page with one button",
        "Who on the waitlist fits the slot if the patient doesn't come",
        "You set the level that counts as high risk and the level that asks for a deposit",
      ],
      soon: ["Automatic extra WhatsApp confirmation the day before (KeChat)"],
    },
  },
  {
    id: "plans",
    status: "live",
    since: "2026-12-11",
    ar: {
      eyebrow: "خطط العلاج",
      title: "خطة علاج بسعرها، والمريض يوافق عليها من موبايله",
      body: "اعمل عرض سعر لكذا جلسة أو إجراء: زراعة وتركيبات، كورس ليزر، علاج طبيعي للركبة. المريض بيوصله لينك على واتساب يراجع الخطة ويوقّع بصباعه، وانت تتابع اللي اتعمل وتعمل فاتورة باللي خلص.",
      bullets: ["بنود من خدماتك أو مكتوبة بإيدك، بالسنة أو المنطقة والمرحلة", "خصم على الخطة وتاريخ صلاحية للسعر", "موافقة بتوقيع إلكتروني من اللينك أو على تابلت العيادة", "متابعة البنود: مخطط، اتعمل، ملغي", "فاتورة بالبنود المختارة بنفس أسعار الخطة", "نسبة قبول الخطط وقيمتها"],
      soon: [],
    },
    en: {
      eyebrow: "Treatment plans",
      title: "A priced treatment plan the patient approves from their phone",
      body: "Quote several sessions or procedures: implants and crowns, a laser course, knee physiotherapy. The patient gets a WhatsApp link to review the plan and sign with a finger, and you track what's done and invoice it.",
      bullets: ["Items from your services or typed in, with tooth or area and phase", "A plan discount and a price valid-until date", "E-signature approval from the link or on the clinic tablet", "Track items: planned, done, cancelled", "Invoice the picked items at the plan's prices", "Plan acceptance rate and value"],
      soon: [],
    },
  },
  {
    id: "consents",
    status: "live",
    since: "2026-12-11",
    ar: {
      eyebrow: "الإقرارات الإلكترونية",
      title: "إقرار موافقة يتوقع على التابلت أو من موبايل المريض",
      body: "بدل الورق: نماذج إقرار جاهزة لكل تخصص (حقن، ليزر، أسنان، علاج طبيعي، تصوير، أطفال) تعدّلها براحتك. المريض يوقّع بصباعه في العيادة أو من لينك قبل ما ييجي، والإقرار بيتحفظ في ملفه بالتوقيع والوقت.",
      bullets: ["نماذج جاهزة لتخصصات عيادتك بضغطة", "كتابة وتعديل النماذج", "توقيع على التابلت في العيادة أو من لينك واتساب", "الإقرار بيتحفظ بالنص والتوقيع والوقت وطريقة التوقيع", "طباعة الإقرار الموقّع"],
      soon: [],
    },
    en: {
      eyebrow: "Electronic consent",
      title: "Consent forms signed on a tablet or the patient's phone",
      body: "No more paper: ready consent templates per specialty (injectables, laser, dental, physiotherapy, photos, children) that you can edit. Patients sign with a finger at the clinic or from a link before they come, and the form is kept on their file with the signature and time.",
      bullets: ["Ready templates for your specialties in one click", "Write and edit your own templates", "Sign on the clinic tablet or from a WhatsApp link", "Saved with the exact text, signature, time and how it was signed", "Print the signed form"],
      soon: [],
    },
  },
  {
    id: "labs",
    status: "live",
    since: "2026-12-11",
    ar: {
      eyebrow: "المعامل وملفات المريض",
      title: "تابع شغل المعامل، واحفظ التحاليل والأشعة على ملف المريض",
      body: "كل شغل رايح لمعمل برا (تركيبات أسنان، تحاليل، أشعة) متسجل بميعاد رجوعه وتكلفته، والمتأخر بيظهر لوحده. والتحاليل والأشعة والتقارير وصور البطاقة وكارت التأمين بتترفع على ملف المريض.",
      bullets: ["طلب معمل بالأسنان واللون والمطلوب وميعاد الرجوع", "تنبيه بالطلبات المتأخرة", "تسجيل التكلفة كمصروف بضغطة", "رفع PDF أو صور على ملف المريض", "الملفات الطبية للفريق الطبي بس", "كتالوج تحاليل بالوحدة والمعدل الطبيعي (ستات ورجالة)، ومجموعات جاهزة حسب تخصصك", "النتايج بتتعلّم عالي أو واطي أو حرج، وتشوف اتجاه كل تحليل عبر الزيارات", "لينك للمعمل يكتب فيه النتايج بنفسه من غير حساب", "المريض يرفع تحاليله وأوراقه القديمة من لينك البوابة، والدكتور يراجعها"],
      soon: [],
    },
    en: {
      eyebrow: "Labs & patient files",
      title: "Track lab work, and keep results and scans on the patient file",
      body: "Every job sent to an outside lab (dental work, blood tests, scans) is logged with its due date and cost, and late ones stand out. Lab results, scans, reports, ID and insurance cards are uploaded to the patient's file.",
      bullets: ["Lab orders with teeth, shade, work and due date", "Late orders flagged", "Record the cost as an expense in one click", "Upload PDFs or images to the patient file", "Clinical files visible to clinical staff only", "A test catalog with units and normal ranges (women and men), and ready panels for your specialty", "Results flagged high, low or critical, with each test's trend across visits", "A link for the outside lab to type results itself, no account needed", "Patients upload earlier tests and papers from their portal link, and the doctor reviews them"],
      soon: [],
    },
  },
  {
    id: "insurance",
    status: "live",
    since: "2026-12-11",
    ar: {
      eyebrow: "التأمين الطبي",
      title: "نصيب التأمين ونصيب المريض، والمطالبة لحد ما الفلوس توصل",
      body: "سجّل شركات التأمين ونسبة تغطية كل شركة، وبوليصة كل مريض. على الفاتورة بتعمل مطالبة بنصيب الشركة، والمريض يدفع نصيبه بس. وتتابع كل مطالبة: مستنية رد، اتوافق عليها، اترفضت، اتدفعت.",
      bullets: ["شركات التأمين بنسبة تغطية وحد أقصى للمطالبة", "بوليصة لكل مريض برقمها وتاريخ صلاحيتها", "مطالبة من الفاتورة بنصيب الشركة أوتوماتيك", "موافقة بمبلغ أقل، رفض بالسبب، وتسجيل الدفع على الفاتورة", "المطالبات المتأخرة والفلوس اللي عند شركات التأمين"],
      soon: ["ربط مباشر مع نفيس (NPHIES) في السعودية"],
    },
    en: {
      eyebrow: "Insurance",
      title: "The insurer's share, the patient's share, and the claim until it's paid",
      body: "Add insurers with their coverage, and each patient's policy. From the invoice you claim the insurer's share and the patient pays only theirs. Track every claim: waiting, approved, rejected, paid.",
      bullets: ["Insurers with coverage % and a cap per claim", "A policy per patient with number and expiry", "Claim the insurer's share from the invoice automatically", "Approve a lower amount, reject with a reason, record the payment on the invoice", "Late claims and money owed by insurers"],
      soon: ["Direct NPHIES connection in Saudi Arabia"],
    },
  },
  {
    id: "promos",
    status: "live",
    since: "2026-12-11",
    ar: {
      eyebrow: "أكواد الخصم",
      title: "أكواد خصم للعروض والمؤثرين، والخصم يتحسب لوحده",
      body: "اعمل كود لعرض العيد أو لمؤثرة أو لحملة: نسبة أو مبلغ، حد أدنى للفاتورة وأقصى خصم، عدد مرات، مرة لكل مريض، أو للمرضى الجداد بس. الاستقبال يكتبه على الفاتورة والخصم والضريبة يتحسبوا صح.",
      bullets: ["خصم بنسبة أو مبلغ ثابت، بحد أقصى", "أقل فاتورة، وعدد مرات الاستخدام", "مرة لكل مريض، أو للجداد بس", "تاريخ بداية ونهاية", "عدد مرات الاستخدام وإجمالي الخصم لكل كود"],
      soon: [],
    },
    en: {
      eyebrow: "Promo codes",
      title: "Promo codes for offers and influencers, worked out for you",
      body: "Create a code for an Eid offer, an influencer or a campaign: percent or amount, minimum invoice and maximum discount, number of uses, once per patient, or new patients only. Reception types it on the invoice and the discount and tax are worked out.",
      bullets: ["Percent or fixed discount, with a cap", "Minimum invoice and number of uses", "Once per patient, or new patients only", "Start and end dates", "Uses and total discount per code"],
      soon: [],
    },
  },
  {
    id: "loyalty",
    status: "live",
    since: "2026-12-11",
    ar: {
      eyebrow: "النقاط والترشيحات ورصيد المريض",
      title: "المريض ياخد نقاط ويرشّح صحابه، والعربون يبقى رصيد",
      body: "على كل فلوس المريض بيدفعها بياخد نقاط، ولما يرشّح حد ويدفع أول مرة الاتنين ياخدوا نقاط زيادة. النقاط بتتحول لرصيد. والعربون والدفعة المقدمة بيتسجلوا رصيد للمريض يتخصم من أي فاتورة، ويترد لو محتاج.",
      bullets: ["نقاط على كل دفعة بالنسبة اللي تختارها", "مكافأة للي رشّح وللمريض الجديد", "تحويل النقاط لرصيد", "عربون ودفعة مقدمة بتدخل الخزنة", "الدفع من الرصيد على أي فاتورة، ورد الفلوس", "أكتر المرضى نقاط وآخر الترشيحات"],
      soon: ["رسالة واتساب بالنقاط بعد كل زيارة (KeChat)"],
    },
    en: {
      eyebrow: "Points, referrals & patient credit",
      title: "Patients earn points and refer friends, and deposits become credit",
      body: "Patients earn points on what they pay, and when they refer someone who pays for the first time, both get bonus points. Points turn into credit. Deposits and advance payments are kept as patient credit that pays any invoice, and can be refunded.",
      bullets: ["Points on every payment at the rate you choose", "A bonus for the referrer and the new patient", "Turn points into credit", "Deposits and advances counted in the cash drawer", "Pay any invoice from credit, and refund it", "Top patients by points and recent referrals"],
      soon: ["A WhatsApp message with points after each visit (KeChat)"],
    },
  },
  {
    id: "website",
    status: "live",
    since: "2026-12-12",
    ar: {
      eyebrow: "موقع العيادة (إضافة)",
      title: "موقع لعيادتك في دقايق: ٥ تصميمات وألوانك ومحتوى لتخصصك",
      body: "اختار تصميم من خمسة، وظبّط ألوانك، والموقع بيتكتب لوحده حسب تخصصك: أسنان، جلدية، أطفال، نسا، عيون، علاج طبيعي وغيرهم. الخدمات والأسعار والدكاترة والمواعيد بتتسحب من البرنامج، وفيه زرار حجز وفورم بيدخل الحالة على الـCRM على طول.",
      bullets: ["٥ تصميمات تبدّل بينهم في أي وقت", "٨ ألوان جاهزة أو أي لون تختاره", "نصوص وأسئلة شائعة مكتوبة لـ ١١ تخصص", "الخدمات والأسعار والدكاترة والمواعيد من البرنامج", "زرار حجز أونلاين أو واتساب، وفورم «سيب رقمك»", "معاينة على الموبايل والكمبيوتر قبل النشر", "إضافة بـ ٣٤٩ ج.م في الشهر في مصر و١٢٩ ر.س في السعودية"],
      soon: ["دومين خاص باسم العيادة"],
    },
    en: {
      eyebrow: "Clinic website (add-on)",
      title: "A website for your clinic in minutes: 5 designs, your colours, copy for your specialty",
      body: "Pick one of five designs, set your colours, and the site writes itself for your specialty: dental, dermatology, paediatrics, OB/GYN, eyes, physiotherapy and more. Services, prices, doctors and hours come from the app, with a booking button and a form that drops the lead straight into the CRM.",
      bullets: ["5 designs you can switch between at any time", "8 ready colour pairs or any colour you like", "Copy and FAQ written for 11 specialties", "Services, prices, doctors and hours from the app", "Online booking or WhatsApp button, and a call-me-back form", "Preview on phone and desktop before publishing", "Add-on: EGP 349 a month in Egypt, SAR 129 in Saudi Arabia"],
      soon: ["Your own domain name"],
    },
  },
  {
    id: "marketing",
    status: "live",
    since: "2026-12-12",
    ar: {
      eyebrow: "أدوات التسويق والتحليلات (إضافات)",
      title: "١٠ أدوات تجيب مرضى جداد وترجّع القدام",
      body: "قسم «التسويق» في البرنامج فيه أدوات تشغّل كل واحدة لوحدها: تقييمات جوجل، روابط وQR بتعرف كل واحد جاب كام، فورم حالات لموقعك أو صفحتك، خطة سوشيال بأفكار لتخصصك، تهاني أعياد الميلاد والمناسبات، رجوع المرضى المنقطعين، وتحليلات للمرضى الجداد والرجوع وزيارات موقعك.",
      bullets: ["طلب تقييم جوجل بعد كل زيارة، والزعلان يوصلك إنت الأول", "روابط قصيرة وكود QR مع عدد الضغطات", "فورم تضيفه في أي موقع وكل رد بيبقى حالة في الـCRM", "أفكار بوستات لتخصصك وجدول نشر", "رسايل أعياد الميلاد ورمضان والأعياد باسم المريض", "قايمة اللي ماجوش من ٣ أو ٦ أو ١٢ شهر، ومين رجع بعد الرسالة", "تحليلات: المرضى الجداد ومصادرهم، الرجوع وقيمة المريض، الموقع والحجز", "كل أداة من ٦٩ ج.م أو ٢٥ ر.س في الشهر، والعشرة مع بعض بـ ٦٩٩ ج.م أو ٢٤٩ ر.س", "خصم ١٥٪ على ٣ أدوات أو أكتر، و٢٥٪ على ٥ أدوات أو أكتر"],
      soon: [],
    },
    en: {
      eyebrow: "Marketing tools & analytics (add-ons)",
      title: "10 tools that bring new patients and bring old ones back",
      body: "The app's Marketing section has tools you switch on one by one: Google reviews, links and QR codes that show what each brought, a lead form for your site or page, a social planner with ideas for your specialty, birthday and holiday greetings, win-back for lapsed patients, and analytics for new patients, retention and your site visits.",
      bullets: ["Ask for a Google review after every visit; unhappy patients reach you first", "Short links and QR codes with click counts", "A form for any website; every answer becomes a CRM lead", "Post ideas for your specialty and a posting calendar", "Birthday, Ramadan and Eid messages in the patient's name", "Patients with no visit in 3, 6 or 12 months, and who came back after the message", "Analytics: new patients and sources, retention and patient value, website and bookings", "From EGP 69 or SAR 25 a month per tool; all ten for EGP 699 or SAR 249", "15% off with 3 or more tools, 25% off with 5 or more"],
      soon: [],
    },
  },
  {
    id: "benchmarks",
    status: "live",
    since: "2026-12-13",
    ar: {
      eyebrow: "مقارنة بالسوق",
      title: "شوف عيادتك جنب عيادات تخصصك في مدينتك",
      body: "نسبة الإشغال، رجوع المرضى، الغياب، متوسط الفاتورة والمرضى الجداد: أرقامك جنب المتوسط وجنب أحسن ربع من عيادات نفس التخصص في مدينتك، وأسعار خدماتك جنب أسعار السوق. من غير أسماء عيادات خالص.",
      bullets: [
        "٥ أرقام: الإشغال، الرجوع، الغياب، متوسط الفاتورة، المرضى الجداد",
        "المتوسط وأحسن ربع من عيادات تخصصك في مدينتك، أو في بلدك لو مدينتك فيها عيادات قليلة",
        "أسعار خدماتك جنب أقل وأعلى سعر عند أغلب العيادات",
        "نصيحة عملية لكل رقم أقل من المتوسط",
        "أي رقم محسوب من ٥ عيادات على الأقل، ومفيش اسم عيادة ولا بيانات مرضى بتظهر",
        "تقدر توقف مشاركة أرقامك في أي وقت",
        "ضمن التقارير: في الباقة الثابتة، أو مع موديول التقارير بـ ٩٩ ج.م أو ٣٥ ر.س في الشهر",
      ],
      soon: [],
    },
    en: {
      eyebrow: "Market benchmarks",
      title: "See your clinic next to clinics in your specialty and city",
      body: "Occupancy, return rate, no-shows, average invoice and new patients: your numbers next to the middle and the top quarter of clinics in your specialty and city, and your service prices next to the market. No clinic names, ever.",
      bullets: [
        "5 numbers: occupancy, return rate, no-shows, average invoice, new patients",
        "The middle and the top quarter of clinics in your specialty and city, or your country when your city has few clinics",
        "Your service prices next to the range most clinics charge",
        "A practical tip for every number below the middle",
        "Every number comes from at least 5 clinics; no clinic names or patient data are ever shown",
        "Stop sharing your numbers at any time",
        "Part of Reports: in the fixed plan, or with the Reports module at EGP 99 or SAR 35 a month",
      ],
      soon: [],
    },
  },
  {
    id: "before-after",
    status: "live",
    since: "2026-12-13",
    ar: {
      eyebrow: "صور قبل وبعد",
      title: "صور قبل وبعد بموافقة المريض، وعلى موقع العيادة بضغطة",
      body: "للتجميل والأسنان والجلدية وغيرهم: اختار صورة «قبل» وصورة «بعد» من ملف المريض، واطلب موافقته على النشر بلينك توقيع على واتساب. بعد ما يوقّع، الحالة تظهر على موقع العيادة بسلايدر قبل وبعد، من غير اسمه.",
      bullets: [
        "الحالة من صور الملف الطبي، من غير ما ترفعها تاني",
        "موافقة نشر جاهزة يوقّعها المريض في العيادة أو من لينك على واتساب",
        "مفيش نشر من غير توقيع، ولو المريض سحب موافقته الصور بتتشال من الموقع فوراً",
        "سلايدر قبل وبعد على موقع العيادة، من غير اسم المريض",
        "بيانات الصورة المخفية (زي المكان) بتتشال قبل الحفظ",
        "صفحة لكل الحالات: منشورة، جاهزة للنشر، ومستنية موافقة",
        "النشر على الموقع مع إضافة موقع العيادة بـ ٣٤٩ ج.م أو ١٢٩ ر.س في الشهر",
      ],
      soon: [],
    },
    en: {
      eyebrow: "Before & after photos",
      title: "Before and after photos with the patient's consent, on your website in one click",
      body: "For aesthetics, dental, dermatology and more: pick a before and an after photo from the patient's file, and ask for publishing consent with a signing link on WhatsApp. Once signed, the case shows on your clinic website as a before/after slider, without the patient's name.",
      bullets: [
        "Cases made from the medical record photos, no second upload",
        "A ready publishing consent the patient signs at the clinic or from a WhatsApp link",
        "Nothing is published without a signature; if the patient withdraws, the photos come off the website at once",
        "A before/after slider on your clinic website, without the patient's name",
        "Hidden photo data (such as location) is removed before saving",
        "One page for every case: published, ready to publish, and waiting for consent",
        "Publishing on your website comes with the Clinic website add-on at EGP 349 or SAR 129 a month",
      ],
      soon: [],
    },
  },
] as const satisfies readonly Feature[];

export type FeatureId = (typeof features)[number]["id"];

const tr = { ru: ruFeatures, de: deFeatures };

/** Each feature's copy in one language; Russian and German sit on top of English. */
export function featureCopy(l: Locale) {
  return features.map((f) => {
    const copy = l === "ar" || l === "en" ? (f[l] as FeatureCopy) : withFallback(f.en as FeatureCopy, tr[l][f.id as FeatureId]);
    return { id: f.id as FeatureId, status: f.status as FeatureStatus, since: f.since, isNew: "isNew" in f ? f.isNew : false, ...copy };
  });
}
