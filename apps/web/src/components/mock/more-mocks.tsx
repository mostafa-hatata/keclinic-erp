/**
 * Illustrations for the newer modules (front desk, booking, medical record, AI, CRM,
 * freelance, integrations). Same rule as mocks.tsx: drawn in HTML, numbers are examples.
 * Texts live here per language so a new mock needs no change to the big dictionaries.
 */
import { Bot, CalendarCheck2, Check, Clock3, Megaphone, MonitorPlay, PhoneCall, Sparkles, Stethoscope, UserPlus, Wallet } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Locale } from "@/lib/site";

const t = {
  ar: {
    bench: "عيادتك جنب السوق",
    benchRows: [
      { k: "الإشغال", you: 68, mid: 61, top: 74, f: "٪" },
      { k: "نسبة الرجوع", you: 34, mid: 41, top: 52, f: "٪" },
    ],
    benchYou: "إنت",
    benchMid: "المتوسط",
    benchTop: "أحسن ربع",
    benchNote: "من ١٢ عيادة أسنان في القاهرة، من غير أسماء",
    ba: ["قبل", "بعد"],
    baTitle: "فيلر شفايف",
    baConsent: "المريضة وافقت على النشر",
    queueNow: "دلوقتي في الكشف",
    queueNext: "الجاي",
    queue: [
      { n: "١٢", name: "منى أحمد", dr: "د. هالة" },
      { n: "١٣", name: "يوسف سمير", dr: "د. كريم" },
      { n: "١٤", name: "مريض بدون ميعاد", dr: "د. هالة" },
    ],
    checkIn: "تسجيل وصول",
    walkIn: "كشف بدون ميعاد",
    tv: "شاشة الانتظار",
    bookTitle: "احجز في عيادة د. هالة",
    bookSvc: "كشف أطفال · ٢٠ دقيقة",
    bookDays: ["السبت", "الأحد", "الاتنين"],
    bookSlots: ["٥:٠٠", "٥:٣٠", "٦:٣٠", "٧:٠٠"],
    bookCta: "أكّد الحجز",
    teeth: "خريطة الأسنان",
    legend: [
      { c: "bg-red-400", k: "تسوس" },
      { c: "bg-sky-400", k: "حشو" },
      { c: "bg-amber-400", k: "مخطط" },
    ],
    brief: "قبل ما تدخل",
    briefLines: ["آخر زيارة: من ٣ أسابيع (حشو ٣٦)", "مستحق: عصب ٤٦ (خطة مفتوحة)", "حساسية: بنسلين"],
    aiTitle: "ملخص ذكي",
    aiBody: "مريضة ٣٢ سنة، ضغط مرتفع على علاج من سنتين، آخر قياس ١٣٠/٨٥. حساسية بنسلين. متابعة السكر التراكمي ميعادها جه.",
    aiNote: "من غير اسم أو تليفون",
    crmCols: [
      { k: "جديد", n: 8 },
      { k: "مهتم", n: 5 },
      { k: "حجز", n: 3 },
    ],
    crmLead: "سلمى · من إعلان إنستجرام",
    crmTask: "كلّمها بكرة ١١ ص",
    recall: "ميعاد رجوعهم جه",
    recallItems: ["تطعيمات أطفال · ٩ مرضى", "تنظيف أسنان · ١٢ مريض"],
    roi: "عائد الحملات",
    roiRows: [
      { k: "ramadan_offer", v: "٢٢ مريض · ٤٨٬٠٠٠" },
      { k: "checkup_dec", v: "٩ مرضى · ٢١٬٥٠٠" },
    ],
    places: "أماكن الشغل",
    placeRows: [
      { k: "عيادة النخبة (كي كلينك)", v: "١٢٬٤٠٠" },
      { k: "مستشفى السلام", v: "٨٬٠٠٠" },
      { k: "عيادتي الخاصة", v: "٦٬٣٠٠" },
    ],
    earnings: "أرباح الشهر",
    total: "٢٦٬٧٠٠ ج.م",
    integ: [
      { k: "Webhooks", m: "</>", s: "شغال", tone: "bg-zinc-900" },
      { k: "API keys", m: "API", s: "شغال", tone: "bg-indigo-600" },
      { k: "Zapier", m: "ZP", s: "شغال", tone: "bg-orange-500" },
      { k: "n8n", m: "n8n", s: "شغال", tone: "bg-rose-500" },
    ],
  },
  en: {
    bench: "Your clinic next to the market",
    benchRows: [
      { k: "Occupancy", you: 68, mid: 61, top: 74, f: "%" },
      { k: "Return rate", you: 34, mid: 41, top: 52, f: "%" },
    ],
    benchYou: "You",
    benchMid: "Middle",
    benchTop: "Top quarter",
    benchNote: "From 12 dental clinics in Cairo, no names",
    ba: ["Before", "After"],
    baTitle: "Lip filler",
    baConsent: "Patient agreed to publishing",
    queueNow: "Now seeing",
    queueNext: "Next",
    queue: [
      { n: "12", name: "Mona Ahmed", dr: "Dr. Hala" },
      { n: "13", name: "Youssef Samir", dr: "Dr. Karim" },
      { n: "14", name: "Walk-in patient", dr: "Dr. Hala" },
    ],
    checkIn: "Check in",
    walkIn: "Walk-in",
    tv: "Waiting-room TV",
    bookTitle: "Book with Dr. Hala's clinic",
    bookSvc: "Pediatric visit · 20 min",
    bookDays: ["Sat", "Sun", "Mon"],
    bookSlots: ["5:00", "5:30", "6:30", "7:00"],
    bookCta: "Confirm booking",
    teeth: "Tooth chart",
    legend: [
      { c: "bg-red-400", k: "Caries" },
      { c: "bg-sky-400", k: "Filling" },
      { c: "bg-amber-400", k: "Planned" },
    ],
    brief: "Before you go in",
    briefLines: ["Last visit: 3 weeks ago (filling 36)", "Due: root canal 46 (open plan)", "Allergy: penicillin"],
    aiTitle: "AI summary",
    aiBody: "32-year-old, hypertension on treatment for 2 years, last reading 130/85. Penicillin allergy. HbA1c follow-up is due.",
    aiNote: "No name or phone sent",
    crmCols: [
      { k: "New", n: 8 },
      { k: "Interested", n: 5 },
      { k: "Booked", n: 3 },
    ],
    crmLead: "Salma · from an Instagram ad",
    crmTask: "Call tomorrow 11 am",
    recall: "Due back",
    recallItems: ["Child vaccines · 9 patients", "Dental cleaning · 12 patients"],
    roi: "Campaign return",
    roiRows: [
      { k: "ramadan_offer", v: "22 patients · 48,000" },
      { k: "checkup_dec", v: "9 patients · 21,500" },
    ],
    places: "Workplaces",
    placeRows: [
      { k: "Elite Clinic (KeClinic)", v: "12,400" },
      { k: "Al Salam Hospital", v: "8,000" },
      { k: "My own practice", v: "6,300" },
    ],
    earnings: "This month's earnings",
    total: "EGP 26,700",
    integ: [
      { k: "Webhooks", m: "</>", s: "Live", tone: "bg-zinc-900" },
      { k: "API keys", m: "API", s: "Live", tone: "bg-indigo-600" },
      { k: "Zapier", m: "ZP", s: "Live", tone: "bg-orange-500" },
      { k: "n8n", m: "n8n", s: "Live", tone: "bg-rose-500" },
    ],
  },
  ru: {
    bench: "Ваша клиника на фоне рынка",
    benchRows: [
      { k: "Загрузка", you: 68, mid: 61, top: 74, f: "%" },
      { k: "Возвраты", you: 34, mid: 41, top: 52, f: "%" },
    ],
    benchYou: "Вы",
    benchMid: "Медиана",
    benchTop: "Лучшая четверть",
    benchNote: "По 12 стоматологиям Каира, без названий",
    ba: ["До", "После"],
    baTitle: "Филлер губ",
    baConsent: "Пациентка согласилась на публикацию",
    queueNow: "Сейчас на приёме",
    queueNext: "Следующий",
    queue: [
      { n: "12", name: "Мона Ахмед", dr: "Д-р Хала" },
      { n: "13", name: "Юсеф Самир", dr: "Д-р Карим" },
      { n: "14", name: "Пациент без записи", dr: "Д-р Хала" },
    ],
    checkIn: "Отметить приход",
    walkIn: "Без записи",
    tv: "Экран в зале ожидания",
    bookTitle: "Запись в клинику д-ра Халы",
    bookSvc: "Детский приём · 20 мин",
    bookDays: ["Сб", "Вс", "Пн"],
    bookSlots: ["17:00", "17:30", "18:30", "19:00"],
    bookCta: "Подтвердить запись",
    teeth: "Зубная карта",
    legend: [
      { c: "bg-red-400", k: "Кариес" },
      { c: "bg-sky-400", k: "Пломба" },
      { c: "bg-amber-400", k: "В плане" },
    ],
    brief: "Перед приёмом",
    briefLines: ["Последний визит: 3 недели назад (пломба 36)", "Предстоит: каналы 46 (открытый план)", "Аллергия: пенициллин"],
    aiTitle: "Сводка от ИИ",
    aiBody: "32 года, гипертония, лечится 2 года, последнее давление 130/85. Аллергия на пенициллин. Пора контролировать HbA1c.",
    aiNote: "Имя и телефон не передаются",
    crmCols: [
      { k: "Новые", n: 8 },
      { k: "Интерес", n: 5 },
      { k: "Записаны", n: 3 },
    ],
    crmLead: "Сальма · из рекламы в Instagram",
    crmTask: "Позвонить завтра в 11:00",
    recall: "Пора вернуться",
    recallItems: ["Прививки детям · 9 пациентов", "Чистка зубов · 12 пациентов"],
    roi: "Отдача от кампаний",
    roiRows: [
      { k: "ramadan_offer", v: "22 пациента · 48 000" },
      { k: "checkup_dec", v: "9 пациентов · 21 500" },
    ],
    places: "Места работы",
    placeRows: [
      { k: "Клиника Elite (KeClinic)", v: "12 400" },
      { k: "Больница Al Salam", v: "8 000" },
      { k: "Мой кабинет", v: "6 300" },
    ],
    earnings: "Доход за месяц",
    total: "26 700 EGP",
    integ: [
      { k: "Webhooks", m: "</>", s: "Работает", tone: "bg-zinc-900" },
      { k: "API keys", m: "API", s: "Работает", tone: "bg-indigo-600" },
      { k: "Zapier", m: "ZP", s: "Работает", tone: "bg-orange-500" },
      { k: "n8n", m: "n8n", s: "Работает", tone: "bg-rose-500" },
    ],
  },
  de: {
    bench: "Ihre Praxis im Marktvergleich",
    benchRows: [
      { k: "Auslastung", you: 68, mid: 61, top: 74, f: "%" },
      { k: "Wiederkehrrate", you: 34, mid: 41, top: 52, f: "%" },
    ],
    benchYou: "Sie",
    benchMid: "Median",
    benchTop: "Bestes Viertel",
    benchNote: "Aus 12 Zahnarztpraxen in Kairo, ohne Namen",
    ba: ["Vorher", "Nachher"],
    baTitle: "Lippenfiller",
    baConsent: "Patientin hat der Veröffentlichung zugestimmt",
    queueNow: "Jetzt im Behandlungsraum",
    queueNext: "Als Nächstes",
    queue: [
      { n: "12", name: "Mona Ahmed", dr: "Dr. Hala" },
      { n: "13", name: "Youssef Samir", dr: "Dr. Karim" },
      { n: "14", name: "Patient ohne Termin", dr: "Dr. Hala" },
    ],
    checkIn: "Anmelden",
    walkIn: "Ohne Termin",
    tv: "Bildschirm im Wartezimmer",
    bookTitle: "Termin bei der Praxis von Dr. Hala",
    bookSvc: "Kinderarzttermin · 20 Min.",
    bookDays: ["Sa", "So", "Mo"],
    bookSlots: ["17:00", "17:30", "18:30", "19:00"],
    bookCta: "Termin bestätigen",
    teeth: "Zahnschema",
    legend: [
      { c: "bg-red-400", k: "Karies" },
      { c: "bg-sky-400", k: "Füllung" },
      { c: "bg-amber-400", k: "Geplant" },
    ],
    brief: "Vor der Behandlung",
    briefLines: ["Letzter Besuch: vor 3 Wochen (Füllung 36)", "Offen: Wurzelbehandlung 46 (Behandlungsplan)", "Allergie: Penicillin"],
    aiTitle: "KI-Zusammenfassung",
    aiBody: "32 Jahre, Bluthochdruck, seit 2 Jahren in Behandlung, zuletzt 130/85. Penicillin-Allergie. HbA1c-Kontrolle steht an.",
    aiNote: "Kein Name, keine Telefonnummer übertragen",
    crmCols: [
      { k: "Neu", n: 8 },
      { k: "Interessiert", n: 5 },
      { k: "Gebucht", n: 3 },
    ],
    crmLead: "Salma · über eine Instagram-Anzeige",
    crmTask: "Morgen um 11 Uhr anrufen",
    recall: "Wiedervorstellung fällig",
    recallItems: ["Kinderimpfungen · 9 Patienten", "Zahnreinigung · 12 Patienten"],
    roi: "Kampagnen-Rendite",
    roiRows: [
      { k: "ramadan_offer", v: "22 Patienten · 48.000" },
      { k: "checkup_dec", v: "9 Patienten · 21.500" },
    ],
    places: "Arbeitsorte",
    placeRows: [
      { k: "Elite Clinic (KeClinic)", v: "12.400" },
      { k: "Al Salam Krankenhaus", v: "8.000" },
      { k: "Eigene Praxis", v: "6.300" },
    ],
    earnings: "Einnahmen diesen Monat",
    total: "26.700 EGP",
    integ: [
      { k: "Webhooks", m: "</>", s: "Aktiv", tone: "bg-zinc-900" },
      { k: "API keys", m: "API", s: "Aktiv", tone: "bg-indigo-600" },
      { k: "Zapier", m: "ZP", s: "Aktiv", tone: "bg-orange-500" },
      { k: "n8n", m: "n8n", s: "Aktiv", tone: "bg-rose-500" },
    ],
  },
};

