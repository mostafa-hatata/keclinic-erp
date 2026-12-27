import type { FeatureId } from "./features";

/**
 * "What's new" on the site (/changelog and /en/changelog), newest first.
 * Add an entry whenever something ships that a clinic would notice.
 * `features` links the entry to sections of /features.
 */
export type ChangelogEntry = {
  date: string; // YYYY-MM-DD
  features: FeatureId[];
  ar: { title: string; body: string; points?: string[] };
  en: { title: string; body: string; points?: string[] };
};

export const changelog: ChangelogEntry[] = [
  {
    date: "2026-12-26",
    features: ["team"],
    ar: {
      title: "فيديو شرح لكل صفحة",
      body: "كل صفحة في البرنامج بقى ليها فيديو قصير بيوريك بتشتغل إزاي، بترجمة عربي وإنجليزي. هتلاقي زرار «إزاي الصفحة دي بتشتغل» فوق في الصفحة، وكل الفيديوهات في «فيديوهات الشرح» مترتبة حسب القسم.",
      points: ["جولة الإعداد بقى فيها فيديو لكل خطوة، وفي آخرها الفيديوهات اللي تتفرج عليها بعد كده"],
    },
    en: {
      title: "A how-to video for every page",
      body: "Every page in the app now has a short video showing how it works, with Arabic and English captions. Look for the How this page works button at the top of the page, and find every video, grouped by section, under Video tutorials.",
      points: ["The guided setup now has a video for every step, and ends with the videos to watch next"],
    },
  },
  {
    date: "2026-12-17",
    features: ["medical"],
    ar: {
      title: "زرار \"ابدأ الكشف\" في كل مكان",
      body: "شاشة الدكتور بقت بتفتح بزرار واحد من الحجز في المواعيد، ومن كارت المريض في الاستقبال، ومن ملف المريض، ومن الصفحة الرئيسية للدكتور. ولو الحجز النهارده، الزرار بيدخّل المريض \"جوه\" ويفتح الشاشة على طول.",
      points: ["الكيس شيت والتحاليل وكتالوج التحاليل في قايمة العلاج، والفيالات المفتوحة في قايمة المخزون"],
    },
    en: {
      title: "A \"Start visit\" button everywhere",
      body: "The doctor screen now opens with one button from the booking in the calendar, the patient's card at the front desk, the patient file and the doctor's home page. For a booking today, the button moves the patient to \"In session\" and opens the screen.",
      points: ["Case sheets, labs and the lab catalog are in the Treatment menu; open vials are in the Inventory menu"],
    },
  },
  {
    date: "2026-12-16",
    features: ["medical", "inventory", "labs", "reports", "team"],
    ar: {
      title: "شاشة الدكتور، كيس شيت لكل خدمة، ومخزون البوتوكس بالوحدة والمل",
      body: "كل زيارة ليها شاشة للدكتور فيها ملخص المريض والكيس شيت والخامات والتحاليل. والبوتوكس بقى بيتحسب صح: الدكتور يكتب خفف الفيال بكام مل، ويسجل اللي حقنه بالمل أو بالوحدة، والفيال بيتقسم على المرضى لحد ما يخلص.",
      points: [
        "كيس شيت إلكترونية جاهزة حسب تخصص العيادة، وقوالب خاصة بيكم، ونسخ ومقارنة وإمضاء",
        "مريضة خدت ١ مل والتانية ٠.٧ مل: بيتخصم ٤٠ و٢٨ وحدة من نفس الفيال، والهدر بعد الفتح بيتسجل بتكلفته",
        "الحجز بيحجز خاماته وبينبّه الاستقبال لو المخزون مش مكفي، والفاتورة بتخصم وإلغاؤها بيرجّع",
        "كتالوج تحاليل بمعدلات طبيعية، نتايج بتتعلّم لوحدها، ولينك للمعمل يكتب النتايج بنفسه",
        "المريض يرفع تحاليله القديمة من البوابة، ونقل حجوزات دكتور مش موجود لدكتور تاني بموافقة",
        "أكتر من ٤٠ تقرير بتصدير CSV، وسجل مين فتح ملف كل مريض، وقفل الشاشة بعد وقت",
      ],
    },
    en: {
      title: "A doctor screen, a case sheet per service, and Botox stock by units and ml",
      body: "Every visit now has a doctor screen with the patient summary, case sheet, materials and labs. Botox is counted properly: the doctor enters the vial's dilution, records the dose in ml or units, and the vial is shared across patients until it's empty.",
      points: [
        "Ready electronic case sheets for your specialty, your own templates, copy, compare and sign",
        "One patient took 1 ml and the next 0.7 ml: 40 and 28 units come off the same vial, and waste after opening is booked at cost",
        "Bookings hold their materials and warn the desk when stock is short; invoices deduct and voids return",
        "A lab catalog with normal ranges, results flagged automatically, and a link for the lab to type results itself",
        "Patients upload earlier tests from their portal, and an away doctor's bookings move to another doctor with approval",
        "Over 40 reports with CSV export, a log of who opened each patient record, and a screen lock after idle time",
      ],
    },
  },
  {
    date: "2026-12-15",
    features: ["reception", "calendar"],
    ar: {
      title: "صفحة رئيسية جديدة متفصّلة على يوم الدكتور",
      body: "أول ما تفتح كي كلينك تشوف مين جوه عندك، مين عليه الدور، ومين مستني برا وبقاله قد إيه، وتدخّل المريض أو تخلّص الكشف بضغطة من غير ما تروح الاستقبال.",
      points: ["مواعيد النهارده على خط زمني فيه «دلوقتي»، وعلى كل مريض: أول زيارة ولا راجع، الحساسية، والاستمارة الجديدة", "كارت «محتاج منك»: استمارات تتراجع، نتايج معامل وصلت أو اتأخرت، مرضى ميعاد متابعتهم جه، وفواتير مفتوحة", "الدكتور بيشوف مرضاه هو بس، وصاحب العيادة يبدّل بين «العيادة كلها» و«مرضايا»", "الفلوس والرسوم تحت، وبتظهر بس للي شغله فلوس", "على الموبايل اليوم بييجي الأول والأرقام تحت"],
    },
    en: {
      title: "A new home page built around the doctor's day",
      body: "Open KeClinic and see who is with you, who is next and who is waiting outside and for how long. Call a patient in or finish the visit in one tap, without going to the front desk.",
      points: ["Today's appointments on a timeline with a Now line, and on each patient: first visit or returning, allergies and new intake forms", "A Needs you card: intake forms to review, lab results back or overdue, patients due for a follow-up, and open invoices", "Doctors see only their own patients; owners switch between Whole clinic and My patients", "Money and charts sit at the bottom, and only for people who handle money", "On phones the day comes first and the numbers follow"],
    },
  },
  {
    date: "2026-12-15",
    features: ["ai"],
    ar: {
      title: "زرار «لخّص بالذكاء الاصطناعي» في ملف كل مريض",
      body: "بقى فيه كارت واضح فوق في ملف المريض: تختار «تقرير للدكتور» أو «ملخص للاستقبال» وتضغط، والمساعد يقرا الملف ويكتبلك الخلاصة في ثواني.",
      points: ["تقرير الدكتور: التاريخ المرضي، آخر مرة، المطلوب النهارده، وخلي بالك من إيه", "ملخص الاستقبال: الزيارات والحجوزات الجاية والفلوس اللي عليه والباكدجات، من غير أي بيانات طبية", "كل واحد بيشوف الملخص اللي دوره يسمح بيه بس", "زرار نسخ عشان تبعت الملخص لزميلك", "الملخص بيتحفظ، ولو الملف ما اتغيرش الضغطة تاني مش بتتحسب"],
    },
    en: {
      title: "A Summarize with AI button on every patient's file",
      body: "A clear card now sits at the top of the patient's file: pick Doctor report or Reception brief, press, and the assistant reads the file and writes you the gist in seconds.",
      points: ["Doctor report: medical history, last time, what's due today and what to watch out for", "Reception brief: past visits, upcoming bookings, money owed and packages, with no medical details", "Everyone sees only the summary their role allows", "A Copy button to pass the summary to a colleague", "Summaries are saved, and pressing again on an unchanged file costs nothing"],
    },
  },
  {
    date: "2026-12-15",
    features: ["crm"],
    ar: {
      title: "الـCRM بقى يفكّر المرضى لوحده",
      body: "تذكيرات الرجوع بقت تتبعت على واتساب لوحدها أول ما ميعاد المريض ييجي، حسب قواعد تخصصك (بوتوكس، تنظيف أسنان، جلسة ليزر...). وخطط العلاج اللي مستنية موافقة ظهرت في قايمة المتابعة، والليدز الجديدة بتتوزع بالدور على الفريق.",
      points: ["زرار «أوتوماتيك» على كل قاعدة رجوع، بحد أقصى في اليوم وساعات إرسال", "خطط علاج مستنية رد أو ماكملتش، برسالة فيها لينك الموافقة", "توزيع الليدز اللي جاية من واتساب والموقع والإعلانات بالدور", "أداء الفريق: سرعة أول رد ونسبة التحويل", "شريحة «عيد ميلاده الأسبوع ده» برسالة تهنئة جاهزة"],
    },
    en: {
      title: "The CRM now brings patients back on its own",
      body: "Recall reminders now go out on WhatsApp by themselves when a patient falls due, following your specialty's rules (Botox, dental cleaning, the next laser session...). Treatment plans waiting for approval show up in the follow-up list, and new leads are shared round-robin across the team.",
      points: ["An Auto switch on every recall rule, with a daily cap and sending hours", "Treatment plans unanswered or unfinished, with a message carrying the approval link", "Round-robin assignment for leads from WhatsApp, the website and ads", "Team performance: time to first reply and conversion", "A Birthday this week segment with a ready greeting"],
    },
  },
  {
    date: "2026-12-13",
    features: ["ai"],
    ar: {
      title: "المساعد الذكي بقى جنبك في كل صفحة",
      body: "زرار المساعد بقى في ركن الشاشة في كل صفحة، تفتحه وتسأله من غير ما تسيب شغلك، وبيفهم انت فين: في ملف مريض تقوله «لخّصلي المريض ده» ويفهم قصدك. وبينبّهك بنفسه للحاجات اللي محتاجة نظرة.",
      points: ["تحت على الشمال بالعربي، وتحت على اليمين بالإنجليزي", "تنبيهات من بياناتك: فواتير ماتدفعتش، نسبة غياب عالية، مرضى ماجوش من ٣ شهور، منتجات قربت تخلص، وتقرير الأسبوع جاهز", "تقدر تسأله عن أي تنبيه بضغطة، أو تقول «مش دلوقتي»", "أسئلة مقترحة حسب الصفحة اللي انت فيها"],
    },
    en: {
      title: "The AI assistant is now beside you on every page",
      body: "The assistant button now sits in the corner of every page, so you can ask without leaving what you're doing, and it knows where you are: in a patient's file, ask \"summarise this patient\" and it knows who you mean. It also points out things worth a look on its own.",
      points: ["Bottom-right in English, bottom-left in Arabic", "Heads-ups from your data: unpaid invoices, a high no-show rate, patients who haven't been back in 3 months, low stock, and this week's report", "Ask about any heads-up in one tap, or say Not now", "Suggested questions for the page you're on"],
    },
  },
  {
    date: "2026-12-13",
    features: ["noshow", "medical"],
    ar: {
      title: "توقع الغياب، وروشتة رقمية بكود QR",
      body: "صفحة «توقع الغياب» بتوريك المواعيد اللي غالباً صاحبها مش هييجي وليه، وجنب كل واحد تأكيد زيادة أو طلب عربون أو مريض من قائمة الانتظار ياخد مكانه. والروشتة بقى عليها كود QR: الصيدلية تمسحه تتأكد منها وتسجّل الصرف، والمريض يستلمها على واتساب.",
      points: ["نسبة غياب متوقعة لكل ميعاد بأسبابها، وشارة على كروت الاستقبال", "زرار «أكّد حضوري» في صفحة المريض", "صفحة للصيدلية تتأكد فيها من الروشتة وتسجّل إنها اتصرفت", "إرسال الروشتة للمريض على واتساب من صفحتها"],
    },
    en: {
      title: "No-show prediction, and digital prescriptions with a QR code",
      body: "The No-show risk page shows which visits will likely be missed and why, with an extra confirmation, a deposit request or a waitlist patient to take the slot next to each one. Prescriptions now carry a QR code: the pharmacy scans it to check it and record the dispensing, and the patient gets it on WhatsApp.",
      points: ["Expected no-show chance per visit with reasons, and a badge on front desk cards", "A Confirm I'm coming button on the patient's page", "A pharmacy page to check the prescription and mark it dispensed", "Send the prescription to the patient on WhatsApp from its page"],
    },
  },
  {
    date: "2026-12-13",
    features: ["before-after"],
    ar: {
      title: "صور قبل وبعد بموافقة المريض، وعلى موقع العيادة بسلايدر",
      body: "من ملف المريض اختار صورة «قبل» وصورة «بعد» واعمل منهم حالة. اطلب موافقة النشر بلينك توقيع على واتساب، وبعد ما المريض يوقّع انشرها على موقع العيادة بضغطة.",
      points: ["موافقة نشر جاهزة بتوقيع إلكتروني", "مفيش نشر من غير توقيع، والسحب بيشيل الصور من الموقع فوراً", "سلايدر قبل وبعد على الموقع من غير اسم المريض", "صفحة «قبل وبعد» فيها كل الحالات وحالة موافقتها"],
    },
    en: {
      title: "Before and after photos with the patient's consent, as a slider on your website",
      body: "In the patient's file, pick a before and an after photo and make a case. Ask for publishing consent with a WhatsApp signing link, and once the patient signs, publish it on your clinic website in one click.",
      points: ["A ready publishing consent with an e-signature", "Nothing is published without a signature; withdrawal takes the photos off the website at once", "A before/after slider on your website, without the patient's name", "A Before & after page with every case and its consent"],
    },
  },
  {
    date: "2026-12-13",
    features: ["benchmarks"],
    ar: {
      title: "مقارنة بالسوق: عيادتك جنب عيادات تخصصك في مدينتك",
      body: "صفحة جديدة تحت التقارير بتوريك الإشغال والرجوع والغياب ومتوسط الفاتورة والمرضى الجداد جنب المتوسط وأحسن ربع من عيادات تخصصك، وأسعار خدماتك جنب السوق. من غير أسماء.",
      points: ["أي رقم محسوب من ٥ عيادات على الأقل", "نصيحة لكل رقم أقل من المتوسط", "تقدر توقف مشاركة أرقامك في أي وقت"],
    },
    en: {
      title: "Market benchmarks: your clinic next to clinics in your specialty and city",
      body: "A new page under Reports shows your occupancy, return rate, no-shows, average invoice and new patients next to the middle and the top quarter of clinics in your specialty, and your prices next to the market. No names.",
      points: ["Every number comes from at least 5 clinics", "A tip for every number below the middle", "Stop sharing your numbers at any time"],
    },
  },
  {
    date: "2026-12-13",
    features: ["ai", "medical", "reports"],
    ar: {
      title: "المساعد الذكي: الكشف بصوتك، واسأل عيادتك، ومدير مالي كل أسبوع",
      body: "الدكتور يدوس «اكتب الكشف بالصوت» ويتكلم بالعربي، والسيستم يكتب الشكوى والتشخيص والعلامات الحيوية والروشتة وانت تراجع قبل الحفظ. ومن صفحة «المساعد الذكي» تسأل بالصوت أو الكتابة عن أي حاجة في عيادتك، وكل أسبوع المدير المالي بيكتبلك الإيراد وأكتر خدمات بتكسب وتعمل إيه.",
      points: ["الروشتة بتتحفظ في ملف المريض وبتتطبع زي أي روشتة، مع تحذير الحساسية", "أسئلة زي «مين عليه فلوس؟» و«مين ماجاش من ٣ شهور؟» والرد بأسماء المرضى ولينك لملفاتهم", "المكسب من كل خدمة بعد تكلفة الخامات", "أسماء المرضى وتليفوناتهم مش بتتبعت للذكاء الاصطناعي"],
    },
    en: {
      title: "AI assistant: dictate the visit, ask your clinic, and a weekly financial manager",
      body: "The doctor presses Dictate the visit and speaks; the system writes the complaint, diagnosis, vitals and prescription, and you check it before saving. On the AI assistant page, ask anything about your clinic by voice or text, and every week the financial manager writes up your revenue, most profitable services and what to do next.",
      points: ["The prescription is saved to the patient's file and prints like any other, with the allergy warning", "Questions like \"Who owes us money?\" and \"Who hasn't been back in 3 months?\", answered with patient names linked to their files", "Profit per service after consumables", "Patient names and phones are never sent to the AI"],
    },
  },
  {
    date: "2026-12-13",
    features: ["payments", "booking", "packages"],
    ar: {
      title: "الدفع أونلاين: عربون وباقات بالفيزا وفوري وإنستاباي والتقسيط",
      body: "ابعت للمريض لينك دفع، أو خلّي لينك الحجز يطلب العربون لوحده. المريض يدفع بالكارت أو المحفظة أو كود فوري أو إنستاباي أو بالتقسيط، والدفعة تتسجل لوحدها على حساب العيادة.",
      points: ["Paymob: كارت ومحافظ وvalU وسهولة وسيمبل وأمان في مصر، وتابي وتمارا ومدى في السعودية", "كود فوري يتدفع في أي منفذ", "إنستاباي بصورة التحويل، والـ AI يراجعها قبل ما تأكد", "العربون يأكد الحجز، والحجز اللي ماتدفعش يتلغي لوحده لو حبيت", "المريض يشتري الباقة من صفحة الحجز"],
    },
    en: {
      title: "Online payments: deposits and packages by card, Fawry, InstaPay and installments",
      body: "Send the patient a payment link, or let your booking link ask for the deposit by itself. They pay by card, wallet, Fawry code, InstaPay or in installments, and the payment records itself in the clinic's own account.",
      points: ["Paymob: cards, wallets, valU, Souhoola, Sympl and Aman in Egypt; Tabby, Tamara and mada in Saudi Arabia", "A Fawry code paid at any outlet", "InstaPay by transfer screenshot, checked by AI before you confirm", "A paid deposit confirms the visit; unpaid bookings can cancel themselves", "Patients buy packages from the booking page"],
    },
  },
  {
    date: "2026-12-13",
    features: ["directory", "booking"],
    ar: {
      title: "دليل كي كلينك للمرضى: اشتراكك بيجيب لك مرضى جداد",
      body: "بقى فيه دليل عام فيه العيادات المشتركة في كي كلينك: المريض بيدوّر بالتخصص والمدينة، بيشوف أسعارك ودكاترتك وتقييمات زياراتك الحقيقية، وبيحجز في جدولك على طول. شغّله من الإعدادات.",
      points: ["بحث بالتخصص والمدينة في مصر والسعودية", "صفحة لكل عيادة بالخدمات والأسعار والدكاترة والمواعيد", "تقييمات من المرضى اللي زاروا بس", "حجوزات الدليل متعلّم عليها في الاستقبال، وعددها في الإعدادات", "بـ ٤ لغات، وصفحاته بتظهر في جوجل"],
    },
    en: {
      title: "KeClinic patient directory: your subscription now brings you new patients",
      body: "There's now a public directory of clinics on KeClinic: patients search by specialty and city, see your prices, doctors and ratings from real visits, and book straight into your calendar. Turn it on in Settings.",
      points: ["Search by specialty and city in Egypt and Saudi Arabia", "A page for every clinic with services, prices, doctors and hours", "Ratings only from patients who visited", "Directory bookings are marked at reception, with a count in Settings", "In 4 languages, and its pages show in Google"],
    },
  },
  {
    date: "2026-12-12",
    features: ["patients"],
    ar: {
      title: "ضيف مرضاك القدام من Excel، وصدّرهم في أي وقت",
      body: "من صفحة المرضى اضغط «استيراد»: نزّل التيمبليت أو ارفع ملفك القديم، وهتشوف كل صف قبل ما يتحفظ. ومن «تصدير» تنزّل كل مرضاك في ملف Excel أو CSV.",
      points: ["تيمبليت Excel وCSV جاهز، والاسم والموبايل بس إجباريين", "الأرقام المصرية والسعودية بأي شكل: بالصفر، بكود الدولة، أو بأرقام عربي", "المكرر بيتعرف بالموبايل، وتختار تسيبه أو تكمّل خاناته الفاضية", "لحد ٥٠٠٠ مريض في الملف الواحد"],
    },
    en: {
      title: "Bring your existing patients in from Excel, and export them any time",
      body: "On the Patients page press Import: download the template or upload your old file, and you see every row before it's saved. Export downloads all your patients as Excel or CSV.",
      points: ["A ready Excel and CSV template; only name and mobile are required", "Egyptian and Saudi numbers in any form: with the 0, the country code or Arabic digits", "Duplicates are matched by mobile; leave them or fill their empty fields", "Up to 5,000 patients per file"],
    },
  },
  {
    date: "2026-12-12",
    features: ["team"],
    ar: {
      title: "جولة إعداد بتمسك إيدك أول ما تدخل",
      body: "أول ما تفتح عيادتك، بتظهر لك جولة بتعدّي معاك على كل خطوة: إيه فايدتها، فيديو قصير بيوريك، وزرار «اعملها دلوقتي». تقدر تتخطاها أو تكمّلها بعدين من الصفحة الرئيسية.",
      points: ["خطوة بخطوة مع «التالي» و«السابق» و«تخطي»", "بترجع لك عند أول خطوة لسه ما خلصتش", "زرار «كمّل الإعداد» في الصفحة الرئيسية"],
    },
    en: {
      title: "A guided setup that walks you through day one",
      body: "When you first open your clinic, a guided setup takes you through each step: why it matters, a short video, and a Do it now button. Skip it, or pick it up later from your home screen.",
      points: ["Step by step, with Next, Back and Skip", "Comes back at the first step you haven't finished", "A Continue setup button on your home screen"],
    },
  },
  {
    date: "2026-12-12",
    features: ["marketing"],
    ar: {
      title: "خصم على أدوات التسويق، وأسعارها في صفحة الأسعار",
      body: "كل ما تشغّل أدوات تسويق أكتر، تدفع أقل: خصم ١٥٪ على ٣ أدوات أو أكتر، و٢٥٪ على ٥ أو أكتر، والعشرة مع بعض بـ ٦٩٩ ج.م. وسعر كل أداة بقى موجود في صفحة الأسعار.",
      points: ["خصم ١٥٪ من ٣ أدوات و٢٥٪ من ٥ أدوات", "الخصم بيظهر في صفحة التسويق وفي الفاتورة", "سعر كل أداة في صفحة الأسعار لمصر والسعودية"],
    },
    en: {
      title: "A discount on marketing tools, and their prices on the pricing page",
      body: "The more marketing tools you turn on, the less you pay: 15% off with 3 or more, 25% off with 5 or more, and all ten for EGP 699. Every tool's price is now on the pricing page.",
      points: ["15% off from 3 tools, 25% off from 5 tools", "The discount shows on the marketing page and your bill", "Every tool's price on the pricing page, for Egypt and Saudi Arabia"],
    },
  },
  {
    date: "2026-12-12",
    features: ["website", "marketing"],
    ar: {
      title: "قسم التسويق: موقع لعيادتك و٩ أدوات تانية",
      body: "في القايمة قسم جديد اسمه «التسويق» فيه ١٠ إضافات تشغّل كل واحدة لوحدها. أولهم موقع للعيادة بـ ٥ تصميمات وألوانك ومحتوى مكتوب لتخصصك، وجنبه أدوات تجيب مرضى جداد وترجّع القدام.",
      points: ["موقع العيادة: ٥ تصميمات، ٨ ألوان، و١١ تخصص", "تقييمات جوجل، روابط وQR، وفورم حالات", "خطة سوشيال، تهاني المناسبات، ورجوع المنقطعين", "تحليلات المرضى الجداد والرجوع والموقع"],
    },
    en: {
      title: "Marketing: a website for your clinic and 9 more tools",
      body: "The menu has a new Marketing section with 10 add-ons you switch on one by one. First is a clinic website with 5 designs, your colours and copy written for your specialty, next to tools that bring new patients and bring old ones back.",
      points: ["Clinic website: 5 designs, 8 colour pairs, 11 specialties", "Google reviews, tracked links and QR, lead forms", "Social planner, holiday greetings and win-back", "Analytics for new patients, retention and your website"],
    },
  },
  {
    date: "2026-12-12",
    features: ["calendar", "cash", "inventory", "team"],
    ar: {
      title: "٤ فيديوهات شرح جديدة: الحجز والخزنة والمخزن والفريق",
      body: "في «فيديوهات الشرح» وفي «ابدأ عيادتك» بقى فيه فيديو لكل خطوة أساسية، بترجمة عربي.",
      points: ["احجز ميعاد من الكالندر", "افتح الخزنة واعمل فاتورة وحصّل", "ضيف منتج وحد إعادة الطلب", "ضيف فريقك بصلاحياتهم"],
    },
    en: {
      title: "4 new how-to videos: booking, cash drawer, stock and team",
      body: "Video tutorials and \"Get your clinic running\" now have a video for every key step, with captions.",
      points: ["Book an appointment from the calendar", "Open the cash drawer, invoice and collect", "Add a product and a reorder level", "Add your team with their permissions"],
    },
  },
  {
    date: "2026-12-11",
    features: ["team"],
    ar: {
      title: "كي كلينك بقى بالروسي والألماني كمان",
      body: "البرنامج والموقع بقوا بأربع لغات: عربي وإنجليزي وروسي وألماني. كل واحد في الفريق يختار لغته من قايمة الحساب، والعيادة نفسها بتفضل شغالة عادي.",
      points: ["كل شاشات البرنامج بالروسي والألماني", "قايمة لغات فيها الأربع لغات في البرنامج والموقع", "صفحات الموقع بالروسي على /ru وبالألماني على /de"],
    },
    en: {
      title: "KeClinic now speaks Russian and German too",
      body: "The app and the website now come in four languages: Arabic, English, Russian and German. Each person on the team picks their own language from the account menu, and the clinic keeps working as before.",
      points: ["Every app screen in Russian and German", "A language menu with all four languages in the app and on the site", "Website pages in Russian at /ru and in German at /de"],
    },
  },
  {
    date: "2026-12-11",
    features: ["team", "patients"],
    ar: {
      title: "فيديوهات شرح جوه البرنامج",
      body: "أول ما تفتح عيادتك هتلاقي في «ابدأ عيادتك» فيديوهات قصيرة بتوريك تعمل الخطوات إزاي، بصوت إنجليزي وترجمة عربي. وكلها موجودة في «فيديوهات الشرح» في القايمة.",
      points: ["جولة في البرنامج في دقيقة", "حط أسعار خدماتك", "ضيف أول مريض"],
    },
    en: {
      title: "How-to videos inside the app",
      body: "When you open your clinic, \"Get your clinic running\" now has short videos that show you how to do each step, with an English voice and Arabic captions. All of them live under Video tutorials in the menu.",
      points: ["A one-minute tour of the app", "Set your service prices", "Add your first patient"],
    },
  },
  {
    date: "2026-12-11",
    features: ["team", "consents", "crm"],
    ar: {
      title: "تسجيل أسهل، وعيادتك بتتجهز لوحدها من ٤ أسئلة",
      body: "صفحات الدخول وفتح الحساب اتعملت من جديد بالعربي والإنجليزي ونهاري وليلي. وبعد التسجيل بنسألك ٤ أسئلة بس: إنت مين، تخصصك، فريقك قد إيه، ومواعيدك. وعلى حسب إجاباتك العيادة بتتجهز لوحدها.",
      points: ["خدمات تخصصك بمددها", "كراسي الأسنان أو غرف الكشف وأجهزة الليزر على حسب حجم الفريق", "مواعيد العيادة، والكالندر بتاعك لو بتكشف بنفسك", "إقرارات الموافقة وتذكيرات المتابعة الخاصة بتخصصك"],
    },
    en: {
      title: "Easier sign-up, and your clinic sets itself up from 4 questions",
      body: "The sign-in and sign-up pages are redesigned in Arabic and English, light and dark. After sign-up we ask just 4 questions: who you are, your specialty, your team size and your hours. Your clinic is then set up from your answers.",
      points: ["Your specialty's services with their durations", "Dental chairs or treatment rooms, and laser devices, sized to your team", "Opening hours, and your own calendar if you treat patients yourself", "Consent forms and follow-up reminders for your specialty"],
    },
  },
  {
    date: "2026-12-11",
    features: ["calendar"],
    ar: {
      title: "الكالندر بشكل جديد: كل ميعاد كارت واضح",
      body: "كل ميعاد بقى كارت فيه الوقت واسم المريض والخدمة ولون الحالة، حتى ميعاد الربع ساعة بيتقري. وخط أحمر للوقت الحالي والصفحة بتفتح عنده.",
      points: ["ملخص اليوم جنب الجدول: كل حالة كام والجاي مين", "الجدول على مواعيد شغل العيادة، والساعات المقفولة متظللة", "لون لكل دكتور وعدد مواعيده فوق عموده"],
    },
    en: {
      title: "A new-look calendar: every booking is a clear card",
      body: "Each booking is now a card with the time, patient, service and status colour, and even a 15-minute visit is readable. A red line marks the current time and the page opens there.",
      points: ["A day summary beside the grid: counts by status and who's next", "The grid follows the clinic's working hours, with closed hours shaded", "A colour per doctor and their booking count above the column"],
    },
  },
  {
    date: "2026-12-11",
    features: ["inventory"],
    ar: {
      title: "تعديل الخدمات بالكامل، وخاماتها من نفس الصفحة",
      body: "كل خدمة ليها صفحة تعديل: الاسم والتخصص والمدة وعدد الجلسات والسعر. وتحتها الخامات اللي بتستهلكها والكمية، فبتتخصم من المخزن لوحدها لما الزيارة تخلص.",
      points: ["تكلفة الخامات في الجلسة والباقي من السعر قدامك", "عمود الخامات في جدول الخدمات", "الخدمة الجديدة بتفتح على صفحتها عشان تضيف خاماتها على طول"],
    },
    en: {
      title: "Edit services fully, with their materials on the same page",
      body: "Every service has an edit page: name, specialty, duration, sessions and price. Below it are the materials it uses and how much, so stock is deducted automatically when the visit is done.",
      points: ["Materials cost per session and what's left of the price", "A materials column in the services table", "A new service opens on its page so you can add its materials right away"],
    },
  },
  {
    date: "2026-12-11",
    features: ["integrations"],
    ar: {
      title: "Webhooks وAPI: وصّل العيادة بأي سيستم",
      body: "من صفحة التكاملات تقدر تضيف رابط webhook وكل حجز أو إلغاء أو دفع يوصله لحظياً وموقّع، أو تعمل مفتاح API لموقعك يحجز من جدول الدكاترة.",
      points: ["يشتغل مع Zapier وMake وn8n", "سجل إرسال وزرار إعادة إرسال", "إعادة محاولة تلقائية لمدة يوم"],
    },
    en: {
      title: "Webhooks and an API: connect the clinic to anything",
      body: "From the integrations page, add a webhook URL and every booking, cancellation or payment reaches it in real time, signed. Or create an API key so your website books from the doctors' schedules.",
      points: ["Works with Zapier, Make and n8n", "A delivery log with a resend button", "Automatic retries for a full day"],
    },
  },
  {
    date: "2026-12-11",
    features: ["waitlist", "plans", "consents", "labs", "insurance", "promos", "loyalty"],
    ar: {
      title: "١٠ حاجات كانت عند أغلى الأنظمة العالمية، بقت في كي كلينك",
      body: "درسنا أنظمة زي Jane وCliniko وZenoti وPabau وDentolize، واخترنا أكتر ١٠ حاجات العيادات بتسأل عليها وكانت ناقصة عندنا، وبنيناها بالعربي ولكل التخصصات.",
      points: [
        "قائمة انتظار تملى المواعيد اللي بتتلغي",
        "حجز متكرر لكورسات الجلسات",
        "خطط علاج بسعرها والمريض يوافق ويوقّع من موبايله",
        "إقرارات موافقة إلكترونية بتوقيع على التابلت أو من لينك",
        "تأمين طبي: بوالص المرضى ومطالبات الشركات لحد الدفع",
        "أكواد خصم للعروض والمؤثرين",
        "نقاط ولاء ومكافأة الترشيحات",
        "رصيد المريض: عربون ودفعات مقدمة ورد فلوس",
        "متابعة طلبات المعامل وميعاد رجوعها",
        "رفع التحاليل والأشعة والبطاقة على ملف المريض",
      ],
    },
    en: {
      title: "10 things from the priciest global systems, now in KeClinic",
      body: "We studied systems like Jane, Cliniko, Zenoti, Pabau and Dentolize, picked the 10 things clinics ask about most that we were missing, and built them in Arabic for every specialty.",
      points: [
        "A waitlist that fills cancelled slots",
        "Repeat bookings for courses of sessions",
        "Priced treatment plans patients approve and sign on their phone",
        "Electronic consent forms signed on a tablet or from a link",
        "Insurance: patient policies and claims until they're paid",
        "Promo codes for offers and influencers",
        "Loyalty points and referral rewards",
        "Patient credit: deposits, advance payments and refunds",
        "Lab order tracking with due dates",
        "Lab results, scans and ID cards uploaded to the patient file",
      ],
    },
  },
  {
    date: "2026-12-11",
    features: ["booking", "medical", "patients", "team"],
    ar: {
      title: "حاجات المريض والدكتور والتمريض حوالين الزيارة",
      body: "فكرنا في يوم كل واحد في العيادة وضفنا اللي كان ناقصه: المريض يجهز ويغيّر ميعاده ويقيّم، والدكتور يكتب روشتته وتقاريره في ثواني، والتمريض يسجل العلامات الحيوية، وصاحب العيادة يشوف التقييمات وسجل النشاط.",
      points: [
        "استمارة ما قبل الزيارة يملاها المريض من صفحته",
        "المريض يغيّر ميعاده بنفسه ويقيّم زيارته",
        "روشتة مطبوعة، روشتات جاهزة، وتحذير الحساسية",
        "شهادة مرضية وتقرير طبي وخطاب تحويل",
        "دور التمريض والعلامات الحيوية من الاستقبال",
        "أجازات الدكاترة، تنبيهات المريض، وسجل النشاط",
      ],
    },
    en: {
      title: "What patients, doctors and nurses need around the visit",
      body: "We walked through each person's day at the clinic and added what was missing: patients prepare, move and rate their visits, doctors write prescriptions and reports in seconds, nurses record vitals, and owners see ratings and an activity log.",
      points: [
        "A pre-visit form patients fill in from their page",
        "Patients move their own visit and rate it",
        "Printed prescriptions, saved prescriptions and allergy warnings",
        "Sick leave certificates, medical reports and referral letters",
        "A nurse role and vitals from the front desk",
        "Doctor time off, patient alerts and an activity log",
      ],
    },
  },
  {
    date: "2026-12-10",
    features: ["team", "booking"],
    ar: {
      title: "صفحة العيادة والفروع، وحسابك، والباقة، ووضع ليلي",
      body: "كل بيانات عيادتك في صفحة واحدة، وصفحة للباقة بالأسعار، ووضع نهاري وليلي من القايمة تحت.",
      points: [
        "بيانات العيادة: العنوان واللوكيشن والواتساب والرقم الضريبي على الفواتير",
        "مواعيد العمل بتظهر للمريض في صفحة الحجز",
        "فروع العيادة، والتخصصات تتضاف أو تتشال في أي وقت",
        "حسابي: الاسم وكلمة السر وقفل الحساب على الأجهزة التانية",
        "وضع نهاري وليلي، أو زي الجهاز",
      ],
    },
    en: {
      title: "Clinic page and branches, your account, plans, and night mode",
      body: "All your clinic's details on one page, a plan page with the prices, and day or night mode from the menu at the bottom.",
      points: [
        "Clinic details: address, map link, WhatsApp, and a tax number printed on invoices",
        "Opening hours shown to patients on the booking page",
        "Clinic branches, and specialties you can add or remove any time",
        "My account: name, password, and signing out other devices",
        "Day mode, night mode, or match the device",
      ],
    },
  },
  {
    date: "2026-12-10",
    features: ["inventory"],
    ar: {
      title: "الخامات بالكمية الفعلية لكل زيارة",
      body: "الخصم الأوتوماتيك لما الزيارة تخلص فضل زي ما هو، ودلوقتي الدكتور يقدر يصحح اللي استخدمه فعلاً في أي تخصص.",
      points: ["تعديل الكمية من الكالندر بعد ما الزيارة تخلص", "الزيادة بتتخصم والفرق بيرجع لنفس الباتش", "علامة حمرا في الاستقبال لو الزيارة صرفت أكتر من الموجود في المخزن"],
    },
    en: {
      title: "Materials by the amount each visit actually used",
      body: "Consumables still come out of stock automatically when a visit is completed. Now the doctor can correct what was really used, in any specialty.",
      points: ["Edit quantities from the calendar once the visit is done", "Extra use is deducted and the rest goes back to the same batch", "A red flag on the front desk when a visit used more than was in stock"],
    },
  },
  {
    date: "2026-12-10",
    features: ["freelance"],
    ar: {
      title: "حسابات للدكاترة الفري لانس",
      body: "الدكتور اللي بيشتغل في أكتر من مكان بقى ليه حساب واحد باسمه.",
      points: ["أجندة واحدة لكل العيادات", "أرباح كل مكان في الشهر", "لينك حجز شخصي", "مشاركة ملف مريض بموافقته ولمدة محددة"],
    },
    en: {
      title: "Accounts for freelance doctors",
      body: "Doctors who work in several places now get one account in their own name.",
      points: ["One agenda across clinics", "Monthly earnings per place", "A personal booking link", "Patient records shared with consent, for a set time"],
    },
  },
  {
    date: "2026-12-10",
    features: ["medical", "ai"],
    ar: {
      title: "الملف الطبي لكل تخصص، ومساعد ذكي اختياري",
      body: "خريطة أسنان، سجل حقن وليزر، روشتات وعلامات حيوية، صور قبل وبعد، وملخص قبل الكشف. وإضافة ذكاء اصطناعي بتلخص التاريخ المرضي من غير بيانات تعرّف المريض.",
    },
    en: {
      title: "Medical records per specialty, and an optional AI assistant",
      body: "A dental chart, an injection and laser log, prescriptions and vitals, before/after photos and a pre-visit brief. Plus an AI add-on that summarises the history without data that identifies the patient.",
    },
  },
  {
    date: "2026-12-10",
    features: ["crm"],
    ar: {
      title: "CRM: ليدز ومتابعات ورجوع المرضى",
      body: "مراحل لليدز، مهام متابعة، قواعد رجوع لكل تخصص، شرائح مرضى، وعائد كل حملة بكود utm_campaign.",
    },
    en: {
      title: "CRM: leads, follow-ups and recalls",
      body: "A lead pipeline, follow-up tasks, recall rules per specialty, patient segments, and the return on each campaign via utm_campaign.",
    },
  },
  {
    date: "2026-12-10",
    features: ["reception", "booking", "team", "inventory"],
    ar: {
      title: "الاستقبال، الحجز أونلاين، والفريق",
      body: "أكبر تحديث لشغل العيادة اليومي.",
      points: ["شاشة استقبال وطابور بأرقام وشاشة تليفزيون", "صفحة حجز أونلاين في الأوقات الفاضية بس، وبوابة للمريض", "أكتر من دكتور بمواعيد شغل وعمولات", "مخزن لكل تخصص وصرف الأقرب في الصلاحية الأول"],
    },
    en: {
      title: "Front desk, online booking and the team",
      body: "The biggest update yet to the clinic's daily work.",
      points: ["A front desk screen, numbered queue and waiting-room TV", "An online booking page with free slots only, and a patient portal", "Several doctors with working hours and commissions", "A store per specialty, first-expiry-first-out"],
    },
  },
  {
    date: "2026-12-10",
    features: ["integrations"],
    ar: {
      title: "صفحة التكاملات",
      body: "صفحة جوه النظام لتوصيل العيادة بباقي أدواتك.",
    },
    en: {
      title: "The integrations page",
      body: "A page inside the app for connecting the clinic to your other tools.",
    },
  },
  {
    date: "2026-12-09",
    features: ["calendar", "billing", "cash", "inventory", "packages", "reports", "patients", "team"],
    ar: {
      title: "إطلاق كي كلينك",
      body: "الكالندر من غير تعارض، الفواتير والدفع الجزئي، الخزنة اليومية، المخزون، الباكدجات والتقارير.",
    },
    en: {
      title: "KeClinic launches",
      body: "A clash-free calendar, invoices with partial payments, the daily cash drawer, stock, packages and reports.",
    },
  },
];
