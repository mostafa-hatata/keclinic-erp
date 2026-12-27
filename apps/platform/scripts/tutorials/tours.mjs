// Short captioned tours of every page: open it, then point at what matters, one
// caption per step. `spot` highlights an element, `click` / `type` act on it.
// Scenes run in order on one fresh clinic, so later ones can use earlier data.

const M = (s) => `main >> ${s}`;

/** step: [english, arabic, action?] — action: { spot } | { click } | { type: [sel, text] } | { point } | fn(h) */
function tour(id, start, steps) {
  return {
    id,
    start,
    steps: steps.map(([say, ar, act]) => ({
      say,
      ar,
      run: async (h) => {
        await h.sleep(400);
        if (!act) return;
        // a missing element only skips the highlight, never the video
        h.page.setDefaultTimeout(3000);
        try {
          if (typeof act === "function") await act(h);
          else if (act.spot) await h.spot(act.spot, act.ms ?? 2600);
          else if (act.point) await h.point(act.point);
          else if (act.click) await h.click(act.click, { wait: 900 });
          else if (act.type) await h.type(act.type[0], act.type[1]);
        } catch (e) {
          console.error(`  ${id}: ${String(e.message).split("\n")[0]}`);
        } finally {
          h.page.setDefaultTimeout(30000);
        }
      },
    })),
  };
}