type P = { l: Locale };

function ReceptionMock({ l }: P) {
  const x = t[l];
  return (
    <div className="space-y-3 p-5">
      <div className="flex items-center justify-between rounded-2xl bg-ink p-4 text-white">
        <div>
          <p className="text-[11px] text-white/50">{x.queueNow}</p>
          <p className="text-3xl font-semibold tabular-nums text-brand-300">{x.queue[0]!.n}</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px]"><MonitorPlay className="size-3.5" />{x.tv}</span>
      </div>
      {x.queue.map((q, i) => (
        <div key={q.n} className="flex items-center gap-3 rounded-xl p-2.5 text-xs ring-1 ring-line">
          <span className={cn("grid size-8 place-items-center rounded-lg font-semibold tabular-nums", i === 0 ? "bg-brand-100 text-brand-800" : "bg-stone-100")}>{q.n}</span>
          <div>
            <p className="font-semibold">{q.name}</p>
            <p className="text-black/50">{q.dr}</p>
          </div>
          {i === 0 ? <Check className="ms-auto size-4 text-emerald-600" /> : <span className="ms-auto text-[11px] text-black/40">{x.queueNext}</span>}
        </div>
      ))}
      <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
        <span className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-50 py-2 text-emerald-800"><CalendarCheck2 className="size-4" />{x.checkIn}</span>
        <span className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-50 py-2 text-amber-800"><UserPlus className="size-4" />{x.walkIn}</span>
      </div>
    </div>
  );
}

