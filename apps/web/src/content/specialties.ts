/**
 * Every clinic type the site has a page for (/specialties/<slug>), in menu order.
 *
 * The ten specialty slugs match the onboarding templates in packages/db/src/templates.ts
 * (services and durations) and the recall rules in packages/db/src/crm/templates.ts.
 * Keep `services` and `recalls` in step with those files: they are what a clinic actually gets.
 * "polyclinic" is not a template: it is a clinic that picks several specialties at sign-up.
 *
 * `clinical` lists what works today; `soon` lists what is being built and is never shown on the site. Never put a planned
 * feature in `clinical`.
 */
import { localizeRecord } from "./i18n/merge";
import { ruSpecialties } from "./i18n/ru/specialties";
import { deSpecialties } from "./i18n/de/specialties";

export const specialtySlugs = [
  "dental",
  "pediatrics",
  "obgyn",
  "dermatology",
  "aesthetics",
  "physiotherapy",
  "general",
  "ophthalmology",
  "nutrition",
  "psychology",
  "polyclinic",
] as const;
export type SpecialtySlug = (typeof specialtySlugs)[number];

/** Which product mock the page hero shows: a feature id from content/features.ts. */
export type HeroMock = "medical" | "packages" | "reception" | "inventory" | "calendar" | "booking" | "crm" | "patients" | "billing";

export type SpecialtyCopy = {
  name: string;
  /** One line for cards and menus. */
  short: string;
  tags: string[];
  meta: { title: string; description: string };
  eyebrow: string;
  title: string;
  sub: string;
  pains: { p: string; s: string }[];
  /** Ready services from the onboarding template (name · duration). */
  services: string[];
  /** Recall and follow-up rules the CRM loads for this specialty. */
  recalls: string[];
  /** Medical record items that work today. */
  clinical: string[];
  soon: string[];
};

export type Specialty = { slug: SpecialtySlug; mock: HeroMock; ar: SpecialtyCopy; en: SpecialtyCopy };

