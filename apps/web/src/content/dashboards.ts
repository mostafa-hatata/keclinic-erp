import type { Locale } from "@/lib/site";

/**
 * Home "your screen every morning" section: the three dashboards from the app (doctor, front desk,
 * owner) drawn in HTML. Labels follow apps/platform/src/lib/dict-dashboard.ts (PR 54) so the site
 * shows what the app really says. Names and numbers are examples (the section carries the
 * "illustration" caption).
 */
type Copy = {
  eyebrow: string;
  title: string;
  sub: string;
  points: { title: string; body: string }[];
  doctor: {
    tab: string;
    hello: string;
    summary: string;
    progress: string;
    inside: string;
    insideName: string;
    insideMeta: string;
    finish: string;
    next: string;
    nextName: string;
    nextMeta: string;
    firstVisit: string;
    callIn: string;
    waitingRoom: string;
    waiting: string[];
    scheduleTitle: string;
    now: string;
    schedule: { time: string; name: string; svc: string; state: "done" | "now" | "next" | "later" }[];
    needsTitle: string;
    needs: string[];
    kpis: { label: string; value: string; hint: string }[];
  };
  desk: { tab: string; title: string; live: string; queue: { no: string; name: string; st: string; tone: "amber" | "violet" | "sky" | "emerald" | "stone" }[]; booking: string };
  owner: { tab: string; title: string; total: string; byDoctor: { name: string; pct: number; value: string }[]; drawer: string; owed: string; owedValue: string };
};

const ar: Copy = {
  eyebrow: "شاشتك كل يوم",
  title: "افتح كي كلينك الصبح، تفهم يومك في نظرة",
  sub: "كل واحد بيشوف اللي يخصه أول ما يفتح: الدكتور مين جوه ومين عليه الدور، الاستقبال الطابور، وصاحب العيادة الفلوس. وكل حاجة بتتحدث لوحدها مع كل حجز ودفع.",
  points: [
    { title: "مين جوه ومين عليه الدور", body: "الدكتور يعرف المريض اللي جاي قبل ما يدخل: أول زيارة؟ استمارة جديدة؟" },
    { title: "محتاج منك", body: "استمارات تتراجع، نتايج معامل وصلت، ومرضى جه ميعاد متابعتهم، في مكان واحد." },
    { title: "الفلوس من غير ما تسأل", body: "تحصيل النهارده لكل دكتور، والخزنة اتقفلت بكام ومين استلم." },
  ],
  doctor: {
    tab: "شاشة الدكتور",
    hello: "صباح الخير د. هالة",
    summary: "مواعيد النهارده ١٢، فاضل منهم ٥ · في الانتظار ٢",
    progress: "٧ من ١٢",
    inside: "جوه دلوقتي",
    insideName: "منى أحمد",
    insideMeta: "متابعة حمل · من ٨ دقيقة",
    finish: "خلّص الكشف",
    next: "اللي عليه الدور",
    nextName: "يوسف سمير",
    nextMeta: "كشف أطفال · بعد ٥ دقيقة",
    firstVisit: "أول زيارة",
    callIn: "دخّله",
    waitingRoom: "في الانتظار",
    waiting: ["ريم خالد · مستني ٤ د", "سارة علي · مستني ١١ د"],
    scheduleTitle: "مواعيد النهارده",
    now: "دلوقتي",
    schedule: [
      { time: "١٠:٠٠", name: "نورا حسن", svc: "استشارة", state: "done" },
      { time: "١٠:٣٠", name: "منى أحمد", svc: "متابعة حمل وسونار", state: "now" },
      { time: "١١:٠٠", name: "يوسف سمير", svc: "كشف أطفال", state: "next" },
      { time: "١١:٣٠", name: "ريم خالد", svc: "متابعة", state: "later" },
    ],
    needsTitle: "محتاج منك",
    needs: ["٢ استمارة مريض محتاجة مراجعة", "٣ نتيجة معمل وصلت", "٤ مريض ميعاد متابعته جه"],
    kpis: [
      { label: "مرضى النهارده", value: "١٢", hint: "٧ اتكشفوا" },
      { label: "مرضى جدد الشهر ده", value: "٣٨", hint: "" },
      { label: "نسبة الغياب", value: "٦٪", hint: "آخر ٣٠ يوم" },
    ],
  },
  desk: {
    tab: "شاشة الاستقبال",
    title: "طابور النهارده",
    live: "مباشر",
    queue: [
      { no: "١٤", name: "منى أحمد", st: "جوه", tone: "violet" },
      { no: "١٥", name: "ريم خالد", st: "مستنية", tone: "amber" },
      { no: "١٦", name: "سارة علي", st: "مستنية", tone: "amber" },
      { no: "١٧", name: "يوسف سمير", st: "مؤكد", tone: "sky" },
      { no: "١٨", name: "علي محمود", st: "مؤكد", tone: "sky" },
      { no: "١٣", name: "نورا حسن", st: "خلص ودفع", tone: "emerald" },
    ],
    booking: "حجز جديد من إعلان إنستجرام",
  },
  owner: {
    tab: "شاشة صاحب العيادة",
    title: "تحصيل النهارده",
    total: "١٨٬٤٥٠ ج.م",
    byDoctor: [
      { name: "د. هالة · نسا", pct: 92, value: "٧٬٢٠٠" },
      { name: "د. كريم · أطفال", pct: 64, value: "٥٬٠٠٠" },
      { name: "العلاج الطبيعي", pct: 48, value: "٣٬٧٥٠" },
      { name: "الأسنان", pct: 32, value: "٢٬٥٠٠" },
    ],
    drawer: "الخزنة اتقفلت · فرق −٥٠ ج.م · استلمت سلمى",
    owed: "ديون على المرضى",
    owedValue: "٣٬٢٠٠ ج.م",
  },
};

