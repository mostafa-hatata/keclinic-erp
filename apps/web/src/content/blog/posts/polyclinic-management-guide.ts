import type { Post } from "../types";

export const post: Post = {
  slug: "polyclinic-management-guide",
  category: "clinic-management",
  date: "2026-12-10",
  ar: {
    title: "إدارة مجمع طبي متعدد التخصصات: استقبال واحد وكذا دكتور من غير لخبطة",
    description: "دليل عملي لأصحاب المجمعات والمراكز الطبية: كالندر للدكاترة والغرف، استقبال وخزنة واحدة، عمولات كل دكتور، وتقرير يوريك أنهي تخصص بيكسب فعلاً.",
    body: `المجمع الطبي (أو المركز متعدد التخصصات) فيه تحديات مش موجودة في العيادة الفردية: دكاترة بمواعيد مختلفة، أوضة بتتشارك بين تخصصين، استقبال واحد لكل الناس، وعمولات لازم تتحسب صح آخر الشهر.

## ١. كالندر واحد، عمود لكل دكتور وغرفة

لو كل دكتور ليه نوتة أو جروب واتساب، الاستقبال بيحجز على عمى. المطلوب: كالندر واحد فيه عمود لكل دكتور، ولكل غرفة أو جهاز بيتشارك (سونار، كرسي أسنان، غرفة إجراءات). والحجز بيرفض أي تعارض.

## ٢. مواعيد شغل كل دكتور

دكتور الجلدية موجود السبت والتلات بالليل، ودكتور الأسنان كل يوم على فترتين. مواعيد شغل كل دكتور لازم تبقى في النظام، عشان الحجز (حتى الأونلاين) ميعرضش غير الأوقات المتاحة فعلاً.

## ٣. استقبال وطابور وخزنة واحدة

استقبال واحد بيسجل الوصول ويطلع رقم الطابور لكل دكتور، وخزنة واحدة بتتقفل آخر اليوم بالفرق واسم اللي استلم. الفواتير بتتعمل باسم الدكتور والخدمة، عشان الحسابات تطلع صح.

## ٤. العمولات

أكتر حاجة بتعمل مشاكل في المجمعات. خلي العمولة نسبة متفق عليها لكل دكتور، وتتحسب من الفواتير نفسها (بما فيها جلسات الباكدجات)، مش من كشف يدوي آخر الشهر.

## ٥. صلاحيات

كل دكتور يشوف مواعيده ومرضاه، والاستقبال يشوف المواعيد والفواتير، والمحاسب يشوف التقارير. والملف الطبي للفريق الطبي بس.

## ٦. أنهي تخصص بيكسب؟

آخر الشهر محتاج تعرف: الإيراد وصافي الربح لكل دكتور ولكل خدمة ولكل مصدر مرضى. أحياناً التخصص اللي زحمته باينة مش هو اللي بيكسب أكتر بعد العمولة والخامات.

## في كي كلينك

وقت التسجيل اختار كل التخصصات اللي في [المجمع](/specialties/polyclinic)، وكل تخصص بيجيله خدماته وقواعد المتابعة بتاعته. [الكالندر](/features/calendar) فيه عمود لكل دكتور وغرفة وجهاز، و[الاستقبال](/features/reception) بطابور بأرقام، و[الخزنة](/features/cash) بتتقفل بالفرق. [الفريق والعمولات](/features/team) بيحسب عمولة كل دكتور لوحده، و[التقارير](/features/reports) بتوريك الإيراد والربح لكل دكتور وخدمة. أكتر من فرع بتقرير مجمع جاي قريباً.`,
    faq: [
      { q: "ينفع كل تخصص يبقى ليه ملف طبي مختلف؟", a: "أيوه. قسم الأسنان بيشتغل على خريطة الأسنان، والجلدية والتجميل على سجل الإجراءات، والباقي على الملف العام بالتشخيص والروشتة والعلامات الحيوية." },
      { q: "الدكتور يقدر يشوف إيراد زمايله؟", a: "لأ. الدكتور بيشوف مواعيده ومرضاه بس، والتقارير للمالك والمدير والمحاسب." },
    ],
  },
  en: {
    title: "Running a multi-specialty polyclinic: one front desk, many doctors, no chaos",
    description: "A practical guide for medical centre owners: one calendar for doctors and rooms, one front desk and cash drawer, per-doctor commissions, and a report of which specialty really earns.",
    body: `A polyclinic (or multi-specialty centre) has problems a single clinic doesn't: doctors on different schedules, rooms shared between specialties, one front desk for everyone, and commissions that must add up at month end.

## 1. One calendar, a column per doctor and room

If every doctor has their own notebook or WhatsApp group, reception books blind. You need one calendar with a column per doctor and per shared room or device (ultrasound, dental chair, procedure room), and bookings that refuse any clash.

## 2. Each doctor's working hours

The dermatologist is in on Saturday and Tuesday evenings; the dentist every day in two shifts. Each doctor's hours must live in the system so booking, online included, only offers real availability.

## 3. One front desk, queue and cash drawer

One front desk checks patients in and issues a queue number per doctor, and one drawer closes at night with the difference and who handled it. Invoices carry the doctor and service so the numbers come out right.

## 4. Commissions

The biggest source of friction in polyclinics. Make commission an agreed percentage per doctor, calculated from the invoices themselves (package sessions included), not from a manual sheet at month end.

## 5. Permissions

Each doctor sees their own appointments and patients, reception sees appointments and invoices, the accountant sees reports, and the medical record is for clinical staff only.

## 6. Which specialty earns?

At month end you need revenue and net profit per doctor, per service and per patient source. Sometimes the busiest specialty isn't the most profitable after commission and supplies.

## In KeClinic

At sign-up pick every specialty in your [polyclinic](/en/specialties/polyclinic), and each brings its services and follow-up rules. The [calendar](/en/features/calendar) has a column per doctor, room and device, the [front desk](/en/features/reception) has a numbered queue, and the [cash drawer](/en/features/cash) closes with the difference. [Team & commissions](/en/features/team) works out each doctor's commission, and [reports](/en/features/reports) show revenue and profit per doctor and service. Several branches with a combined report are coming soon.`,
    faq: [
      { q: "Can each specialty have a different medical record?", a: "Yes. Dental works on the tooth chart, dermatology and aesthetics on the procedure log, and the rest on the general record with diagnosis, prescription and vitals." },
      { q: "Can a doctor see colleagues' revenue?", a: "No. Doctors see their own appointments and patients; reports are for the owner, admin and accountant." },
    ],
  },
};