export const tours = [
  // ---------- front desk
  tour("reception", "/reception", [
    ["The front desk shows today on one screen: who's coming, who's waiting, who's with the doctor, and who's done.", "الاستقبال بيوريك النهارده في شاشة واحدة: مين جاي، مين مستني، مين جوه مع الدكتور، ومين خلص.", { spot: M("h1"), ms: 1500 }],
    ["Move a patient along as their visit goes, and the board refreshes on its own.", "حرّك المريض مع كل مرحلة في زيارته، والشاشة بتتحدث لوحدها.", { spot: M("text=Waiting >> nth=0") }],
    ["Walk-in adds a patient straight to the queue, and Quick booking finds the next free slot.", "«حضور مباشر» بيضيف المريض للطابور على طول، و«حجز سريع» بيلاقي أقرب ميعاد فاضي.", { spot: M("text=Walk-in") }],
    ["Open the waiting room screen on a TV, so patients see when it's their turn.", "افتح شاشة صالة الانتظار على تلفزيون، عشان المرضى يعرفوا دورهم.", { spot: M("text=Waiting room screen") }],
  ]),
  tour("waitlist", "/waitlist", [
    ["The waitlist keeps patients who want an earlier slot.", "قايمة الانتظار فيها المرضى اللي عايزين ميعاد أقرب.", { spot: M("h1"), ms: 1500 }],
    ["Add the patient, the service, the doctor and the days that suit them.", "ضيف المريض والخدمة والدكتور والأيام اللي تناسبه.", { spot: M("text=Add to waitlist >> xpath=ancestor::*[contains(@class,'card')][1]") }],
    ["When a visit is cancelled, it shows up here with the patients who fit that slot.", "ولما ميعاد يتلغي، بيظهر هنا ومعاه المرضى اللي يناسبهم.", { spot: M("text=Freed slots") }],
  ]),
  tour("noshow", "/no-show", [
    ["No-show risk lists upcoming visits that are likely to be missed, worked out from each patient's history.", "«احتمال الغياب» بيوريك المواعيد اللي غالباً مش هتتحضر، من تاريخ كل مريض.", { spot: M("h1"), ms: 1500 }],
    ["Your clinic's no-show rate is on top, so you can see if it's getting better.", "نسبة الغياب في عيادتك فوق، عشان تشوف بتتحسن ولا لأ.", { spot: M("text=no-show rate") }],
    ["In Settings, choose when a visit counts as high risk and when to ask for a deposit.", "في الإعدادات، حدد إمتى الميعاد يبقى خطر عالي وإمتى تطلب عربون.", { spot: M("text=Settings >> xpath=ancestor::*[contains(@class,'card')][1]") }],
  ]),
  tour("timeoff", "/time-off", [
    ["Doctor time off blocks the days a doctor is away.", "«إجازات الدكاترة» بتقفل الأيام اللي الدكتور مش موجود فيها.", { spot: M("h1"), ms: 1500 }],
    ["Pick the doctor, the dates and an optional reason, then save.", "اختار الدكتور والتواريخ وسبب لو حابب، واحفظ.", { spot: M("text=Add time off >> xpath=ancestor::*[contains(@class,'card')][1]") }],
    ["Online booking and rescheduling then skip those days by themselves.", "والحجز أونلاين وتغيير المواعيد بيتخطوا الأيام دي لوحدهم.", { spot: M("text=Upcoming") }],
  ]),
  tour("reassign", "/reassign", [
    ["When a doctor can't come, move their bookings to another doctor from here.", "لما دكتور مايقدرش ييجي، انقل حجوزاته لدكتور تاني من هنا.", { spot: M("h1"), ms: 1500 }],
    ["Choose whose bookings and the dates, then press Show bookings.", "اختار حجوزات مين والتواريخ، ودوس «اعرض الحجوزات».", { spot: M("form >> nth=0") }],
    ["Pick the new doctor for each one. Nothing moves until you confirm.", "اختار الدكتور الجديد لكل حجز، ومفيش حاجة بتتنقل غير لما تأكد.", { point: M("text=Show bookings") }],
  ]),

  // ---------- patients and visits
  tour("patientfile", "/patients", [
    ["Open any patient to see their file.", "افتح أي مريض عشان تشوف ملفه.", (h) => h.click(M("tbody a >> nth=0"), { wait: 1500 })],
    ["Everything about them is here: visits, invoices, packages and balance.", "كل حاجة عنه هنا: الزيارات والفواتير والباكدجات والرصيد.", { spot: M("h1"), ms: 2000 }],
    ["Add documents, before and after photos, and prescriptions from the file.", "ضيف الورق وصور قبل وبعد والروشتات من الملف.", (h) => h.scroll(500, 2500)],
    ["Every visit links to its doctor screen, with the case sheet and notes.", "وكل زيارة ليها شاشة الدكتور، فيها الكشف والملاحظات.", (h) => h.scroll(0, 1200)],
  ]),
  tour("visit", "/patients", [
    ["The doctor screen is where the visit happens. Open it from the patient's visit, or from the calendar.", "شاشة الدكتور هي مكان الزيارة. افتحها من زيارة المريض أو من الكالندر.", async (h) => { await h.click(M("tbody a >> nth=0"), { wait: 1500 }); await h.click(M("a[href^='/visit/'] >> nth=0"), { wait: 1500 }); }],
    ["Start the visit, then fill in the case sheet for the service.", "ابدأ الزيارة، واملا الكشف الخاص بالخدمة.", { spot: M("h1"), ms: 2200 }],
    ["Write the prescription and notes, and finish the visit so it's ready to invoice.", "اكتب الروشتة والملاحظات، وخلّص الزيارة عشان تبقى جاهزة للفاتورة.", (h) => h.scroll(600, 2500)],
  ]),
  tour("feedback", "/feedback", [
    ["Patients rate every visit from their page once it's done.", "المرضى بيقيّموا كل زيارة من صفحتهم بعد ما تخلص.", { spot: M("h1"), ms: 1500 }],
    ["See ratings by doctor, and the latest comments.", "شوف التقييم لكل دكتور، وآخر التعليقات.", { spot: M("text=By doctor") }],
    ["A rating of three stars or less opens a follow-up, so you can call the patient.", "التقييم ٣ نجوم أو أقل بيفتح متابعة، عشان تكلم المريض.", { spot: M("text=Latest ratings") }],
  ]),

  // ---------- treatment
  tour("plans", "/plans", [
    ["A treatment plan is a quote for several visits that the patient approves before you start.", "خطة العلاج عرض سعر لكذا زيارة، المريض بيوافق عليه قبل ما تبدأ.", { spot: M("h1"), ms: 1500 }],
    ["Pick the patient, name the plan, and add its procedures and prices.", "اختار المريض، وسمّي الخطة، وضيف الإجراءات وأسعارها.", { spot: M("text=New plan >> xpath=ancestor::*[contains(@class,'card')][1]") }],
    ["Send it to the patient to approve, then book its visits from the plan.", "ابعتها للمريض يوافق، وبعدين احجز زياراتها من الخطة.", { point: M("text=New plan") }],
  ]),
  tour("consents", "/consents", [
    ["Consent forms are signed before a procedure, on a tablet at the clinic or from a link.", "الإقرارات بتتمضي قبل الإجراء، على تابلت في العيادة أو من لينك.", { spot: M("h1"), ms: 1500 }],
    ["Add the ready-made templates for your specialty with one click.", "ضيف القوالب الجاهزة لتخصصك بدوسة واحدة.", { spot: M("text=Add ready-made templates") }],
    ["Or write your own, and see every signed form under Recent forms.", "أو اكتب بتاعك، وشوف كل الإقرارات الممضية في «آخر الإقرارات».", { spot: M("text=New template >> xpath=ancestor::*[contains(@class,'card')][1]") }],
  ]),
  tour("casesheets", "/case-sheets", [
    ["Case sheets are the doctor's electronic form for each service.", "الكشوفات هي استمارة الدكتور الإلكترونية لكل خدمة.", { spot: M("h1"), ms: 1500 }],
    ["Add the ready-made templates for your specialty.", "ضيف القوالب الجاهزة لتخصصك.", { spot: M("text=Add the ready-made templates") }],
    ["Or build your own: one line per field, and link it to the services it's for.", "أو اعمل بتاعك: سطر لكل خانة، واربطه بالخدمات بتاعته.", { spot: M("text=New template >> xpath=ancestor::*[contains(@class,'card')][1]") }],
  ]),
  tour("labs", "/labs", [
    ["Lab orders track work sent to outside labs: dental work, blood tests and scans.", "طلبات المعامل بتتابع الشغل اللي بيروح لمعامل برّه: تركيبات وتحاليل وأشعة.", { spot: M("h1"), ms: 1500 }],
    ["Add the lab, the work, when it's due back and what it costs.", "ضيف المعمل والشغل وميعاد رجوعه وتكلفته.", { spot: M("text=New lab order >> xpath=ancestor::*[contains(@class,'card')][1]") }],
    ["Late orders stand out, so nothing is forgotten.", "الطلبات المتأخرة بتبان، فمفيش حاجة بتتنسي.", { spot: M("text=Lab orders >> nth=-1") }],
  ]),
  tour("labtests", "/labs/tests", [
    ["The lab catalog holds each test with its unit and normal range.", "دليل التحاليل فيه كل تحليل بوحدته والمعدل الطبيعي.", { spot: M("h1"), ms: 1500 }],
    ["Add the common tests in one click, or add your own.", "ضيف التحاليل المعتادة بدوسة، أو ضيف بتاعك.", { spot: M("text=Add the common tests") }],
    ["Results outside the normal range are flagged on the patient's file.", "النتايج اللي برّه المعدل بتتعلّم في ملف المريض.", { point: M("text=Add a test >> nth=-1") }],
  ]),
  tour("photos", "/photos", [
    ["Before and after photos live in the patient's file.", "صور قبل وبعد موجودة في ملف المريض.", { spot: M("h1"), ms: 1500 }],
    ["Here you see all of them, and which are waiting for the patient's consent.", "هنا بتشوفها كلها، وأنهي مستنية موافقة المريض.", { spot: M("text=Waiting for consent") }],
    ["Only photos the patient agreed to are shown on your clinic's website.", "والصور اللي المريض وافق عليها بس هي اللي بتظهر على موقع عيادتك.", { spot: M("text=Published") }],
  ]),

  // ---------- CRM
  tour("crm", "/crm", [
    ["The CRM overview shows today's follow-ups and where your patients come from.", "نظرة الـCRM بتوريك متابعات النهارده والمرضى جايين منين.", { spot: M("h1"), ms: 1500 }],
    ["See leads by source, and why visits were cancelled or missed.", "شوف العملاء المحتملين حسب المصدر، وليه المواعيد اتلغت أو اتفوتت.", { spot: M("text=Leads by source") }],
    ["And which campaigns actually bring patients back.", "وأنهي حملة فعلاً بترجّع مرضى.", { spot: M("text=Return by source") }],
  ]),
  tour("leads", "/crm/leads", [
    ["Leads are everyone who asked about you, from ads, WhatsApp or the website.", "العملاء المحتملين هم كل اللي سأل عليك، من الإعلانات أو واتساب أو الموقع.", { spot: M("h1"), ms: 1500 }],
    ["Add a lead with New lead, and move them along until they book.", "ضيف عميل من «عميل جديد»، وتابعه لحد ما يحجز.", (h) => h.spot("header >> text=New", 2000)],
    ["Search, and show converted or lost leads when you need them.", "ابحث، واعرض اللي حجزوا أو ضاعوا لما تحتاج.", { spot: M("text=Show converted and lost") }],
  ]),
  tour("followups", "/crm/tasks", [
    ["Follow-ups are the calls and messages your team has to do.", "المتابعات هي المكالمات والرسايل اللي فريقك لازم يعملها.", { spot: M("h1"), ms: 1500 }],
    ["Pick the patient, what to do, who does it and when.", "اختار المريض والمطلوب ومين يعمله وإمتى.", { spot: M("text=New follow-up >> xpath=ancestor::*[contains(@class,'card')][1]") }],
    ["Each person sees their own list, and today's tasks show on the CRM page.", "كل واحد بيشوف قايمته، ومهام النهارده بتظهر في صفحة الـCRM.", { point: M("text=Save") }],
  ]),
  tour("recalls", "/crm/recalls", [
    ["Recalls show who is due back: check-ups, unused package sessions, and missed visits.", "التذكيرات بتوريك مين معاده جه: متابعات، جلسات باكدج لسه، ومواعيد فاتت.", { spot: M("h1"), ms: 1500 }],
    ["The rules come from your specialty, so the list fills itself.", "القواعد جاية من تخصصك، فالقايمة بتتملي لوحدها.", { spot: M("p >> nth=0") }],
    ["Call or message each patient, and book them again in one step.", "كلم أو ابعت لكل مريض، واحجزله تاني في خطوة.", null],
  ]),
  tour("campaigns", "/crm/campaigns", [
    ["Campaigns show what every pound of ad spend brought back.", "الحملات بتوريك كل جنيه في الإعلانات رجّع كام.", { spot: M("h1"), ms: 1500 }],
    ["Add a campaign with its channel, spend and dates.", "ضيف الحملة بقناتها وصرفها وتواريخها.", { spot: M("text=New campaign >> xpath=ancestor::*[contains(@class,'card')][1]") }],
    ["Patients who came from it are counted, with the money they paid.", "المرضى اللي جم منها بيتعدّوا، ومعاهم الفلوس اللي دفعوها.", { spot: M("text=By patient source") }],
  ]),

  // ---------- finance
  tour("invoices", "/finance/invoices", [
    ["Invoices lists every invoice, what's paid and what's still owed.", "الفواتير فيها كل فاتورة، اللي اتدفع واللي لسه.", { spot: M("h1"), ms: 1500 }],
    ["Filter by unpaid to see who still owes you.", "فلتر على «غير مدفوعة» عشان تشوف مين لسه عليه.", { click: M("text=Unpaid >> nth=0") }],
    ["Open an invoice to take a payment, print it, or send it on WhatsApp.", "افتح الفاتورة عشان تحصّل أو تطبع أو تبعت على واتساب.", { click: M("text=All >> nth=0") }],
  ]),
  tour("expenses", "/finance/expenses", [
    ["Expenses records everything going out: rent, salaries, supplies and marketing.", "المصروفات بتسجل كل اللي خارج: إيجار ومرتبات وخامات وتسويق.", { spot: M("h1"), ms: 1500 }],
    ["Add the category, amount, method and date, then save.", "ضيف البند والمبلغ وطريقة الدفع والتاريخ واحفظ.", { spot: M("text=New expense >> xpath=ancestor::*[contains(@class,'card')][1]") }],
    ["Cash expenses come out of the drawer, and the month's totals by category show beside them.", "المصروفات الكاش بتتخصم من الدرج، وإجمالي الشهر لكل بند جنبها.", { spot: M("text=Expenses by category") }],
  ]),
  tour("finreports", "/finance/reports", [
    ["Financial reports show revenue, collections, expenses and net.", "التقارير المالية بتوريك الإيراد والتحصيل والمصروفات والصافي.", { spot: M("h1"), ms: 1500 }],
    ["Pick the period: today, a week, this month or the year.", "اختار الفترة: النهارده، أسبوع، الشهر، أو السنة.", { click: M("text=This month") }],
    ["See revenue by service, by doctor and by where patients came from.", "شوف الإيراد لكل خدمة ولكل دكتور وحسب المرضى جايين منين.", (h) => h.scroll(500, 2500)],
  ]),
  tour("commissions", "/finance/commissions", [
    ["Doctor commissions are worked out for you each month.", "عمولات الدكاترة بتتحسب لوحدها كل شهر.", { spot: M("h1"), ms: 1500 }],
    ["They count the services each doctor delivered and the package sessions they did.", "بتحسب الخدمات اللي كل دكتور عملها وجلسات الباكدجات.", { spot: M("p >> nth=0") }],
    ["Set each doctor's rate on the Team page.", "حدد نسبة كل دكتور من صفحة الفريق.", { point: M("text=Team") }],
  ]),
  tour("insurance", "/insurance", [
    ["Insurance keeps your insurers, patient policies and claims until the money arrives.", "التأمين فيه شركات التأمين وبوالص المرضى والمطالبات لحد ما الفلوس توصل.", { spot: M("h1"), ms: 1500 }],
    ["Add an insurer with its coverage and how fast it pays.", "ضيف الشركة بنسبة التغطية ومدة الدفع.", { spot: M("text=New insurer >> xpath=ancestor::*[contains(@class,'card')][1]") }],
    ["On the invoice, the insurer's share becomes a claim, and the rest is the patient's.", "في الفاتورة، نصيب التأمين بيبقى مطالبة، والباقي على المريض.", { spot: M("text=Claims >> nth=0") }],
  ]),
  tour("benchmarks", "/benchmarks", [
    ["Benchmarks put your numbers next to clinics like yours, with no names.", "المقارنة بتحط أرقامك جنب عيادات زيك، من غير أسامي.", { spot: M("h1"), ms: 1500 }],
    ["The comparison shows once enough clinics in your specialty are on KeClinic.", "المقارنة بتظهر لما يبقى فيه عيادات كفاية في تخصصك على كي كلينك.", { spot: M("p >> nth=1") }],
    ["Your data stays private, and you can stop sharing any time.", "بياناتك بتفضل خاصة، وتقدر توقف المشاركة في أي وقت.", { spot: M("text=How your data stays private") }],
  ]),

  // ---------- marketing
  tour("promos", "/promos", [
    ["Promo codes are for offers, campaigns and influencers.", "أكواد الخصم للعروض والحملات والإنفلونسرز.", { spot: M("h1"), ms: 1500 }],
    ["Set the code, the discount, the dates and how many times it can be used.", "حدد الكود والخصم والتواريخ وعدد مرات الاستخدام.", { spot: M("text=New code >> xpath=ancestor::*[contains(@class,'card')][1]") }],
    ["Type it on an invoice and the discount is applied for you.", "اكتبه في الفاتورة والخصم بيتحسب لوحده.", { point: M("text=Save") }],
  ]),
  tour("loyalty", "/loyalty", [
    ["Points and referrals reward patients for what they pay and who they bring.", "النقاط والترشيحات بتكافئ المرضى على اللي بيدفعوه واللي بيجيبوه.", { spot: M("h1"), ms: 1500 }],
    ["Turn the program on and set the points and what they're worth.", "شغّل البرنامج وحدد النقاط وقيمتها.", { spot: M("text=Program settings >> xpath=ancestor::*[contains(@class,'card')][1]") }],
    ["Points turn into credit the patient spends on their next invoice.", "النقاط بتتحول لرصيد المريض يصرفه في الفاتورة الجاية.", { spot: M("text=Patients with the most points") }],
  ]),
  tour("marketing", "/marketing", [
    ["Marketing tools bring new patients and bring old ones back.", "أدوات التسويق بتجيب مرضى جداد وبترجّع القدام.", { spot: M("h1"), ms: 1500 }],
    ["A clinic website, Google reviews, tracked links, lead forms and more.", "موقع للعيادة، تقييمات جوجل، لينكات متتبعة، فورمات وأكتر.", (h) => h.scroll(350, 2600)],
    ["Turn on only the tools you want, one by one or all together.", "شغّل الأدوات اللي عايزها بس، واحدة واحدة أو كلها مع بعض.", (h) => h.scroll(0, 1200)],
  ]),

  // ---------- stock
  tour("vials", "/inventory/vials", [
    ["Open vials tracks Botox, boosters and fillers by the unit.", "الفيالات المفتوحة بتتابع البوتوكس والبوستر والفيلر بالوحدة.", { spot: M("h1"), ms: 1500 }],
    ["Every open vial, what's left in it, and when it expires.", "كل فيال مفتوح، الباقي فيه، وإمتى بيخلص مفعوله.", { spot: M("text=Open vials >> nth=-1") }],
    ["Waste from the last 30 days shows what was thrown away.", "الهالك في آخر ٣٠ يوم بيوريك إيه اللي اترمى.", { spot: M("text=Waste, last 30 days") }],
  ]),
  tour("purchases", "/inventory/purchases", [
    ["Purchasing keeps your suppliers and purchase orders.", "المشتريات فيها الموردين وأوامر الشراء.", { spot: M("h1"), ms: 1500 }],
    ["Add a supplier, then make a purchase order for what you need.", "ضيف مورد، واعمل أمر شراء باللي محتاجه.", { spot: M("text=Suppliers") }],
    ["When it arrives, receive it, and the stock goes up by itself.", "ولما يوصل استلمه، والمخزون بيزيد لوحده.", { spot: M("text=Purchase orders >> nth=-1") }],
  ]),

  // ---------- setup
  tour("packages", "/packages", [
    ["Packages sell several sessions together, like six laser sessions for a better price.", "الباكدجات بتبيع كذا جلسة مع بعض، زي ٦ جلسات ليزر بسعر أحسن.", { spot: M("h1"), ms: 1500 }],
    ["Pick the service, the number of sessions, the price and how long it's valid.", "اختار الخدمة وعدد الجلسات والسعر والصلاحية.", { spot: M("text=New package >> xpath=ancestor::*[contains(@class,'card')][1]") }],
    ["Each patient's sessions left are tracked, and used when you book.", "الجلسات الباقية لكل مريض بتتحسب، وبتتخصم وانت بتحجز.", { spot: M("text=Patient packages") }],
  ]),
  tour("resources", "/resources", [
    ["Rooms and devices stop two bookings landing in the same place at once.", "الغرف والأجهزة بتمنع حجزين في نفس المكان في نفس الوقت.", { spot: M("h1"), ms: 1500 }],
    ["Onboarding already added yours. Rename them, or add more.", "التسجيل ضافهم لك. غيّر أساميهم أو ضيف تاني.", { spot: M("text=Add") }],
    ["Pick the room or device when you book, and clashes are blocked.", "اختار الأوضة أو الجهاز وانت بتحجز، والتعارض بيتمنع.", null],
  ]),
  tour("clinic", "/clinic", [
    ["Clinic holds your details: name, address, phone and WhatsApp.", "«العيادة» فيها بياناتك: الاسم والعنوان والتليفون والواتساب.", { spot: M("h1"), ms: 1500 }],
    ["They show to patients, on invoices and on your booking page.", "بتظهر للمرضى وعلى الفواتير وصفحة الحجز.", { spot: M("text=Clinic details >> xpath=ancestor::*[contains(@class,'card')][1]") }],
    ["Below, set your specialties, opening hours and branches.", "وتحت، حدد تخصصاتك ومواعيد الشغل والفروع.", (h) => h.scroll(900, 2800)],
  ]),
  tour("settings", "/settings", [
    ["Settings is where you choose how the app looks and its language.", "الإعدادات هي المكان اللي بتختار فيه شكل البرنامج ولغته.", { spot: M("h1"), ms: 1500 }],
    ["Turn on online booking and your patient portal.", "شغّل الحجز أونلاين وبوابة المرضى.", { spot: M("text=Online booking and patient portal") }],
    ["And list your clinic in the KeClinic patient directory.", "واعرض عيادتك في دليل مرضى كي كلينك.", { spot: M("text=KeClinic patient directory") }],
  ]),
  tour("reports", "/reports", [
    ["Reports keeps every report in one place.", "التقارير فيها كل تقرير في مكان واحد.", { spot: M("h1"), ms: 1500 }],
    ["Appointments, patients, finance, stock, labs and team.", "المواعيد والمرضى والحسابات والمخزن والمعامل والفريق.", (h) => h.scroll(400, 2600)],
    ["Open one, filter by date, and export it as CSV.", "افتح تقرير، فلتر بالتاريخ، وصدّره CSV.", (h) => h.scroll(0, 1200)],
  ]),
  tour("activity", "/activity", [
    ["The activity log shows who did what and when.", "سجل النشاط بيوريك مين عمل إيه وإمتى.", { spot: M("h1"), ms: 1500 }],
    ["Invoices, cash, medical records and team changes are all recorded.", "الفواتير والكاش والملفات الطبية وتغييرات الفريق كلها متسجلة.", { spot: M("p >> nth=0") }],
    ["Nobody can edit or delete it, not even the owner.", "ومحدش يقدر يعدّله أو يمسحه، حتى صاحب العيادة.", null],
  ]),
  tour("integrations", "/integrations", [
    ["Integrations connect KeClinic to the tools you already use.", "التكاملات بتربط كي كلينك بالأدوات اللي بتستخدمها.", { spot: M("h1"), ms: 1500 }],
    ["Like KeChat for WhatsApp messages and bookings.", "زي KeChat لرسايل وحجوزات واتساب.", { spot: M("text=KeChat >> nth=0") }],
    ["Open any one to see how it works.", "افتح أي واحد عشان تعرف بيشتغل إزاي.", (h) => h.scroll(400, 2400)],
  ]),
  tour("billing", "/billing", [
    ["Plan and billing shows your plan and the add-ons you have on.", "الباقة والفوترة بتوريك باقتك والإضافات المفعّلة.", { spot: M("h1"), ms: 1500 }],
    ["Choose a fixed plan with everything, or a flexible one with only what you use.", "اختار باقة ثابتة فيها كل حاجة، أو مرنة باللي بتستخدمه بس.", { spot: M("text=Clinic plan >> xpath=ancestor::*[contains(@class,'card')][1]") }],
    ["Add-ons like the AI assistant and WhatsApp messages are switched on here.", "الإضافات زي المساعد الذكي ورسايل واتساب بتتفعّل من هنا.", { spot: M("text=Add-ons") }],
  ]),
  tour("profile", "/profile", [
    ["My account has your name, your password and your preferences.", "حسابي فيه اسمك والباسورد وتفضيلاتك.", { spot: M("h1"), ms: 1500 }],
    ["Choose day or night mode and your language, just for you.", "اختار نهاري أو ليلي ولغتك، ليك انت بس.", { spot: M("text=Preferences >> xpath=ancestor::*[contains(@class,'card')][1]") }],
    ["And see every device signed in to your account.", "وشوف كل الأجهزة اللي داخلة على حسابك.", { spot: M("text=Devices") }],
  ]),

  // ---------- AI
  tour("assistant", "/assistant", [
    ["The AI assistant answers questions about your clinic, typed or spoken.", "المساعد الذكي بيرد على أسئلتك عن العيادة، كتابة أو بالصوت.", { spot: M("h1"), ms: 1500 }],
    ["Answers come from your own data: bookings, money, stock and patients.", "الإجابات من بياناتك انت: الحجوزات والفلوس والمخزن والمرضى.", { spot: M("p >> nth=0") }],
    ["It also writes you a financial report every week.", "وكمان بيكتبلك تقرير مالي كل أسبوع.", { spot: M("text=Financial manager") }],
  ]),
  tour("secretary", "/secretary", [
    ["The WhatsApp secretary answers patients on WhatsApp and books them for you.", "سكرتير واتساب بيرد على المرضى على واتساب وبيحجزلهم.", { spot: M("h1"), ms: 1800 }],
    ["See its conversations, and step in whenever you like.", "شوف محادثاته، وادخل في أي وقت.", null],
    ["Set what it can do and how it talks in its settings.", "حدد يقدر يعمل إيه وبيتكلم إزاي من إعداداته.", null],
  ]),
];