const baseSpecialties: Record<SpecialtySlug, Specialty> = {
  dental: {
    slug: "dental",
    mock: "medical",
    ar: {
      name: "أسنان",
      short: "كراسي، خريطة أسنان، علاج على كذا زيارة",
      tags: ["خريطة أسنان FDI", "عصب وتركيبات", "زراعة", "تقويم شهري"],
      meta: { title: "برنامج إدارة عيادات الأسنان · كي كلينك", description: "كالندر الكراسي والدكاترة، خريطة أسنان بترقيم FDI وخطة علاج، علاج على أكتر من زيارة، وفواتير بالأقساط. لعيادات الأسنان في مصر والسعودية." },
      eyebrow: "عيادات الأسنان",
      title: "عيادة الأسنان كلها، من الكرسي للفاتورة",
      sub: "كرسي لكل دكتور، خريطة أسنان لكل مريض، علاج العصب والتركيبات والزراعة على أكتر من زيارة، وفواتير بالأقساط تعرف منها مين عليه كام.",
      pains: [
        { p: "الكراسي متلخبطة بين الدكاترة", s: "كل كرسي ودكتور ليه عمود، والحجز بيمنع التعارض." },
        { p: "العلاج على كذا زيارة وبيضيع", s: "خطة العلاج على خريطة الأسنان، والجلسة الجاية بتطلع في المتابعات." },
        { p: "الأقساط والمتبقي في كشكول", s: "دفع جزئي على الفاتورة، والمتبقي ظاهر في ملف المريض." },
        { p: "مش عارف أنهي دكتور بيدخّل أكتر", s: "تقرير الإيراد والعمولة لكل دكتور ولكل خدمة." },
      ],
      services: ["كشف أسنان · ٢٠ د", "تنظيف وتلميع · ٣٠ د", "حشو · ٣٠ د", "علاج عصب · جلستين", "خلع · ٣٠ د", "تركيبة كراون · جلستين", "زراعة سن · ٣ مراحل", "تبييض · ٦٠ د", "زيارة تقويم شهرية · ٢٠ د"],
      recalls: ["تنظيف كل ٦ شهور", "استكمال العصب بعد أسبوع", "تركيب الكراون", "مرحلة الزراعة الجاية", "زيارة التقويم الشهرية", "اطمئنان بعد الخلع"],
      clinical: ["خريطة أسنان بترقيم FDI بالحالة والإجراء لكل سن", "خطة علاج على أكتر من زيارة", "أشعة وصور على ملف المريض", "روشتات وتشخيصات"],
      soon: ["أسعار خطة العلاج وموافقة المريض عليها", "طلبات المعمل بالتكلفة وميعاد التسليم"],
    },
    en: {
      name: "Dental",
      short: "Chairs, a tooth chart and multi-visit treatment",
      tags: ["FDI tooth chart", "Root canals & crowns", "Implants", "Monthly ortho"],
      meta: { title: "Dental clinic management software · KeClinic", description: "A chair and doctor calendar, an FDI tooth chart and treatment plan, multi-visit treatment and instalment invoices. For dental clinics in Egypt and Saudi Arabia." },
      eyebrow: "Dental clinics",
      title: "Your whole dental clinic, from chair to invoice",
      sub: "A chair per doctor, a tooth chart per patient, root canals, crowns and implants across several visits, and instalment invoices that show who owes what.",
      pains: [
        { p: "Chairs get mixed up between doctors", s: "Every chair and doctor has a column, and clashes are blocked." },
        { p: "Multi-visit treatment gets lost", s: "The treatment plan sits on the tooth chart, and the next visit shows up in follow-ups." },
        { p: "Instalments live in a notebook", s: "Part-payments on the invoice, and the balance on the patient file." },
        { p: "No idea which doctor brings in most", s: "Revenue and commission per doctor and per service." },
      ],
      services: ["Dental check-up · 20 min", "Scaling & polishing · 30 min", "Filling · 30 min", "Root canal · 2 visits", "Extraction · 30 min", "Crown · 2 visits", "Implant · 3 stages", "Whitening · 60 min", "Monthly ortho visit · 20 min"],
      recalls: ["Cleaning every 6 months", "Finish the root canal after a week", "Crown fitting", "Next implant stage", "Monthly ortho visit", "Check-in after extraction"],
      clinical: ["FDI tooth chart with condition and procedure per tooth", "Treatment plans across several visits", "X-rays and photos on the patient file", "Prescriptions and diagnoses"],
      soon: ["Treatment plan prices with patient approval", "Lab orders with cost and due date"],
    },
  },
  pediatrics: {
    slug: "pediatrics",
    mock: "crm",
    ar: {
      name: "أطفال",
      short: "كشف، تطعيمات ومتابعة نمو في ميعادها",
      tags: ["كشف أطفال", "تطعيمات", "متابعة نمو", "ملف ولي الأمر"],
      meta: { title: "برنامج إدارة عيادات الأطفال · كي كلينك", description: "مواعيد كشف أطفال، تذكير بالتطعيم الجاي ومتابعة النمو، مخزون التطعيمات بالصلاحية، وملف طبي بالوزن والطول والحساسية. لعيادات الأطفال في مصر والسعودية." },
      eyebrow: "عيادات الأطفال",
      title: "كل طفل في ميعاد تطعيمه ومتابعته",
      sub: "النظام بيطلعلك مين التطعيم الجاي بتاعه قرب ومين متابعة النمو بتاعته جت، ومخزون التطعيمات بينبهك قبل ما يخلص أو صلاحيته تقرب.",
      pains: [
        { p: "ولي الأمر نسي ميعاد التطعيم", s: "قاعدة رجوع للتطعيم الجاي، والطفل بيظهر في قايمة «ميعاده جه»." },
        { p: "التطعيم خلص أو قربت صلاحيته", s: "تنبيه بالكمية والصلاحية لكل تطعيم في المخزون." },
        { p: "الاستقبال زحمة وقت الذروة", s: "طابور بأرقام وتسجيل وصول وكشف من غير ميعاد في نفس الكالندر." },
      ],
      services: ["كشف أطفال · ٢٠ د", "تطعيم · ١٠ د"],
      recalls: ["التطعيم الجاي بعد شهرين", "متابعة النمو كل ٣ شهور"],
      clinical: ["وزن وطول وحرارة في العلامات الحيوية", "حساسية وأدوية حالية قدام الدكتور", "تشخيصات وروشتات", "ملخص قبل الكشف بآخر زيارة"],
      soon: ["جدول التطعيمات الإجباري كامل بتاريخ كل جرعة", "منحنيات النمو"],
    },
    en: {
      name: "Pediatrics",
      short: "Visits, vaccines and growth checks on time",
      tags: ["Pediatric visits", "Vaccines", "Growth checks", "Parent contact"],
      meta: { title: "Pediatric clinic management software · KeClinic", description: "Pediatric appointments, reminders for the next vaccine and growth check, vaccine stock with expiry, and a record with weight, height and allergies. For children's clinics in Egypt and Saudi Arabia." },
      eyebrow: "Pediatric clinics",
      title: "Every child on time for vaccines and check-ups",
      sub: "See which children are due for their next vaccine or growth check, and get warned before vaccine stock runs out or nears expiry.",
      pains: [
        { p: "Parents forget the vaccine date", s: "A recall rule for the next vaccine puts the child on the “due” list." },
        { p: "A vaccine ran out or is near expiry", s: "Quantity and expiry alerts for every vaccine in stock." },
        { p: "The front desk is packed at peak time", s: "A numbered queue, check-in and walk-ins in the same calendar." },
      ],
      services: ["Pediatric consultation · 20 min", "Vaccination · 10 min"],
      recalls: ["Next vaccine after 2 months", "Growth check every 3 months"],
      clinical: ["Weight, height and temperature in vitals", "Allergies and current medication in front of the doctor", "Diagnoses and prescriptions", "A brief of the last visit before the consultation"],
      soon: ["The full national vaccine schedule with each dose date", "Growth charts"],
    },
  },
  obgyn: {
    slug: "obgyn",
    mock: "calendar",
    ar: {
      name: "نساء وتوليد",
      short: "متابعة حمل شهرية، سونار وكشف سنوي",
      tags: ["متابعة حمل", "سونار", "كشف نساء", "خصوصية"],
      meta: { title: "برنامج إدارة عيادات النساء والتوليد · كي كلينك", description: "مواعيد كشف ومتابعة حمل وسونار بدون تعارض، تذكير بمتابعة الحمل الشهرية والكشف السنوي، وملف طبي خاص بالفريق الطبي بس. لعيادات النساء في مصر والسعودية." },
      eyebrow: "عيادات النساء والتوليد",
      title: "متابعة الحمل في ميعادها، والسونار من غير زحمة",
      sub: "غرفة السونار ليها عمود في الكالندر زي الدكتور، ومتابعة الحمل الشهرية بتطلع لوحدها في قايمة المتابعات، والملف الطبي للفريق الطبي بس.",
      pains: [
        { p: "السونار والكشف بيتلخبطوا", s: "الدكتور وغرفة السونار بيتحجزوا مع بعض، والتعارض مستحيل." },
        { p: "الحامل فوّتت متابعتها", s: "قاعدة متابعة كل ٤ أسابيع، والمريضة بتظهر في «ميعادها جه»." },
        { p: "خصوصية الملف", s: "الملف الطبي والصور للفريق الطبي بس، والاستقبال مش بيشوفهم." },
      ],
      services: ["كشف نساء · ٢٠ د", "متابعة حمل · ٢٠ د", "سونار · ٢٠ د"],
      recalls: ["متابعة الحمل كل ٤ أسابيع", "الكشف السنوي"],
      clinical: ["تشخيصات وروشتات وعلامات حيوية", "صور السونار على ملف المريضة", "حساسية وأدوية حالية", "ملخص قبل الكشف بآخر زيارة"],
      soon: ["عداد أسابيع الحمل وميعاد الولادة المتوقع"],
    },
    en: {
      name: "OB/GYN",
      short: "Monthly pregnancy follow-ups, scans and annual checks",
      tags: ["Pregnancy follow-up", "Ultrasound", "Gynecology visits", "Privacy"],
      meta: { title: "OB/GYN clinic management software · KeClinic", description: "Clash-free consultations, pregnancy follow-ups and scans, reminders for monthly follow-ups and annual checks, and a record only clinical staff can open. For women's clinics in Egypt and Saudi Arabia." },
      eyebrow: "OB/GYN clinics",
      title: "Pregnancy follow-ups on time, scans without the crush",
      sub: "The ultrasound room has its own calendar column like a doctor, monthly pregnancy follow-ups surface on their own, and the record is for clinical staff only.",
      pains: [
        { p: "Scans and consultations collide", s: "Doctor and ultrasound room are booked together; clashes are blocked." },
        { p: "A follow-up was missed", s: "A 4-week follow-up rule puts the patient on the “due” list." },
        { p: "Record privacy", s: "The record and images are for clinical staff only; the front desk can't open them." },
      ],
      services: ["Gynecology consultation · 20 min", "Pregnancy follow-up · 20 min", "Ultrasound · 20 min"],
      recalls: ["Pregnancy follow-up every 4 weeks", "Annual check"],
      clinical: ["Diagnoses, prescriptions and vitals", "Scan images on the patient file", "Allergies and current medication", "A brief of the last visit before the consultation"],
      soon: ["Gestational age and expected due date"],
    },
  },
  dermatology: {
    slug: "dermatology",
    mock: "patients",
    ar: {
      name: "جلدية",
      short: "كشف ومتابعة وإجراءات بسيطة بسجلها",
      tags: ["كشف جلدية", "متابعة", "كي وتبريد", "صور قبل وبعد"],
      meta: { title: "برنامج إدارة عيادات الجلدية · كي كلينك", description: "مواعيد كشف ومتابعة جلدية، سجل إجراءات بالمنطقة والمنتج، صور قبل وبعد للفريق الطبي، وتذكير بالمتابعة بعد شهر. لعيادات الجلدية في مصر والسعودية." },
      eyebrow: "عيادات الجلدية",
      title: "الكشف والمتابعة والإجراء، في ملف واحد",
      sub: "كل مريض ليه ملف بالتشخيص والروشتة وصور قبل وبعد، والإجراءات بتتسجل بالمنطقة والمنتج، والمتابعة بعد شهر بتطلعلك لوحدها.",
      pains: [
        { p: "المريض مش بيرجع للمتابعة", s: "قاعدة متابعة بعد ٣٠ يوم، وقايمة بمين ميعاده جه." },
        { p: "مش فاكر عملت إيه المرة اللي فاتت", s: "ملخص قبل الكشف بآخر تشخيص وإجراء وروشتة." },
        { p: "الصور على موبايل الدكتور", s: "صور قبل وبعد على ملف المريض، للفريق الطبي بس." },
      ],
      services: ["كشف جلدية · ٢٠ د", "متابعة · ١٥ د", "كي / تبريد · ٢٠ د"],
      recalls: ["متابعة بعد ٣٠ يوم"],
      clinical: ["سجل إجراءات بالمنطقة والمنتج", "صور قبل وبعد للفريق الطبي بس", "تشخيصات وروشتات", "حساسية وأدوية حالية"],
      soon: [],
    },
    en: {
      name: "Dermatology",
      short: "Visits, follow-ups and procedures with their log",
      tags: ["Dermatology visits", "Follow-ups", "Cautery & cryo", "Before/after photos"],
      meta: { title: "Dermatology clinic management software · KeClinic", description: "Dermatology visits and follow-ups, a procedure log with area and product, before/after photos for clinical staff, and a follow-up reminder after a month. For dermatology clinics in Egypt and Saudi Arabia." },
      eyebrow: "Dermatology clinics",
      title: "Visit, follow-up and procedure, in one file",
      sub: "Every patient has a file with diagnosis, prescription and before/after photos; procedures are logged by area and product, and the one-month follow-up surfaces on its own.",
      pains: [
        { p: "Patients don't come back for follow-up", s: "A 30-day follow-up rule and a list of who is due." },
        { p: "Can't recall what was done last time", s: "A brief with the last diagnosis, procedure and prescription." },
        { p: "Photos live on the doctor's phone", s: "Before/after photos on the patient file, clinical staff only." },
      ],
      services: ["Dermatology consultation · 20 min", "Follow-up · 15 min", "Cautery / cryotherapy · 20 min"],
      recalls: ["Follow-up after 30 days"],
      clinical: ["Procedure log with area and product", "Before/after photos, clinical staff only", "Diagnoses and prescriptions", "Allergies and current medication"],
      soon: [],
    },
  },
  aesthetics: {
    slug: "aesthetics",
    mock: "packages",
    ar: {
      name: "تجميل وليزر",
      short: "أجهزة، باكدجات جلسات وحقن بسجلها",
      tags: ["بوتوكس وفيلر", "ليزر بالمنطقة", "هيدرافيشيال", "باكدجات"],
      meta: { title: "برنامج إدارة عيادات التجميل والليزر · كي كلينك", description: "حجز أجهزة الليزر، باكدجات الجلسات، سجل حقن بالوحدات واللوت، خصم الخامات من المخزون، وتذكير برجوع البوتوكس. لعيادات التجميل في مصر والسعودية." },
      eyebrow: "عيادات التجميل والليزر",
      title: "عيادة التجميل من غير لخبطة الجلسات والأجهزة",
      sub: "جهاز الليزر بيتحجز زي الغرفة، الباكدجات بتتخصم لوحدها، والخامات بتتخصم من المخزون مع كل جلسة.",
      pains: [
        { p: "جهاز الليزر اتحجز لاتنين", s: "كل جهاز ليه عمود في الكالندر، والتعارض مستحيل." },
        { p: "مش عارف المريضة فاضلها كام جلسة", s: "الباكدج بيوضح المستخدم والمتبقي، وبيتخصم مع كل زيارة." },
        { p: "الخامات بتخلص فجأة", s: "تنبيه قبل ما الصنف يخلص أو الصلاحية تقرب." },
        { p: "مش عارف الإعلان جاب كام", s: "كل مريضة متسجلة بمصدرها، والإيراد يتقسم حسب الحملة." },
      ],
      services: ["استشارة تجميل · ١٥ د", "بوتوكس · ٣٠ د", "فيلر · ٤٥ د", "بلازما PRP · ٤٥ د", "ليزر منطقة صغيرة · ١٥ د", "ليزر جسم كامل · ٦٠ د", "باكدج ليزر ٦ جلسات", "هيدرافيشيال · ٦٠ د", "تقشير كيميائي · ٣٠ د", "نحت قوام · ٤٥ د"],
      recalls: ["إعادة البوتوكس بعد ٤ شهور", "جلسة الليزر الجاية", "متابعة الفيلر", "اطمئنان بعد الحقن", "هيدرافيشيال شهري"],
      clinical: ["سجل حقن بالمنطقة والمنتج والوحدات ورقم اللوت", "جلسات الليزر بالجهاز", "صور قبل وبعد للفريق الطبي بس", "حساسية وأدوية حالية قبل الجلسة"],
      soon: ["إقرارات موافقة إلكترونية بتوقيع المريضة"],
    },
    en: {
      name: "Aesthetics & laser",
      short: "Devices, session packages and an injection log",
      tags: ["Botox & filler", "Laser by area", "HydraFacial", "Packages"],
      meta: { title: "Aesthetic and laser clinic software · KeClinic", description: "Laser device booking, session packages, an injection log with units and lot, supplies deducted from stock, and Botox recalls. For aesthetic clinics in Egypt and Saudi Arabia." },
      eyebrow: "Aesthetic & laser clinics",
      title: "Your aesthetic clinic, without the session and device chaos",
      sub: "The laser is booked like a room, packages count down on their own, and supplies come off stock with every session.",
      pains: [
        { p: "The laser got double-booked", s: "Every device has a calendar column; clashes are impossible." },
        { p: "Nobody knows how many sessions are left", s: "Packages show used and remaining, and count down each visit." },
        { p: "Supplies run out without warning", s: "Alerts before an item runs low or nears expiry." },
        { p: "No idea what the ad brought in", s: "Every patient has a source, and revenue splits by campaign." },
      ],
      services: ["Aesthetic consultation · 15 min", "Botox · 30 min", "Filler · 45 min", "PRP · 45 min", "Laser small area · 15 min", "Full-body laser · 60 min", "Laser package · 6 sessions", "HydraFacial · 60 min", "Chemical peel · 30 min", "Body contouring · 45 min"],
      recalls: ["Botox touch-up after 4 months", "Next laser session", "Filler review", "Check-in after injectables", "Monthly HydraFacial"],
      clinical: ["Injection log with area, product, units and lot", "Laser sessions by device", "Before/after photos, clinical staff only", "Allergies and current medication before the session"],
      soon: ["Digital consent forms signed by the patient"],
    },
  },
  physiotherapy: {
    slug: "physiotherapy",
    mock: "packages",
    ar: {
      name: "علاج طبيعي",
      short: "تقييم، جلسات وباكدجات بالمتبقي",
      tags: ["تقييم أولي", "جلسات", "باكدج ١٠ جلسات", "غرف وأجهزة"],
      meta: { title: "برنامج إدارة مراكز العلاج الطبيعي · كي كلينك", description: "تقييم أولي وجلسات وباكدجات بالمتبقي، حجز الأخصائي والغرفة مع بعض، وتذكير بالجلسة الجاية وإعادة التقييم. لمراكز العلاج الطبيعي في مصر والسعودية." },
      eyebrow: "مراكز العلاج الطبيعي",
      title: "كل مريض عارف فاضله كام جلسة، وجاي امتى",
      sub: "باكدج العشر جلسات بيتخصم مع كل زيارة، الأخصائي والغرفة بيتحجزوا مع بعض، والجلسة الجاية وإعادة التقييم بيطلعوا في المتابعات.",
      pains: [
        { p: "مش عارف المريض فاضله كام جلسة", s: "الباكدج بيوضح المستخدم والمتبقي، وبيتخصم لوحده." },
        { p: "المريض بيوقف في نص البرنامج", s: "قاعدة للجلسة الجاية بعد ٣ أيام، وقايمة بمين اتأخر." },
        { p: "الغرف والأجهزة بتتحجز لاتنين", s: "كل غرفة أو جهاز ليه عمود، والتعارض مستحيل." },
      ],
      services: ["تقييم أولي · ٤٥ د", "جلسة علاج طبيعي · ٤٥ د", "باقة ١٠ جلسات"],
      recalls: ["الجلسة الجاية بعد ٣ أيام", "إعادة تقييم بعد شهر"],
      clinical: ["ملاحظات كل جلسة وإجراءاتها", "تشخيصات وعلامات حيوية", "ملخص قبل الجلسة بآخر زيارة"],
      soon: [],
    },
    en: {
      name: "Physiotherapy",
      short: "Assessment, sessions and packages that count down",
      tags: ["Initial assessment", "Sessions", "10-session package", "Rooms & devices"],
      meta: { title: "Physiotherapy clinic management software · KeClinic", description: "Assessments, sessions and packages that count down, therapist and room booked together, and reminders for the next session and re-assessment. For physiotherapy centres in Egypt and Saudi Arabia." },
      eyebrow: "Physiotherapy centres",
      title: "Every patient knows how many sessions are left, and when the next one is",
      sub: "The 10-session package counts down each visit, therapist and room are booked together, and the next session and re-assessment show up in follow-ups.",
      pains: [
        { p: "Nobody knows how many sessions are left", s: "Packages show used and remaining, and count down on their own." },
        { p: "Patients drop out mid-programme", s: "A next-session rule after 3 days, and a list of who is late." },
        { p: "Rooms and devices get double-booked", s: "Every room or device has a column; clashes are impossible." },
      ],
      services: ["Initial assessment · 45 min", "Physio session · 45 min", "10-session package"],
      recalls: ["Next session after 3 days", "Re-assessment after a month"],
      clinical: ["Notes and procedures for every session", "Diagnoses and vitals", "A brief of the last visit before the session"],
      soon: [],
    },
  },
  general: {
    slug: "general",
    mock: "reception",
    ar: {
      name: "باطنة وممارس عام",
      short: "كشف وإعادة، طابور وروشتة",
      tags: ["كشف", "إعادة كشف", "طابور", "روشتات"],
      meta: { title: "برنامج إدارة عيادات الباطنة والممارس العام · كي كلينك", description: "كشف وإعادة كشف، طابور بأرقام وكشف من غير ميعاد، روشتات وعلامات حيوية، وتذكير بإعادة الكشف بعد أسبوعين. لعيادات الباطنة في مصر والسعودية." },
      eyebrow: "عيادات الباطنة والممارس العام",
      title: "يوم العيادة كله، من الطابور للروشتة",
      sub: "الاستقبال بيسجل الوصول ويطلع رقم في الطابور، الدكتور بيشوف ملخص بآخر زيارة والحساسية قبل ما يدخل المريض، والإعادة بتطلع لوحدها بعد أسبوعين.",
      pains: [
        { p: "الطابور والزحمة في الاستقبال", s: "تسجيل وصول وأرقام وشاشة انتظار، والكشف من غير ميعاد في نفس الكالندر." },
        { p: "المريض جاي إعادة ومحدش فاكر", s: "قاعدة إعادة الكشف بعد ١٤ يوم، والمريض بيظهر في قايمة «ميعاده جه»." },
        { p: "الأمراض المزمنة والأدوية", s: "الحساسية والأمراض المزمنة والأدوية الحالية قدام الدكتور في كل زيارة." },
      ],
      services: ["كشف · ١٥ د", "إعادة كشف · ١٠ د"],
      recalls: ["إعادة الكشف بعد ١٤ يوم"],
      clinical: ["علامات حيوية: ضغط وسكر ووزن وحرارة", "تشخيصات وروشتات", "أمراض مزمنة وأدوية حالية", "ملخص ذكي للتاريخ المرضي (إضافة)"],
      soon: [],
    },
    en: {
      name: "General practice",
      short: "Consultations, follow-ups, queue and prescriptions",
      tags: ["Consultation", "Follow-up", "Queue", "Prescriptions"],
      meta: { title: "General practice and internal medicine clinic software · KeClinic", description: "Consultations and follow-ups, a numbered queue and walk-ins, prescriptions and vitals, and a follow-up reminder after two weeks. For GP and internal medicine clinics in Egypt and Saudi Arabia." },
      eyebrow: "GP & internal medicine",
      title: "The whole clinic day, from queue to prescription",
      sub: "The front desk checks patients in with a queue number, the doctor sees a brief with the last visit and allergies, and follow-ups surface after two weeks.",
      pains: [
        { p: "The queue and the crowd at reception", s: "Check-in, numbers and a waiting screen, with walk-ins in the same calendar." },
        { p: "A follow-up visit nobody remembers", s: "A 14-day follow-up rule puts the patient on the \u201cdue\u201d list." },
        { p: "Chronic conditions and medication", s: "Allergies, chronic conditions and current medication in front of the doctor every visit." },
      ],
      services: ["Consultation · 15 min", "Follow-up · 10 min"],
      recalls: ["Follow-up after 14 days"],
      clinical: ["Vitals: blood pressure, sugar, weight, temperature", "Diagnoses and prescriptions", "Chronic conditions and current medication", "AI summary of the history (add-on)"],
      soon: [],
    },
  },
  ophthalmology: {
    slug: "ophthalmology",
    mock: "booking",
    ar: {
      name: "عيون",
      short: "كشف وقياس نظر وكشف سنوي",
      tags: ["كشف عيون", "قياس نظر", "أجهزة", "كشف سنوي"],
      meta: { title: "برنامج إدارة عيادات العيون · كي كلينك", description: "كشف عيون وقياس نظر، حجز الأجهزة والغرف مع الدكتور، حجز أونلاين، وتذكير بالكشف السنوي. لعيادات العيون في مصر والسعودية." },
      eyebrow: "عيادات العيون",
      title: "الكشف والقياس والأجهزة، من غير انتظار طويل",
      sub: "غرفة القياس والأجهزة ليها أعمدة في الكالندر، المرضى بيحجزوا أونلاين في المواعيد الفاضية بس، والكشف السنوي بيفكرك بيه النظام.",
      pains: [
        { p: "غرفة القياس عنق زجاجة", s: "غرفة القياس ليها عمود، والخدمة بتحجز الغرفة والدكتور مع بعض." },
        { p: "المرضى بيستنوا كتير", s: "حجز أونلاين وتسجيل وصول وطابور واضح." },
        { p: "المريض مش بيرجع للكشف الدوري", s: "قاعدة الكشف السنوي وقايمة بمين ميعاده جه." },
      ],
      services: ["كشف عيون · ٢٠ د", "قياس نظر · ١٥ د"],
      recalls: ["كشف النظر السنوي"],
      clinical: ["تشخيصات وروشتات", "ملاحظات الكشف والإجراءات", "صور وتقارير على ملف المريض", "حساسية وأدوية حالية"],
      soon: [],
    },
    en: {
      name: "Ophthalmology",
      short: "Eye exams, refraction and annual checks",
      tags: ["Eye exams", "Refraction", "Devices", "Annual check"],
      meta: { title: "Ophthalmology clinic management software · KeClinic", description: "Eye exams and refraction, devices and rooms booked with the doctor, online booking, and annual check reminders. For eye clinics in Egypt and Saudi Arabia." },
      eyebrow: "Eye clinics",
      title: "Exams, refraction and devices, without long waits",
      sub: "The refraction room and devices have their own calendar columns, patients book online in free slots only, and the system reminds you of annual checks.",
      pains: [
        { p: "The refraction room is a bottleneck", s: "It has its own column; a service books room and doctor together." },
        { p: "Patients wait too long", s: "Online booking, check-in and a clear queue." },
        { p: "Patients skip their annual check", s: "An annual check rule and a list of who is due." },
      ],
      services: ["Eye examination · 20 min", "Refraction test · 15 min"],
      recalls: ["Annual eye exam"],
      clinical: ["Diagnoses and prescriptions", "Exam notes and procedures", "Images and reports on the patient file", "Allergies and current medication"],
      soon: [],
    },
  },
  nutrition: {
    slug: "nutrition",
    mock: "packages",
    ar: {
      name: "تغذية",
      short: "استشارة، متابعة وزن وباكدجات",
      tags: ["استشارة", "متابعة وزن", "باكدجات", "أونلاين"],
      meta: { title: "برنامج إدارة عيادات التغذية · كي كلينك", description: "استشارات تغذية ومتابعة وزن كل أسبوعين، باكدجات متابعة بالمتبقي، وزن في العلامات الحيوية، وتذكير بالمتابعة. لعيادات التغذية في مصر والسعودية." },
      eyebrow: "عيادات التغذية",
      title: "متابعة الوزن في ميعادها، والباكدج بيتخصم لوحده",
      sub: "متابعة الوزن كل أسبوعين بتطلع لوحدها، الوزن بيتسجل في كل زيارة، وباكدجات المتابعة بتوضح فاضل كام زيارة.",
      pains: [
        { p: "العميل بيبطّل متابعة", s: "قاعدة متابعة كل ١٤ يوم وقايمة بمين اتأخر." },
        { p: "باكدجات المتابعة في ورق", s: "باكدج بعدد الزيارات بيتخصم مع كل متابعة." },
        { p: "الوزن متسجل في كذا مكان", s: "الوزن في العلامات الحيوية لكل زيارة على ملف واحد." },
      ],
      services: ["استشارة تغذية · ٣٠ د", "متابعة وزن · ١٥ د"],
      recalls: ["متابعة الوزن كل ١٤ يوم", "أول متابعة بعد الاستشارة"],
      clinical: ["الوزن والعلامات الحيوية في كل زيارة", "ملاحظات ونظام غذائي في الملف", "أمراض مزمنة وحساسية"],
      soon: [],
    },
    en: {
      name: "Nutrition",
      short: "Consultations, weight follow-ups and packages",
      tags: ["Consultation", "Weight follow-up", "Packages", "Online booking"],
      meta: { title: "Nutrition clinic management software · KeClinic", description: "Nutrition consultations and fortnightly weight follow-ups, follow-up packages that count down, weight in vitals, and follow-up reminders. For nutrition clinics in Egypt and Saudi Arabia." },
      eyebrow: "Nutrition clinics",
      title: "Weight follow-ups on time, packages that count down",
      sub: "Fortnightly weight follow-ups surface on their own, weight is recorded every visit, and follow-up packages show how many visits are left.",
      pains: [
        { p: "Clients stop coming", s: "A 14-day follow-up rule and a list of who is late." },
        { p: "Follow-up packages on paper", s: "A package with a visit count that drops each follow-up." },
        { p: "Weight written in several places", s: "Weight in vitals every visit, on one file." },
      ],
      services: ["Nutrition consultation · 30 min", "Weight follow-up · 15 min"],
      recalls: ["Weight follow-up every 14 days", "First follow-up after the consultation"],
      clinical: ["Weight and vitals every visit", "Notes and diet plan on the file", "Chronic conditions and allergies"],
      soon: [],
    },
  },
  psychology: {
    slug: "psychology",
    mock: "booking",
    ar: {
      name: "نفسي",
      short: "جلسات ثابتة بخصوصية كاملة",
      tags: ["جلسات ٥٠ د", "مواعيد ثابتة", "خصوصية", "حجز أونلاين"],
      meta: { title: "برنامج إدارة العيادات النفسية · كي كلينك", description: "جلسات نفسية بمواعيد ثابتة، تذكير بالجلسة الجاية كل أسبوع، ملاحظات الجلسة للمعالج بس، وحجز أونلاين. للعيادات النفسية في مصر والسعودية." },
      eyebrow: "العيادات النفسية",
      title: "جلسات منتظمة، وخصوصية من غير تنازل",
      sub: "الجلسة الأسبوعية بتطلع في المتابعات، الملاحظات للفريق الطبي بس، والاستقبال بيشوف المواعيد والفواتير من غير ما يفتح الملف.",
      pains: [
        { p: "خصوصية ملاحظات الجلسة", s: "الملف الطبي للفريق الطبي بس، وكل تعديل متسجل باسم اللي عمله." },
        { p: "العميل بيفوّت الجلسة", s: "قاعدة الجلسة الجاية بعد ٧ أيام وقايمة بمين اتأخر." },
        { p: "المعالجين بيشتغلوا في كذا مكان", s: "المعالج الفري لانس بيشوف كل أماكن شغله في حساب واحد." },
      ],
      services: ["جلسة نفسية · ٥٠ د"],
      recalls: ["الجلسة الجاية بعد ٧ أيام"],
      clinical: ["ملاحظات الجلسة للفريق الطبي بس", "تشخيصات وروشتات", "سجل بكل تعديل ومين عمله"],
      soon: [],
    },
    en: {
      name: "Psychology",
      short: "Regular sessions with full privacy",
      tags: ["50-min sessions", "Fixed slots", "Privacy", "Online booking"],
      meta: { title: "Psychology and therapy practice software · KeClinic", description: "Therapy sessions at fixed times, a weekly next-session reminder, session notes for clinicians only, and online booking. For mental health practices in Egypt and Saudi Arabia." },
      eyebrow: "Therapy practices",
      title: "Regular sessions, and privacy without compromise",
      sub: "The weekly session shows up in follow-ups, notes are for clinicians only, and the front desk handles appointments and invoices without opening the record.",
      pains: [
        { p: "Privacy of session notes", s: "The record is for clinical staff only, and every change is logged." },
        { p: "Clients miss sessions", s: "A next-session rule after 7 days and a list of who is late." },
        { p: "Therapists work in several places", s: "A freelance therapist sees every workplace in one account." },
      ],
      services: ["Therapy session · 50 min"],
      recalls: ["Next session after 7 days"],
      clinical: ["Session notes for clinical staff only", "Diagnoses and prescriptions", "A log of every change and who made it"],
      soon: [],
    },
  },
  polyclinic: {
    slug: "polyclinic",
    mock: "calendar",
    ar: {
      name: "مجمعات ومراكز متعددة التخصصات",
      short: "كذا تخصص ودكتور في كالندر واحد",
      tags: ["كذا تخصص", "عمولات الدكاترة", "استقبال واحد", "تقارير لكل دكتور"],
      meta: { title: "برنامج إدارة المجمعات الطبية والمراكز متعددة التخصصات · كي كلينك", description: "كذا تخصص في حساب واحد: كالندر لكل دكتور وغرفة، استقبال وطابور واحد، فواتير وخزنة، عمولات الدكاترة، وتقارير لكل دكتور وتخصص. للمجمعات الطبية في مصر والسعودية." },
      eyebrow: "المجمعات الطبية",
      title: "كل تخصصات المجمع في نظام واحد",
      sub: "اختار كل التخصصات اللي عندك وقت التسجيل، وكل تخصص بيجيله خدماته وقواعد المتابعة والملف الطبي بتاعه. استقبال واحد وخزنة واحدة، وعمولة وتقرير لكل دكتور.",
      pains: [
        { p: "كل تخصص شغال بطريقته", s: "خدمات ومتابعات وملف طبي لكل تخصص، في نفس النظام." },
        { p: "حساب عمولات الدكاترة بياخد يوم", s: "العمولة بتتحسب لوحدها بنسبة لكل دكتور، على الخدمات وجلسات الباكدجات." },
        { p: "مش عارف أنهي تخصص بيكسب", s: "الإيراد وصافي الربح لكل دكتور وخدمة ومصدر." },
      ],
      services: ["اختار أي عدد من التخصصات العشرة وقت التسجيل", "كل تخصص بيجيب خدماته بالمدد", "وتقدر تضيف أي خدمة تانية"],
      recalls: ["قواعد المتابعة بتاعة كل تخصص اخترته", "شرائح المرضى اللي مجوش من فترة"],
      clinical: ["خريطة الأسنان لقسم الأسنان", "سجل الحقن لقسم الجلدية والتجميل", "روشتات وعلامات حيوية لكل الأقسام", "صلاحيات: كل دكتور يشوف مرضاه"],
      soon: ["أكتر من فرع بتقرير مجمع"],
    },
    en: {
      name: "Polyclinics & multi-specialty centres",
      short: "Several specialties and doctors in one calendar",
      tags: ["Multi-specialty", "Doctor commissions", "One front desk", "Per-doctor reports"],
      meta: { title: "Polyclinic and multi-specialty centre software · KeClinic", description: "Several specialties in one account: a calendar per doctor and room, one front desk and queue, invoices and cash, doctor commissions, and reports per doctor and specialty. For medical centres in Egypt and Saudi Arabia." },
      eyebrow: "Polyclinics",
      title: "Every specialty in your centre, in one system",
      sub: "Pick all your specialties at sign-up; each gets its services, follow-up rules and medical record. One front desk, one cash drawer, and a commission and report per doctor.",
      pains: [
        { p: "Every specialty works its own way", s: "Services, follow-ups and a medical record per specialty, in one system." },
        { p: "Doctor commissions take a day to work out", s: "Commission is worked out automatically as a percentage per doctor, on services and package sessions." },
        { p: "No idea which specialty earns", s: "Revenue and net profit per doctor, service and source." },
      ],
      services: ["Pick any of the ten specialties at sign-up", "Each brings its services and durations", "Add any other service yourself"],
      recalls: ["The follow-up rules of every specialty you pick", "Segments of patients not seen for a while"],
      clinical: ["Tooth chart for the dental department", "Injection log for dermatology and aesthetics", "Prescriptions and vitals for every department", "Permissions: each doctor sees their patients"],
      soon: ["Several branches with a combined report"],
    },
  },
};