const en: Copy = {
  eyebrow: "Your screen every day",
  title: "Open KeClinic in the morning and see your whole day at a glance",
  sub: "Everyone sees what's theirs the moment they open it: the doctor sees who's inside and who's next, the front desk sees the queue, the owner sees the money. It all updates by itself with every booking and payment.",
  points: [
    { title: "Who's inside, who's next", body: "Know the next patient before they walk in: first visit? new intake form?" },
    { title: "Needs you", body: "Forms to review, lab results back and patients due for a follow-up, in one place." },
    { title: "The money, without asking", body: "Today's collections per doctor, and how the drawer closed and who handled it." },
  ],
  doctor: {
    tab: "Doctor's screen",
    hello: "Good morning, Dr. Hala",
    summary: "5 of 12 appointments left today · 2 waiting outside",
    progress: "7 of 12",
    inside: "With you now",
    insideName: "Mona Ahmed",
    insideMeta: "Pregnancy follow-up · for 8 min",
    finish: "Finish visit",
    next: "Next up",
    nextName: "Youssef Samir",
    nextMeta: "Paediatric visit · in 5 min",
    firstVisit: "First visit",
    callIn: "Call in",
    waitingRoom: "Waiting room",
    waiting: ["Reem Khaled · waiting 4 min", "Sara Ali · waiting 11 min"],
    scheduleTitle: "Today's appointments",
    now: "Now",
    schedule: [
      { time: "10:00", name: "Noura Hassan", svc: "Consultation", state: "done" },
      { time: "10:30", name: "Mona Ahmed", svc: "Pregnancy follow-up", state: "now" },
      { time: "11:00", name: "Youssef Samir", svc: "Paediatric visit", state: "next" },
      { time: "11:30", name: "Reem Khaled", svc: "Follow-up", state: "later" },
    ],
    needsTitle: "Needs you",
    needs: ["2 intake forms to review", "3 lab results back", "4 patients are due for a follow-up"],
    kpis: [
      { label: "Patients today", value: "12", hint: "7 seen" },
      { label: "New patients this month", value: "38", hint: "" },
      { label: "No-show rate", value: "6%", hint: "Last 30 days" },
    ],
  },
  desk: {
    tab: "Front desk screen",
    title: "Today's queue",
    live: "Live",
    queue: [
      { no: "14", name: "Mona Ahmed", st: "Inside", tone: "violet" },
      { no: "15", name: "Reem Khaled", st: "Waiting", tone: "amber" },
      { no: "16", name: "Sara Ali", st: "Waiting", tone: "amber" },
      { no: "17", name: "Youssef Samir", st: "Confirmed", tone: "sky" },
      { no: "18", name: "Ali Mahmoud", st: "Confirmed", tone: "sky" },
      { no: "13", name: "Noura Hassan", st: "Done, paid", tone: "emerald" },
    ],
    booking: "New booking from an Instagram ad",
  },
  owner: {
    tab: "Owner's screen",
    title: "Collected today",
    total: "EGP 18,450",
    byDoctor: [
      { name: "Dr. Hala · OB/GYN", pct: 92, value: "7,200" },
      { name: "Dr. Karim · Paediatrics", pct: 64, value: "5,000" },
      { name: "Physiotherapy", pct: 48, value: "3,750" },
      { name: "Dental", pct: 32, value: "2,500" },
    ],
    drawer: "Drawer closed · −EGP 50 difference · handled by Salma",
    owed: "Owed by patients",
    owedValue: "EGP 3,200",
  },
};