function BookingMock({ l }: P) {
  const x = t[l];
  return (
    <div className="p-5">
      <p className="text-sm font-semibold">{x.bookTitle}</p>
      <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-black/50"><Clock3 className="size-3.5" />{x.bookSvc}</p>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
        {x.bookDays.map((d, i) => (
          <span key={d} className={cn("rounded-xl py-2 ring-1", i === 1 ? "bg-ink text-white ring-ink" : "ring-line")}>{d}</span>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-4 gap-2 text-center text-xs tabular-nums">
        {x.bookSlots.map((s, i) => (
          <span key={s} className={cn("rounded-lg py-2 ring-1", i === 2 ? "bg-brand-100 font-semibold text-brand-800 ring-brand-300" : "ring-line")}>{s}</span>
        ))}
      </div>
      <span className="btn-brand mt-4 w-full min-h-10 text-xs">{x.bookCta}</span>
    </div>
  );
}

const upper = [18, 17, 16, 15, 14, 13, 12, 11];
const lower = [48, 47, 46, 45, 44, 43, 42, 41];
const toothTone: Record<number, string> = { 16: "bg-sky-400", 36: "bg-sky-400", 46: "bg-amber-400", 14: "bg-red-400" };

function MedicalMock({ l }: P) {
  const x = t[l];
  const Row = ({ teeth }: { teeth: number[] }) => (
    <div className="grid grid-cols-8 gap-1" dir="ltr">
      {teeth.map((n) => (
        <span key={n} className={cn("grid h-8 place-items-center rounded-md text-[10px] font-medium ring-1 ring-line", toothTone[n] ? `${toothTone[n]} text-white ring-transparent` : "bg-white")}>{n}</span>
      ))}
    </div>
  );
  return (
    <div className="space-y-3 p-5">
      <p className="text-xs font-semibold">{x.teeth}</p>
      <Row teeth={upper} />
      <Row teeth={lower} />
      <div className="flex gap-3 text-[11px] text-black/60">
        {x.legend.map((g) => (
          <span key={g.k} className="inline-flex items-center gap-1"><span className={cn("size-2.5 rounded-sm", g.c)} />{g.k}</span>
        ))}
      </div>
      <div className="rounded-xl bg-amber-50 p-3 text-xs ring-1 ring-amber-200">
        <p className="mb-1 inline-flex items-center gap-1.5 font-semibold text-amber-900"><Stethoscope className="size-3.5" />{x.brief}</p>
        <ul className="space-y-0.5 text-amber-900/80">
          {x.briefLines.map((b) => <li key={b}>{b}</li>)}
        </ul>
      </div>
    </div>
  );
}

function AiMock({ l }: P) {
  const x = t[l];
  return (
    <div className="p-5">
      <div className="rounded-2xl bg-gradient-to-br from-violet-50 to-white p-4 ring-1 ring-violet-200">
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-800"><Sparkles className="size-4" />{x.aiTitle}</p>
        <p className="mt-2 text-sm leading-relaxed text-ink/80">{x.aiBody}</p>
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[11px] text-black/50 ring-1 ring-line"><Bot className="size-3.5" />{x.aiNote}</p>
      </div>
    </div>
  );
}

function CrmMock({ l }: P) {
  const x = t[l];
  return (
    <div className="space-y-3 p-5">
      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        {x.crmCols.map((c, i) => (
          <div key={c.k} className={cn("rounded-xl p-2 ring-1 ring-line", i === 2 && "bg-emerald-50 ring-emerald-200")}>
            <p className="text-black/50">{c.k}</p>
            <p className="text-lg font-semibold tabular-nums">{c.n}</p>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 rounded-xl p-2.5 text-xs ring-1 ring-line">
        <span className="grid size-8 place-items-center rounded-lg bg-sky-50 text-sky-700"><PhoneCall className="size-4" /></span>
        <div>
          <p className="font-semibold">{x.crmLead}</p>
          <p className="text-black/50">{x.crmTask}</p>
        </div>
      </div>
      <div className="rounded-xl bg-stone-50 p-3 text-xs">
        <p className="mb-1 font-semibold">{x.recall}</p>
        {x.recallItems.map((r) => <p key={r} className="text-black/60">{r}</p>)}
      </div>
      <div className="rounded-xl p-3 text-xs ring-1 ring-line">
        <p className="mb-1 inline-flex items-center gap-1.5 font-semibold"><Megaphone className="size-3.5" />{x.roi}</p>
        {x.roiRows.map((r) => (
          <p key={r.k} className="flex justify-between gap-2 text-black/60"><span dir="ltr">{r.k}</span><span className="tabular-nums">{r.v}</span></p>
        ))}
      </div>
    </div>
  );
}

function FreelanceMock({ l }: P) {
  const x = t[l];
  return (
    <div className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold">{x.places}</p>
        <span className="inline-flex items-center gap-1 text-xs text-black/50"><Wallet className="size-3.5" />{x.earnings}</span>
      </div>
      <div className="mt-3 space-y-2">
        {x.placeRows.map((p, i) => (
          <div key={p.k} className="flex items-center gap-3 rounded-xl p-2.5 text-xs ring-1 ring-line">
            <span className={cn("size-2.5 rounded-full", ["bg-brand-500", "bg-sky-500", "bg-emerald-500"][i])} />
            <span>{p.k}</span>
            <span className="ms-auto font-semibold tabular-nums">{p.v}</span>
          </div>
        ))}
      </div>
      <p className="mt-3 text-end text-lg font-semibold tabular-nums">{x.total}</p>
    </div>
  );
}

function IntegrationsMock({ l }: P) {
  const x = t[l];
  return (
    <div className="grid grid-cols-2 gap-2 p-5">
      {x.integ.map((i) => (
        <div key={i.k} className="rounded-xl p-3 ring-1 ring-line">
          <span className={cn("grid size-9 place-items-center rounded-lg text-[11px] font-bold text-white", i.tone)}>{i.m}</span>
          <p className="mt-2 text-xs font-semibold" dir="ltr">{i.k}</p>
          <span className="mt-1 inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">{i.s}</span>
        </div>
      ))}
    </div>
  );
}

function BenchmarksMock({ l }: P) {
  const x = t[l];
  const nf = new Intl.NumberFormat(l === "ar" ? "ar-EG" : l);
  return (
    <div className="p-5">
      <p className="text-xs font-semibold">{x.bench}</p>
      <div className="mt-3 space-y-3">
        {x.benchRows.map((r) => (
          <div key={r.k} className="rounded-xl p-3 ring-1 ring-line">
            <p className="text-xs font-semibold">{r.k}</p>
            <div className="mt-2 grid grid-cols-3 text-center text-[11px] text-black/50">
              <span>{x.benchYou}<b className="block text-base text-brand-700">{nf.format(r.you)}{r.f}</b></span>
              <span>{x.benchMid}<b className="block text-base text-ink">{nf.format(r.mid)}{r.f}</b></span>
              <span>{x.benchTop}<b className="block text-base text-emerald-700">{nf.format(r.top)}{r.f}</b></span>
            </div>
            <div className="relative mt-2 h-1.5 rounded-full bg-black/[0.06]">
              <span className="absolute -inset-y-1 w-0.5 bg-black/40" style={{ insetInlineStart: `${r.mid}%` }} />
              <span className="absolute -inset-y-1 w-0.5 bg-emerald-600" style={{ insetInlineStart: `${r.top}%` }} />
              <span className="absolute top-1/2 size-3 -translate-y-1/2 rounded-full border-2 border-white bg-brand-600 shadow" style={{ insetInlineStart: `${r.you}%` }} />
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[11px] text-black/50">{x.benchNote}</p>
    </div>
  );
}

function BeforeAfterMock({ l }: P) {
  const x = t[l];
  return (
    <div className="p-5">
      <div className="relative grid aspect-[16/10] grid-cols-2 overflow-hidden rounded-xl">
        <div className="bg-[linear-gradient(160deg,#d6b293,#a97b5c)]" />
        <div className="bg-[linear-gradient(160deg,#f6e0cf,#e9c3a6)]" />
        <span className="absolute inset-y-0 start-1/2 w-0.5 bg-white" />
        <span className="absolute start-1/2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-white text-xs font-bold text-black/60 shadow ltr:-translate-x-1/2 rtl:translate-x-1/2">⇆</span>
        <span className="absolute start-2 top-2 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold text-white">{x.ba[0]}</span>
        <span className="absolute end-2 top-2 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold text-white">{x.ba[1]}</span>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <p className="text-sm font-semibold">{x.baTitle}</p>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700"><Check className="size-3" />{x.baConsent}</span>
      </div>
    </div>
  );
}

export const moreMocks = {
  benchmarks: BenchmarksMock,
  "before-after": BeforeAfterMock,
  reception: ReceptionMock,
  booking: BookingMock,
  medical: MedicalMock,
  ai: AiMock,
  crm: CrmMock,
  freelance: FreelanceMock,
  integrations: IntegrationsMock,
} as const;