export const specialties = localizeRecord(baseSpecialties, ruSpecialties, deSpecialties);

/** Clinic types without their own template yet: they work today with the general record and their own services. */
export const otherClinics = {
  ar: ["أنف وأذن وحنجرة", "عظام", "قلب", "مسالك", "مخ وأعصاب", "معامل وأشعة"],
  en: ["ENT", "Orthopedics", "Cardiology", "Urology", "Neurology", "Labs & radiology"],
  ru: ["ЛОР", "Ортопедия", "Кардиология", "Урология", "Неврология", "Лаборатории и рентген"],
  de: ["HNO", "Orthopädie", "Kardiologie", "Urologie", "Neurologie", "Labor & Radiologie"],
};

export const specialtyList = specialtySlugs.map((s) => specialties[s]);

/** Blog articles shown on each specialty page, most relevant first (slugs from content/blog/posts). */
export const specialtyPosts: Record<SpecialtySlug, string[]> = {
  dental: ["dental-treatment-plan-follow-through", "patient-recall-intervals", "reduce-clinic-no-shows"],
  pediatrics: ["pediatric-clinic-vaccine-reminders", "clinic-inventory-expiry", "clinic-front-desk-checklist"],
  obgyn: ["pregnancy-follow-up-scheduling", "patient-recall-intervals", "reduce-clinic-no-shows"],
  dermatology: ["dermatology-clinic-follow-up", "before-after-content-consent", "patient-recall-intervals"],
  aesthetics: ["session-packages-guide", "before-after-content-consent", "clinic-ad-roi-per-patient"],
  physiotherapy: ["physiotherapy-patient-dropout", "session-packages-guide", "patient-recall-intervals"],
  general: ["gp-clinic-daily-queue", "clinic-front-desk-checklist", "reduce-clinic-no-shows"],
  ophthalmology: ["eye-clinic-patient-flow", "clinic-website-that-books", "patient-recall-intervals"],
  nutrition: ["nutrition-clinic-client-retention", "session-packages-guide", "patient-recall-intervals"],
  psychology: ["therapy-practice-privacy-scheduling", "reduce-clinic-no-shows", "clinic-front-desk-checklist"],
  polyclinic: ["polyclinic-management-guide", "doctor-commission-models", "clinic-daily-cash-closing"],
};