const ru: Copy = {
  ...en,
  eyebrow: "Ваш экран каждый день",
  title: "Откройте KeClinic утром и увидьте весь день с одного взгляда",
  sub: "Каждый сразу видит своё: врач — кто на приёме и кто следующий, ресепшен — очередь, владелец — деньги. Всё обновляется само с каждой записью и оплатой.",
  points: [
    { title: "Кто на приёме, кто следующий", body: "Вы знаете следующего пациента до того, как он войдёт: первый визит? новая анкета?" },
    { title: "Ждёт вас", body: "Анкеты на проверку, готовые анализы и пациенты, которым пора на контроль, в одном месте." },
    { title: "Деньги без вопросов", body: "Выручка за сегодня по врачам и как закрылась касса и кто отвечал." },
  ],
  doctor: {
    ...en.doctor,
    tab: "Экран врача",
    hello: "Доброе утро, д-р Хала",
    summary: "Осталось 5 из 12 записей · 2 ждут",
    progress: "7 из 12",
    inside: "Сейчас на приёме",
    insideMeta: "Ведение беременности · 8 мин",
    finish: "Завершить приём",
    next: "Следующий",
    nextMeta: "Педиатр · через 5 мин",
    firstVisit: "Первый визит",
    callIn: "Пригласить",
    waitingRoom: "В зале ожидания",
    waiting: ["Reem Khaled · ждёт 4 мин", "Sara Ali · ждёт 11 мин"],
    scheduleTitle: "Записи на сегодня",
    now: "Сейчас",
    schedule: [
      { time: "10:00", name: "Noura Hassan", svc: "Консультация", state: "done" },
      { time: "10:30", name: "Mona Ahmed", svc: "Ведение беременности", state: "now" },
      { time: "11:00", name: "Youssef Samir", svc: "Педиатр", state: "next" },
      { time: "11:30", name: "Reem Khaled", svc: "Контроль", state: "later" },
    ],
    needsTitle: "Ждёт вас",
    needs: ["2 анкеты на проверку", "3 результата анализов готовы", "4 пациентам пора на контроль"],
    kpis: [
      { label: "Пациентов сегодня", value: "12", hint: "7 принято" },
      { label: "Новых за месяц", value: "38", hint: "" },
      { label: "Неявки", value: "6%", hint: "30 дней" },
    ],
  },
  desk: {
    ...en.desk,
    tab: "Экран ресепшена",
    title: "Очередь на сегодня",
    live: "Live",
    queue: [
      { no: "14", name: "Mona Ahmed", st: "На приёме", tone: "violet" },
      { no: "15", name: "Reem Khaled", st: "Ждёт", tone: "amber" },
      { no: "16", name: "Sara Ali", st: "Ждёт", tone: "amber" },
      { no: "17", name: "Youssef Samir", st: "Подтверждён", tone: "sky" },
      { no: "18", name: "Ali Mahmoud", st: "Подтверждён", tone: "sky" },
      { no: "13", name: "Noura Hassan", st: "Оплачено", tone: "emerald" },
    ],
    booking: "Новая запись из рекламы в Instagram",
  },
  owner: {
    ...en.owner,
    tab: "Экран владельца",
    title: "Выручка за сегодня",
    byDoctor: [
      { name: "Д-р Хала · гинекология", pct: 92, value: "7,200" },
      { name: "Д-р Карим · педиатрия", pct: 64, value: "5,000" },
      { name: "Физиотерапия", pct: 48, value: "3,750" },
      { name: "Стоматология", pct: 32, value: "2,500" },
    ],
    drawer: "Касса закрыта · разница −50 EGP · Сальма",
    owed: "Долги пациентов",
  },
};

