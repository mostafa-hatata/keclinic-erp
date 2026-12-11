// The tutorial videos: what the voice says (English), the Arabic caption shown
// under it, and what happens on screen while it is said. Change a line here and
// re-run record.mjs; only changed lines are sent to ElevenLabs again.

export const scenes = [
  {
    id: "welcome",
    start: "/dashboard",
    steps: [
      {
        say: "Welcome to KeClinic. This is your home screen. Every day it shows today's appointments, the money you collected, and what patients still owe.",
        ar: "أهلاً بيك في كي كلينك. دي الصفحة الرئيسية، كل يوم بتوريك مواعيد النهارده، الفلوس اللي اتحصّلت، واللي لسه على المرضى.",
        run: async (h) => {
          await h.sleep(2500);
          await h.point("text=Collected today");
          await h.sleep(1500);
          await h.point("text=Owed by patients");
        },
      },
      {
        say: "This checklist gets your clinic running in about ten minutes. Every step has a short video, just like this one.",
        ar: "القايمة دي بتشغّل عيادتك في حوالي عشر دقايق، وكل خطوة ليها فيديو قصير زي ده.",
        run: async (h) => {
          await h.spot("[data-kc=start]", 3500);
        },
      },
      {
        say: "The menu on the left holds everything. Front desk, calendar and patients for daily work, and treatment, finance and stock further down.",
        ar: "القايمة اللي على الجنب فيها كل حاجة: الاستقبال والكالندر والمرضى للشغل اليومي، والعلاج والحسابات والمخزن تحت.",
        run: async (h) => {
          await h.spot("aside nav, aside >> nth=0", 4000);
        },
      },
      {
        say: "To jump anywhere, click the search bar, or press Control K, and type what you need.",
        ar: "عشان توصل لأي حاجة بسرعة، دوس على البحث أو Ctrl K واكتب اللي محتاجه.",
        run: async (h) => {
          await h.click("text=Search or type a command");
          await h.page.keyboard.type("calen", { delay: 110 });
          await h.sleep(1600);
          await h.page.keyboard.press("Escape");
        },
      },
      {
        say: "And the New button adds a booking, a patient, or an invoice from any page. Next, let's set your prices.",
        ar: "وزرار «جديد» بيضيف حجز أو مريض أو فاتورة من أي صفحة. يلا نحط أسعارك.",
        run: async (h) => {
          await h.click("header >> text=New");
          await h.sleep(2200);
          await h.page.keyboard.press("Escape");
        },
      },
    ],
  },
  {
    id: "services",
    start: "/dashboard",
    steps: [
      {
        say: "KeClinic already added the usual services for your specialty, each with its normal duration. Open Services from the menu.",
        ar: "كي كلينك ضاف الخدمات المعتادة لتخصصك، وكل خدمة بمدتها. افتح «الخدمات» من القايمة.",
        run: async (h) => {
          await h.sleep(1500);
          await h.click("aside >> a[href='/services']");
          await h.sleep(800);
        },
      },
      {
        say: "All that's left is your prices. Type the price next to a service, then press Save.",
        ar: "اللي فاضل أسعارك بس. اكتب السعر جنب الخدمة ودوس «حفظ».",
        run: async (h) => {
          const row = h.page.locator("tbody tr").nth(0);
          await h.type(row.locator("input[name=price]"), "1500");
          await h.click(row.getByRole("button", { name: "Save" }), { wait: 1200 });
        },
      },
      {
        say: "Let's price one more.",
        ar: "يلا نسعّر خدمة كمان.",
        run: async (h) => {
          const row = h.page.locator("tbody tr").nth(3);
          await h.type(row.locator("input[name=price]"), "400");
          await h.click(row.getByRole("button", { name: "Save" }), { wait: 1000 });
        },
      },
      {
        say: "Need something that isn't listed? At the bottom of the page, add a new service with its name, duration and price.",
        ar: "محتاج خدمة مش موجودة؟ في آخر الصفحة ضيف خدمة جديدة باسمها ومدتها وسعرها.",
        run: async (h) => {
          await h.spot("#nameEn >> xpath=ancestor::form[1]", 4500);
        },
      },
      {
        say: "Your prices fill in by themselves when you book and when you invoice.",
        ar: "أسعارك بتتحط لوحدها وانت بتحجز وانت بتعمل فاتورة.",
        run: async (h) => {
          await h.scroll(0);
        },
      },
    ],
  },
  {
    id: "patients",
    start: "/dashboard",
    steps: [
      {
        say: "To add a patient, open Patients from the menu.",
        ar: "عشان تضيف مريض، افتح «المرضى» من القايمة.",
        run: async (h) => {
          await h.sleep(600);
          await h.click("aside >> a[href='/patients']");
        },
      },
      {
        say: "Type their name and mobile number. The mobile is how you'll find them again in a second.",
        ar: "اكتب اسمه ورقم موبايله، وبالموبايل هتلاقيه تاني في ثانية.",
        run: async (h) => {
          await h.type("input[name=fullName]", "Mariam Adel");
          await h.type("input[name=phone]", "01001234567");
        },
      },
      {
        say: "Add gender and date of birth, and where they heard about you, so you can see which marketing brings patients.",
        ar: "ضيف النوع وتاريخ الميلاد، وعرف عنك منين، عشان تعرف أنهي إعلان بيجيب مرضى.",
        run: async (h) => {
          await h.select("select[name=gender]", { index: 2 });
          await h.click("input[name=birthDate]"); await h.page.keyboard.type("04181992", { delay: 90 });
          await h.type("input[name=source]", "Instagram");
        },
      },
      {
        say: "Press Save. The patient now appears in your list, and their file keeps every visit, invoice, document and prescription.",
        ar: "دوس «حفظ». المريض هيظهر في القايمة، وملفه بيجمع كل زياراته وفواتيره وورقه وروشتاته.",
        run: async (h) => {
          await h.click("form >> button:has-text('Save')", { wait: 1500 });
          await h.spot("text=Mariam Adel >> nth=-1", 2500);
        },
      },
    ],
  },
  {
    id: "booking",
    start: "/dashboard",
    steps: [
      {
        say: "To book an appointment, open the Calendar.",
        ar: "عشان تحجز ميعاد، افتح «الكالندر».",
        run: async (h) => {
          await h.sleep(600);
          await h.click("aside >> a[href='/appointments']", { wait: 900 });
        },
      },
      {
        say: "Press Book an appointment.",
        ar: "دوس «احجز ميعاد».",
        run: async (h) => {
          await h.click("text=Book an appointment >> nth=-1", { wait: 900 });
        },
      },
      {
        say: "Pick the patient, then the service. The length of the visit comes from the service.",
        ar: "اختار المريض وبعدين الخدمة، ومدة الزيارة بتيجي من الخدمة.",
        run: async (h) => {
          await h.select("#patientId", { index: 1 });
          await h.select("#serviceId", { index: 1 });
        },
      },
      {
        say: "Choose the date and time, and the doctor. KeClinic won't let two bookings clash for the same doctor or room.",
        ar: "اختار اليوم والساعة والدكتور. كي كلينك مش هيسمح بحجزين في نفس الوقت لنفس الدكتور أو الأوضة.",
        run: async (h) => {
          await h.point("#startsAt");
          await h.sleep(1200);
          await h.select("#providerUserId", { index: 1 });
        },
      },
      {
        say: "Press Save, and the appointment is on the calendar.",
        ar: "دوس «حفظ»، والميعاد هيظهر على الكالندر.",
        run: async (h) => {
          await h.click("#startsAt >> xpath=ancestor::form[1] >> button.btn-primary", { wait: 1800 });
          await h.scroll(0, 1500);
        },
      },
    ],
  },
  {
    id: "cash",
    start: "/dashboard",
    steps: [
      {
        say: "Start each day by opening the cash drawer. Go to Finance, then Cash drawer.",
        ar: "ابدأ يومك بفتح الدرج. روح «الحسابات» وبعدين «الدرج».",
        run: async (h) => {
          await h.sleep(600);
          await h.goto("/finance/cash");
        },
      },
      {
        say: "Enter the cash you're starting with, and press Open session.",
        ar: "اكتب الكاش اللي بتبدأ بيه ودوس «افتح الوردية».",
        run: async (h) => {
          await h.type("input[name=openingCash]", "500");
          await h.click("text=Open session", { wait: 1500 });
        },
      },
      {
        say: "To charge a patient, press New invoice, and pick the patient.",
        ar: "عشان تحاسب مريض، دوس «فاتورة جديدة» واختار المريض.",
        run: async (h) => {
          await h.goto("/finance/invoices/new");
          await h.select("select >> nth=0", { index: 1 });
        },
      },
      {
        say: "Add a service. Its price fills in by itself.",
        ar: "ضيف الخدمة، وسعرها هيتحط لوحده.",
        run: async (h) => {
          await h.click("button:has-text('Service')");
          await h.select("form select >> nth=1", { index: 1 });
        },
      },
      {
        say: "Choose how they paid, cash, card or InstaPay, and the amount. Leave it at zero if they'll pay later.",
        ar: "اختار طريقة الدفع، كاش أو كارت أو إنستاباي، والمبلغ. سيبه صفر لو هيدفع بعدين.",
        run: async (h) => {
          await h.click("button:has-text('InstaPay')");
          await h.click("button:has-text('Cash') >> nth=0");
          await h.click("form button:text-is('Total')");
        },
      },
      {
        say: "Create the invoice, and it's ready to print or send. At night, close the drawer and KeClinic shows any difference.",
        ar: "اعمل الفاتورة وهتبقى جاهزة للطباعة أو الإرسال. وبالليل اقفل الدرج وكي كلينك هيوريك أي فرق.",
        run: async (h) => {
          await h.click("form button.btn-primary.w-full", { wait: 2500 });
        },
      },
    ],
  },
  {
    id: "inventory",
    start: "/dashboard",
    steps: [
      {
        say: "Stock keeps track of what you use in sessions and what you sell. Open Stock from the menu.",
        ar: "المخزن بيتابع اللي بتستخدمه في الجلسات واللي بتبيعه. افتح «المخزن» من القايمة.",
        run: async (h) => {
          await h.sleep(600);
          await h.click("aside >> a[href='/inventory']", { wait: 900 });
        },
      },
      {
        say: "Add a product with its name, whether it's used in sessions or sold, and its unit.",
        ar: "ضيف المنتج باسمه، وهل بيتستخدم في الجلسات ولا بيتباع، ووحدته.",
        run: async (h) => {
          await h.type("#name", "Anaesthetic cartridge");
          await h.point("#kind");
          await h.type("#unit", "cartridge");
        },
      },
      {
        say: "Enter the cost, and a reorder level. When stock drops below it, KeClinic warns you.",
        ar: "اكتب التكلفة وحد إعادة الطلب، ولما المخزون يقل عنه كي كلينك هينبهك.",
        run: async (h) => {
          await h.type("#costPrice", "25");
          await h.type("#reorderLevel", "20");
        },
      },
      {
        say: "Type how many you have now, and save.",
        ar: "اكتب الكمية اللي عندك دلوقتي واحفظ.",
        run: async (h) => {
          await h.type("#openingQty", "100");
          await h.click("#openingQty >> xpath=ancestor::form[1] >> button.btn-primary", { wait: 1800 });
        },
      },
      {
        say: "You can also link products to a service, so every session takes what it uses out of stock by itself.",
        ar: "وتقدر تربط المنتجات بالخدمة، فكل جلسة تخصم اللي استخدمته من المخزن لوحدها.",
        run: async (h) => {
          await h.goto("/services");
          await h.spot("th:has-text('Materials')", 3000);
        },
      },
    ],
  },
  {
    id: "team",
    start: "/dashboard",
    steps: [
      {
        say: "Add your doctors, receptionists and accountants from Team.",
        ar: "ضيف الدكاترة والاستقبال والمحاسبين من «الفريق».",
        run: async (h) => {
          await h.sleep(600);
          await h.goto("/team");
        },
      },
      {
        say: "Enter their name and email, and a starting password you'll hand them.",
        ar: "اكتب الاسم والإيميل وباسورد مبدئي تديهوله.",
        run: async (h) => {
          await h.type("#st-name", "Dr. Karim Fouad");
          await h.type("#st-email", "karim@nourclinic.com", { delay: 45 });
          await h.type("#st-pass", "Welcome-2027", { delay: 45 });
        },
      },
      {
        say: "The role decides what they can see. A doctor sees only their own appointments, and reception doesn't see your reports.",
        ar: "الدور بيحدد هو يشوف إيه. الدكتور بيشوف مواعيده بس، والاستقبال مش بيشوف تقاريرك.",
        run: async (h) => {
          await h.spot("#st-role", 3500);
        },
      },
      {
        say: "For a doctor, add their title and commission, and tick Sees patients so they show up on the calendar.",
        ar: "للدكتور، ضيف لقبه ونسبته، وعلّم «بيكشف على مرضى» عشان يظهر في الكالندر.",
        run: async (h) => {
          await h.type("#st-title", "Orthodontist");
          await h.type("#st-com", "30");
          await h.click("label:has-text('Sees patients') >> nth=-1");
        },
      },
      {
        say: "Press Add, and they can sign in right away.",
        ar: "دوس «إضافة»، ويقدر يدخل على طول.",
        run: async (h) => {
          await h.click("#st-name >> xpath=ancestor::form[1] >> button.btn-primary", { wait: 2000 });
          await h.scroll(0, 1200);
        },
      },
    ],
  },
];