const de: Copy = {
  ...en,
  eyebrow: "Ihr Bildschirm jeden Tag",
  title: "Morgens KeClinic öffnen und den ganzen Tag auf einen Blick sehen",
  sub: "Jeder sieht sofort, was ihn betrifft: die Ärztin, wer drin ist und wer als Nächstes kommt, der Empfang die Warteschlange, die Inhaberin das Geld. Alles aktualisiert sich mit jeder Buchung und Zahlung.",
  points: [
    { title: "Wer drin ist, wer als Nächstes", body: "Den nächsten Patienten kennen, bevor er eintritt: Erstbesuch? Neuer Anamnesebogen?" },
    { title: "Wartet auf Sie", body: "Bögen zur Prüfung, eingegangene Laborwerte und fällige Kontrollen an einem Ort." },
    { title: "Das Geld, ohne zu fragen", body: "Heutige Einnahmen pro Arzt, und wie die Kasse geschlossen hat und wer verantwortlich war." },
  ],
  doctor: {
    ...en.doctor,
    tab: "Ansicht Ärztin",
    hello: "Guten Morgen, Dr. Hala",
    summary: "Noch 5 von 12 Terminen heute · 2 warten",
    progress: "7 von 12",
    inside: "Jetzt bei Ihnen",
    insideMeta: "Schwangerschaftskontrolle · seit 8 Min.",
    finish: "Besuch beenden",
    next: "Als Nächstes",
    nextMeta: "Kinderarzt · in 5 Min.",
    firstVisit: "Erstbesuch",
    callIn: "Aufrufen",
    waitingRoom: "Wartezimmer",
    waiting: ["Reem Khaled · wartet 4 Min.", "Sara Ali · wartet 11 Min."],
    scheduleTitle: "Termine heute",
    now: "Jetzt",
    schedule: [
      { time: "10:00", name: "Noura Hassan", svc: "Beratung", state: "done" },
      { time: "10:30", name: "Mona Ahmed", svc: "Schwangerschaftskontrolle", state: "now" },
      { time: "11:00", name: "Youssef Samir", svc: "Kinderarzt", state: "next" },
      { time: "11:30", name: "Reem Khaled", svc: "Kontrolle", state: "later" },
    ],
    needsTitle: "Wartet auf Sie",
    needs: ["2 Anamnesebögen zu prüfen", "3 Laborergebnisse da", "4 Patienten zur Kontrolle fällig"],
    kpis: [
      { label: "Patienten heute", value: "12", hint: "7 behandelt" },
      { label: "Neue Patienten im Monat", value: "38", hint: "" },
      { label: "No-Show-Quote", value: "6 %", hint: "Letzte 30 Tage" },
    ],
  },
  desk: {
    ...en.desk,
    tab: "Ansicht Empfang",
    title: "Warteschlange heute",
    live: "Live",
    queue: [
      { no: "14", name: "Mona Ahmed", st: "Drin", tone: "violet" },
      { no: "15", name: "Reem Khaled", st: "Wartet", tone: "amber" },
      { no: "16", name: "Sara Ali", st: "Wartet", tone: "amber" },
      { no: "17", name: "Youssef Samir", st: "Bestätigt", tone: "sky" },
      { no: "18", name: "Ali Mahmoud", st: "Bestätigt", tone: "sky" },
      { no: "13", name: "Noura Hassan", st: "Fertig, bezahlt", tone: "emerald" },
    ],
    booking: "Neue Buchung aus einer Instagram-Anzeige",
  },
  owner: {
    ...en.owner,
    tab: "Ansicht Inhaber",
    title: "Heute eingenommen",
    byDoctor: [
      { name: "Dr. Hala · Gynäkologie", pct: 92, value: "7.200" },
      { name: "Dr. Karim · Pädiatrie", pct: 64, value: "5.000" },
      { name: "Physiotherapie", pct: 48, value: "3.750" },
      { name: "Zahnmedizin", pct: 32, value: "2.500" },
    ],
    drawer: "Kasse geschlossen · Differenz −50 EGP · Salma",
    owed: "Offen bei Patienten",
    owedValue: "3.200 EGP",
  },
};

export const dashboardsCopy: Record<Locale, Copy> = { ar, en, ru, de };
