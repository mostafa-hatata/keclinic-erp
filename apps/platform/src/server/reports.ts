import "server-only";
import { sql, type SQL } from "drizzle-orm";
import { db } from "@keclinic/db";
import { can, type Resource } from "@/lib/permissions";

/**
 * The reports list (like Clinicea's ~240 reports, grouped the same way) as plain SQL over the clinic's own rows.
 * Each report: who may run it, its columns (ar/en) and one query that returns those columns in order.
 */
type L = { ar: string; en: string };
type Col = { label: L; kind?: "money" | "date" | "datetime" | "number" | "text" };
type Perm = [resource: Resource, action: string];
export type ReportGroup = "calendar" | "patients" | "emr" | "finance" | "inventory" | "labs" | "team" | "security";
type Q = { org: string; from: string; to: string; tz: string };

export interface ReportDef {
  key: string;
  group: ReportGroup;
  title: L;
  hint: L;
  perm: Perm;
  /** Reports that are a snapshot of today ignore the date range */
  snapshot?: boolean;
  cols: Col[];
  query: (q: Q) => SQL;
}

const c = (ar: string, en: string, kind?: Col["kind"]): Col => ({ label: { ar, en }, kind });
const t = (ar: string, en: string): L => ({ ar, en });
const CAL: Perm = ["appointment", "read_all"];
const PAT: Perm = ["patient", "read"];
const MED: Perm = ["medical", "read"];
const FIN: Perm = ["billing", "read"];
const INV: Perm = ["inventory", "read"];
const TEAM: Perm = ["report", "read"];
const SEC: Perm = ["team", "manage"];

const svcName = sql`coalesce(s.name_ar || ' / ' || s.name_en, '—')`;

export const REPORTS: ReportDef[] = [
  /* ------------------------------------------------------------ calendar */
  {
    key: "appointments",
    group: "calendar",
    title: t("كل المواعيد", "All appointments"),
    hint: t("كل حجز في الفترة بحالته والدكتور والخدمة", "Every booking in the period with status, doctor and service"),
    perm: CAL,
    cols: [c("الميعاد", "When", "datetime"), c("المريض", "Patient"), c("التليفون", "Phone"), c("الخدمة", "Service"), c("الدكتور", "Doctor"), c("الحالة", "Status"), c("المصدر", "Source")],
    query: (q) => sql`select a.starts_at, p.full_name, p.phone, ${svcName}, u.name, a.status, a.source
      from appointment a join patient p on p.id = a.patient_id left join service s on s.id = a.service_id left join "user" u on u.id = a.provider_user_id
      where a.organization_id = ${q.org} and a.starts_at >= ${q.from}::timestamptz and a.starts_at < ${q.to}::timestamptz order by a.starts_at`,
  },
  {
    key: "cancelled",
    group: "calendar",
    title: t("المواعيد الملغية", "Cancelled appointments"),
    hint: t("مين لغى، امتى، وقبل الميعاد بكام ساعة، والسبب", "Who cancelled, when, how many hours before, and why"),
    perm: CAL,
    cols: [c("الميعاد", "When", "datetime"), c("المريض", "Patient"), c("الخدمة", "Service"), c("الدكتور", "Doctor"), c("ساعات قبل الميعاد", "Hours before", "number"), c("السبب", "Reason")],
    query: (q) => sql`select a.starts_at, p.full_name, ${svcName}, u.name, round(extract(epoch from (a.starts_at - a.updated_at)) / 3600)::int, a.status_reason
      from appointment a join patient p on p.id = a.patient_id left join service s on s.id = a.service_id left join "user" u on u.id = a.provider_user_id
      where a.organization_id = ${q.org} and a.status = 'cancelled' and a.starts_at >= ${q.from}::timestamptz and a.starts_at < ${q.to}::timestamptz order by a.starts_at`,
  },
  {
    key: "repeat_cancellers",
    group: "calendar",
    title: t("المرضى اللي بيلغوا أكتر من مرة", "Patients who cancel more than once"),
    hint: t("إلغاء أكتر من مرة أو غياب في الفترة، وكام مرة آخر لحظة (أقل من ٢٤ ساعة)", "Cancelled or missed more than once in the period, and how many were last-minute (under 24 h)"),
    perm: CAL,
    cols: [c("المريض", "Patient"), c("التليفون", "Phone"), c("ألغى", "Cancelled", "number"), c("آخر لحظة", "Last-minute", "number"), c("غاب", "No-shows", "number"), c("حضر", "Came", "number"), c("آخر إلغاء", "Last cancelled", "datetime")],
    query: (q) => sql`select p.full_name, p.phone,
        count(*) filter (where a.status = 'cancelled')::int as cancelled,
        count(*) filter (where a.status = 'cancelled' and a.starts_at - a.updated_at < interval '24 hours')::int,
        count(*) filter (where a.status = 'no_show')::int as no_shows,
        count(*) filter (where a.status = 'completed')::int,
        max(a.updated_at) filter (where a.status = 'cancelled')
      from appointment a join patient p on p.id = a.patient_id
      where a.organization_id = ${q.org} and a.starts_at >= ${q.from}::timestamptz and a.starts_at < ${q.to}::timestamptz
      group by p.id having count(*) filter (where a.status in ('cancelled', 'no_show')) >= 2
      order by count(*) filter (where a.status in ('cancelled', 'no_show')) desc`,
  },
  {
    key: "no_shows",
    group: "calendar",
    title: t("الغياب (No-show)", "Appointment no-shows"),
    hint: t("المواعيد اللي المريض ماجاش فيها", "Visits the patient did not come to"),
    perm: CAL,
    cols: [c("الميعاد", "When", "datetime"), c("المريض", "Patient"), c("التليفون", "Phone"), c("الخدمة", "Service"), c("الدكتور", "Doctor")],
    query: (q) => sql`select a.starts_at, p.full_name, p.phone, ${svcName}, u.name
      from appointment a join patient p on p.id = a.patient_id left join service s on s.id = a.service_id left join "user" u on u.id = a.provider_user_id
      where a.organization_id = ${q.org} and a.status = 'no_show' and a.starts_at >= ${q.from}::timestamptz and a.starts_at < ${q.to}::timestamptz order by a.starts_at`,
  },
  {
    key: "by_doctor",
    group: "calendar",
    title: t("المواعيد حسب الدكتور", "Appointments by doctor"),
    hint: t("لكل دكتور: كام حجز، كام اتعمل، كام اتلغى أو غاب", "Per doctor: booked, completed, cancelled and missed"),
    perm: CAL,
    cols: [c("الدكتور", "Doctor"), c("الكل", "All", "number"), c("اتعمل", "Completed", "number"), c("اتلغى", "Cancelled", "number"), c("غاب", "No-show", "number")],
    query: (q) => sql`select coalesce(u.name, '—'), count(*)::int, count(*) filter (where a.status = 'completed')::int, count(*) filter (where a.status = 'cancelled')::int, count(*) filter (where a.status = 'no_show')::int
      from appointment a left join "user" u on u.id = a.provider_user_id
      where a.organization_id = ${q.org} and a.starts_at >= ${q.from}::timestamptz and a.starts_at < ${q.to}::timestamptz group by u.name order by 2 desc`,
  },
  {
    key: "by_service",
    group: "calendar",
    title: t("المواعيد حسب الخدمة", "Appointments by service"),
    hint: t("أكتر الخدمات طلباً في الفترة", "The most booked services in the period"),
    perm: CAL,
    cols: [c("الخدمة", "Service"), c("حجوزات", "Bookings", "number"), c("اتعمل", "Completed", "number")],
    query: (q) => sql`select ${svcName}, count(*)::int, count(*) filter (where a.status = 'completed')::int
      from appointment a left join service s on s.id = a.service_id
      where a.organization_id = ${q.org} and a.starts_at >= ${q.from}::timestamptz and a.starts_at < ${q.to}::timestamptz group by 1 order by 2 desc`,
  },
  {
    key: "moved",
    group: "calendar",
    title: t("الحجوزات اللي اتنقلت لدكتور تاني", "Bookings moved to another doctor"),
    hint: t("طلبات النقل وموافقة مين عليها", "Move requests and who approved them"),
    perm: CAL,
    cols: [c("اتطلب", "Requested", "datetime"), c("الميعاد", "Visit", "datetime"), c("المريض", "Patient"), c("من", "From"), c("إلى", "To"), c("السبب", "Reason"), c("الحالة", "Status"), c("وافق", "Decided by")],
    query: (q) => sql`select r.created_at, a.starts_at, p.full_name, fu.name, tu.name, r.reason, r.status, du.name
      from appointment_reassign r join appointment a on a.id = r.appointment_id join patient p on p.id = a.patient_id
      left join "user" fu on fu.id = r.from_user_id left join "user" tu on tu.id = r.to_user_id left join "user" du on du.id = r.decided_by_user_id
      where r.organization_id = ${q.org} and r.created_at >= ${q.from}::timestamptz and r.created_at < ${q.to}::timestamptz order by r.created_at desc`,
  },
  /* ------------------------------------------------------------ patients */
  {
    key: "new_patients",
    group: "patients",
    title: t("المرضى الجداد", "New patients"),
    hint: t("اتسجلوا في الفترة، ومنين جم", "Registered in the period, and where they came from"),
    perm: PAT,
    cols: [c("اتسجل", "Registered", "date"), c("المريض", "Patient"), c("التليفون", "Phone"), c("المصدر", "Source"), c("زيارات", "Visits", "number")],
    query: (q) => sql`select p.created_at, p.full_name, p.phone, p.source, (select count(*)::int from appointment a where a.patient_id = p.id and a.status = 'completed')
      from patient p where p.organization_id = ${q.org} and p.created_at >= ${q.from}::timestamptz and p.created_at < ${q.to}::timestamptz order by p.created_at`,
  },
  {
    key: "no_return",
    group: "patients",
    title: t("جه مرة ومارجعش", "No upcoming visit after the first"),
    hint: t("مرضى زيارتهم الأولى في الفترة ومفيش ليهم ميعاد جاي", "First visit in the period and nothing booked since"),
    perm: PAT,
    cols: [c("أول زيارة", "First visit", "date"), c("المريض", "Patient"), c("التليفون", "Phone")],
    query: (q) => sql`select f.first, p.full_name, p.phone from patient p
      join lateral (select min(a.starts_at) as first, count(*) as n from appointment a where a.patient_id = p.id and a.status = 'completed') f on true
      where p.organization_id = ${q.org} and f.n = 1 and f.first >= ${q.from}::timestamptz and f.first < ${q.to}::timestamptz
        and not exists (select 1 from appointment b where b.patient_id = p.id and b.starts_at > now() and b.status in ('booked', 'confirmed'))
      order by f.first`,
  },
  {
    key: "lost_touch",
    group: "patients",
    title: t("مرضى انقطعوا", "Lost touch"),
    hint: t("آخر زيارة من أكتر من ٦ شهور ومفيش ميعاد جاي", "Last visit over 6 months ago and nothing booked"),
    perm: PAT,
    snapshot: true,
    cols: [c("آخر زيارة", "Last visit", "date"), c("المريض", "Patient"), c("التليفون", "Phone"), c("زيارات", "Visits", "number")],
    query: (q) => sql`select max(a.starts_at), p.full_name, p.phone, count(*)::int from patient p join appointment a on a.patient_id = p.id and a.status = 'completed'
      where p.organization_id = ${q.org}
        and not exists (select 1 from appointment b where b.patient_id = p.id and b.starts_at > now() and b.status in ('booked', 'confirmed'))
      group by p.id having max(a.starts_at) < now() - interval '180 days' order by 1 desc limit 2000`,
  },
  {
    key: "patient_balances",
    group: "patients",
    title: t("أرصدة المرضى", "Patient balances"),
    hint: t("مين عليه فلوس للعيادة", "Who owes the clinic"),
    perm: FIN,
    snapshot: true,
    cols: [c("المريض", "Patient"), c("التليفون", "Phone"), c("فواتير مفتوحة", "Open invoices", "number"), c("الباقي", "Due", "money")],
    query: (q) => sql`select p.full_name, p.phone, count(*)::int, sum(i.total - i.paid) from invoice i join patient p on p.id = i.patient_id
      where i.organization_id = ${q.org} and i.status in ('issued', 'partial') group by p.id having sum(i.total - i.paid) > 0 order by 4 desc`,
  },
  {
    key: "uploads",
    group: "patients",
    title: t("أوراق رفعها المرضى", "Papers uploaded by patients"),
    hint: t("تحاليل وأشعة رفعها المريض من البوابة، واتراجعت ولا لأ", "Tests and scans patients uploaded from the portal, and whether they were reviewed"),
    perm: MED,
    cols: [c("اترفع", "Uploaded", "datetime"), c("المريض", "Patient"), c("النوع", "Type"), c("العنوان", "Title"), c("اتراجع", "Reviewed", "datetime")],
    query: (q) => sql`select d.created_at, p.full_name, d.category, d.title, d.reviewed_at from patient_document d join patient p on p.id = d.patient_id
      where d.organization_id = ${q.org} and d.source = 'patient' and d.created_at >= ${q.from}::timestamptz and d.created_at < ${q.to}::timestamptz order by d.created_at desc`,
  },
  /* ----------------------------------------------------------------- EMR */
  {
    key: "case_sheets",
    group: "emr",
    title: t("ملخص الكيس شيت", "Case sheets recorded"),
    hint: t("كام كيس شيت اتكتب لكل قالب ولكل دكتور، وكام اتقفل", "Sheets per template and doctor, and how many were signed"),
    perm: MED,
    cols: [c("القالب", "Template"), c("الدكتور", "Doctor"), c("العدد", "Sheets", "number"), c("اتقفل", "Signed", "number")],
    query: (q) => sql`select cs.name, coalesce(u.name, '—'), count(*)::int, count(cs.signed_at)::int from case_sheet cs left join "user" u on u.id = cs.provider_user_id
      where cs.organization_id = ${q.org} and cs.voided_at is null and cs.created_at >= ${q.from}::timestamptz and cs.created_at < ${q.to}::timestamptz group by 1, 2 order by 3 desc`,
  },
  {
    key: "unsigned_sheets",
    group: "emr",
    title: t("كيس شيت مش مقفول", "Unsigned case sheets"),
    hint: t("شيتات اتكتبت ولسه الدكتور ماقفلهاش", "Sheets written but not signed yet"),
    perm: MED,
    cols: [c("اتكتب", "Written", "datetime"), c("المريض", "Patient"), c("القالب", "Template"), c("الدكتور", "Doctor")],
    query: (q) => sql`select cs.created_at, p.full_name, cs.name, u.name from case_sheet cs join patient p on p.id = cs.patient_id left join "user" u on u.id = cs.provider_user_id
      where cs.organization_id = ${q.org} and cs.signed_at is null and cs.voided_at is null and cs.created_at >= ${q.from}::timestamptz and cs.created_at < ${q.to}::timestamptz order by cs.created_at`,
  },
  {
    key: "visits_without_sheet",
    group: "emr",
    title: t("زيارات من غير كيس شيت", "Visits without a case sheet"),
    hint: t("زيارات خلصت ومفيش ليها شيت ولا ملاحظة طبية", "Completed visits with no case sheet"),
    perm: MED,
    cols: [c("الميعاد", "When", "datetime"), c("المريض", "Patient"), c("الخدمة", "Service"), c("الدكتور", "Doctor")],
    query: (q) => sql`select a.starts_at, p.full_name, ${svcName}, u.name from appointment a join patient p on p.id = a.patient_id left join service s on s.id = a.service_id left join "user" u on u.id = a.provider_user_id
      where a.organization_id = ${q.org} and a.status = 'completed' and a.starts_at >= ${q.from}::timestamptz and a.starts_at < ${q.to}::timestamptz
        and not exists (select 1 from case_sheet cs where cs.appointment_id = a.id and cs.voided_at is null) order by a.starts_at`,
  },
  {
    key: "prescriptions",
    group: "emr",
    title: t("الروشتات: اتكتبت واتصرفت", "Rx prescribed vs dispensed"),
    hint: t("كل روشتة، واتصرفت من الصيدلية ولا لأ", "Every prescription and whether a pharmacy dispensed it"),
    perm: MED,
    cols: [c("اتكتبت", "Issued", "datetime"), c("رقم", "Number"), c("المريض", "Patient"), c("الدكتور", "Doctor"), c("أدوية", "Items", "number"), c("اتصرفت", "Dispensed", "datetime")],
    query: (q) => sql`select r.issued_at, r.number, p.full_name, u.name, jsonb_array_length(r.items), r.dispensed_at from prescription r join patient p on p.id = r.patient_id left join "user" u on u.id = r.issued_by_user_id
      where r.organization_id = ${q.org} and r.voided_at is null and r.issued_at >= ${q.from}::timestamptz and r.issued_at < ${q.to}::timestamptz order by r.issued_at`,
  },
  {
    key: "units_by_patient",
    group: "emr",
    title: t("وحدات البوتوكس/الفيلر لكل مريض", "Units and ml used per patient"),
    hint: t("كام وحدة أو مل اتحقنت لكل مريض من كل منتج", "Units or ml injected per patient and product"),
    perm: MED,
    cols: [c("المريض", "Patient"), c("المنتج", "Product"), c("الكمية", "Amount", "number"), c("الوحدة", "Unit"), c("مرات", "Visits", "number")],
    query: (q) => sql`select p.full_name, pr.name, -sum(m.quantity), pr.unit, count(distinct m.ref_id)::int from stock_movement m
      join product pr on pr.id = m.product_id join appointment a on a.id = m.ref_id and m.ref_type = 'appointment' join patient p on p.id = a.patient_id
      where m.organization_id = ${q.org} and pr.pack_size is not null and m.type in ('consume', 'return') and m.created_at >= ${q.from}::timestamptz and m.created_at < ${q.to}::timestamptz
      group by p.full_name, pr.name, pr.unit having sum(m.quantity) < 0 order by 1`,
  },
  /* ------------------------------------------------------------- finance */
  {
    key: "day_collection",
    group: "finance",
    title: t("التحصيل اليومي", "Day collection"),
    hint: t("الفلوس اللي دخلت كل يوم بطريقة الدفع", "Money received each day by payment method"),
    perm: FIN,
    cols: [c("اليوم", "Day", "date"), c("الطريقة", "Method"), c("عدد", "Payments", "number"), c("المبلغ", "Amount", "money")],
    query: (q) => sql`select date_trunc('day', y.received_at at time zone ${q.tz})::date, y.method, count(*)::int, sum(y.amount) from payment y
      where y.organization_id = ${q.org} and y.received_at >= ${q.from}::timestamptz and y.received_at < ${q.to}::timestamptz group by 1, 2 order by 1, 2`,
  },
  {
    key: "bills",
    group: "finance",
    title: t("الفواتير", "Bills"),
    hint: t("كل فاتورة بالخصم والمدفوع والباقي", "Every invoice with discount, paid and due"),
    perm: FIN,
    cols: [c("التاريخ", "Date", "date"), c("رقم", "Number"), c("المريض", "Patient"), c("الإجمالي", "Total", "money"), c("الخصم", "Discount", "money"), c("المدفوع", "Paid", "money"), c("الحالة", "Status")],
    query: (q) => sql`select i.issued_at, i.number, p.full_name, i.total, i.discount, i.paid, i.status from invoice i left join patient p on p.id = i.patient_id
      where i.organization_id = ${q.org} and i.issued_at >= ${q.from}::timestamptz and i.issued_at < ${q.to}::timestamptz order by i.issued_at`,
  },
  {
    key: "bills_by_doctor",
    group: "finance",
    title: t("الإيراد حسب الدكتور", "Revenue by doctor"),
    hint: t("إجمالي البنود اللي عملها كل دكتور", "Invoice lines each doctor performed"),
    perm: FIN,
    cols: [c("الدكتور", "Doctor"), c("بنود", "Lines", "number"), c("الإيراد", "Revenue", "money")],
    query: (q) => sql`select coalesce(u.name, '—'), count(*)::int, sum(it.total) from invoice_item it join invoice i on i.id = it.invoice_id left join "user" u on u.id = it.provider_user_id
      where it.organization_id = ${q.org} and i.status <> 'void' and i.issued_at >= ${q.from}::timestamptz and i.issued_at < ${q.to}::timestamptz group by 1 order by 3 desc`,
  },
  {
    key: "discounted",
    group: "finance",
    title: t("فواتير عليها خصم", "Discounted bills"),
    hint: t("الفواتير اللي اتعملها خصم وقيمته", "Invoices with a discount and how much"),
    perm: FIN,
    cols: [c("التاريخ", "Date", "date"), c("رقم", "Number"), c("المريض", "Patient"), c("قبل الخصم", "Subtotal", "money"), c("الخصم", "Discount", "money"), c("عمله", "By")],
    query: (q) => sql`select i.issued_at, i.number, p.full_name, i.subtotal, i.discount, u.name from invoice i left join patient p on p.id = i.patient_id left join "user" u on u.id = i.created_by_user_id
      where i.organization_id = ${q.org} and i.discount > 0 and i.status <> 'void' and i.issued_at >= ${q.from}::timestamptz and i.issued_at < ${q.to}::timestamptz order by i.discount desc`,
  },
  {
    key: "voided",
    group: "finance",
    title: t("فواتير اتلغت", "Voided bills"),
    hint: t("الفواتير الملغية والسبب", "Cancelled invoices and the reason"),
    perm: FIN,
    cols: [c("اتلغت", "Voided", "datetime"), c("رقم", "Number"), c("المريض", "Patient"), c("الإجمالي", "Total", "money"), c("السبب", "Reason")],
    query: (q) => sql`select i.voided_at, i.number, p.full_name, i.total, i.void_reason from invoice i left join patient p on p.id = i.patient_id
      where i.organization_id = ${q.org} and i.status = 'void' and i.voided_at >= ${q.from}::timestamptz and i.voided_at < ${q.to}::timestamptz order by i.voided_at`,
  },
  {
    key: "bill_ageing",
    group: "finance",
    title: t("أعمار الديون", "Bill ageing"),
    hint: t("الفواتير اللي لسه مادفعتش وبقالها كام يوم", "Unpaid invoices and how old they are"),
    perm: FIN,
    snapshot: true,
    cols: [c("رقم", "Number"), c("المريض", "Patient"), c("التليفون", "Phone"), c("الباقي", "Due", "money"), c("بقالها (يوم)", "Age (days)", "number")],
    query: (q) => sql`select i.number, p.full_name, p.phone, i.total - i.paid, (current_date - (i.issued_at at time zone ${q.tz})::date)::int from invoice i left join patient p on p.id = i.patient_id
      where i.organization_id = ${q.org} and i.status in ('issued', 'partial') order by 5 desc`,
  },
  {
    key: "expenses",
    group: "finance",
    title: t("المصروفات", "Expenses"),
    hint: t("كل مصروف بالبند", "Every expense by category"),
    perm: ["billing", "manage"],
    cols: [c("التاريخ", "Date", "date"), c("البند", "Category"), c("الوصف", "Description"), c("المبلغ", "Amount", "money"), c("الطريقة", "Method")],
    query: (q) => sql`select e.paid_at, e.category, e.description, e.amount, e.method from expense e
      where e.organization_id = ${q.org} and e.paid_at >= ${q.from}::timestamptz and e.paid_at < ${q.to}::timestamptz order by e.paid_at`,
  },
  {
    key: "service_consumables",
    group: "finance",
    title: t("خامات الخدمات اللي اتصرفت", "Service consumables used"),
    hint: t("الخامات اللي اتخصمت مع كل خدمة وتكلفتها", "Materials deducted with services and their cost"),
    perm: INV,
    cols: [c("المنتج", "Product"), c("الكمية", "Quantity", "number"), c("الوحدة", "Unit"), c("التكلفة", "Cost", "money")],
    query: (q) => sql`select pr.name, -sum(m.quantity), pr.unit, -sum(m.quantity * coalesce(m.unit_cost, 0)) from stock_movement m join product pr on pr.id = m.product_id
      where m.organization_id = ${q.org} and m.type = 'consume' and m.created_at >= ${q.from}::timestamptz and m.created_at < ${q.to}::timestamptz group by pr.name, pr.unit order by 4 desc`,
  },
  {
    key: "packages",
    group: "finance",
    title: t("الباكدجات: المستخدم والباقي", "Package consumption"),
    hint: t("الجلسات اللي اتعملت والباقية لكل باكدج", "Sessions used and left on each package"),
    perm: FIN,
    snapshot: true,
    cols: [c("اتشترى", "Bought", "date"), c("المريض", "Patient"), c("الباكدج", "Package"), c("اتعمل", "Used", "number"), c("الكل", "Total", "number"), c("الحالة", "Status")],
    query: (q) => sql`select pp.purchased_at, p.full_name, pp.name, pp.sessions_used, pp.sessions_total, pp.status from patient_package pp join patient p on p.id = pp.patient_id
      where pp.organization_id = ${q.org} order by pp.purchased_at desc limit 2000`,
  },
  /* ----------------------------------------------------------- inventory */
  {
    key: "stock_movements",
    group: "inventory",
    title: t("حركة المخزون", "Stock movements"),
    hint: t("كل دخول وخروج: شراء، صرف، بيع، هدر، مرتجع", "Every in and out: purchase, use, sale, waste, return"),
    perm: INV,
    cols: [c("الوقت", "When", "datetime"), c("المنتج", "Product"), c("النوع", "Type"), c("الكمية", "Quantity", "number"), c("الوحدة", "Unit"), c("ملاحظة", "Note"), c("مين", "By")],
    query: (q) => sql`select m.created_at, pr.name, m.type, m.quantity, pr.unit, m.note, u.name from stock_movement m join product pr on pr.id = m.product_id left join "user" u on u.id = m.created_by_user_id
      where m.organization_id = ${q.org} and m.created_at >= ${q.from}::timestamptz and m.created_at < ${q.to}::timestamptz order by m.created_at`,
  },
  {
    key: "usage_summary",
    group: "inventory",
    title: t("ملخص الاستهلاك", "Stock usage summary"),
    hint: t("لكل منتج: داخل، مصروف، مباع، هدر", "Per product: received, used, sold, wasted"),
    perm: INV,
    cols: [c("المنتج", "Product"), c("الوحدة", "Unit"), c("دخل", "In", "number"), c("اتصرف", "Used", "number"), c("اتباع", "Sold", "number"), c("هدر", "Waste", "number")],
    query: (q) => sql`select pr.name, pr.unit,
        coalesce(sum(m.quantity) filter (where m.quantity > 0 and m.type in ('receive', 'adjust', 'transfer_in')), 0),
        coalesce(-sum(m.quantity) filter (where m.type in ('consume', 'return') and m.ref_type = 'appointment'), 0),
        coalesce(-sum(m.quantity) filter (where m.type in ('sale', 'return') and m.ref_type = 'invoice'), 0),
        coalesce(-sum(m.quantity) filter (where m.type = 'waste'), 0)
      from stock_movement m join product pr on pr.id = m.product_id
      where m.organization_id = ${q.org} and m.created_at >= ${q.from}::timestamptz and m.created_at < ${q.to}::timestamptz group by pr.name, pr.unit order by 1`,
  },
  {
    key: "waste",
    group: "inventory",
    title: t("الهدر", "Waste"),
    hint: t("اللي اتهدر من فيالات خلصت مدتها بعد الفتح أو اترمت، وتكلفته", "What was wasted from vials past their time after opening or thrown away, and its cost"),
    perm: INV,
    cols: [c("الوقت", "When", "datetime"), c("المنتج", "Product"), c("الكمية", "Amount", "number"), c("الوحدة", "Unit"), c("التكلفة", "Cost", "money"), c("السبب", "Reason")],
    query: (q) => sql`select m.created_at, pr.name, -m.quantity, pr.unit, -m.quantity * coalesce(m.unit_cost, 0), m.note from stock_movement m join product pr on pr.id = m.product_id
      where m.organization_id = ${q.org} and m.type = 'waste' and m.created_at >= ${q.from}::timestamptz and m.created_at < ${q.to}::timestamptz order by m.created_at`,
  },
  {
    key: "reorder",
    group: "inventory",
    title: t("وصل لحد الطلب", "At re-order level"),
    hint: t("المنتجات اللي رصيدها وصل لحد الطلب أو أقل", "Products at or under their re-order level"),
    perm: INV,
    snapshot: true,
    cols: [c("المنتج", "Product"), c("الرصيد", "On hand", "number"), c("حد الطلب", "Re-order at", "number"), c("الوحدة", "Unit")],
    query: (q) => sql`select pr.name, coalesce(sum(b.quantity), 0), pr.reorder_level, pr.unit from product pr left join stock_batch b on b.product_id = pr.id
      where pr.organization_id = ${q.org} and pr.active group by pr.id having coalesce(sum(b.quantity), 0) <= pr.reorder_level order by 1`,
  },
  {
    key: "zero_stock",
    group: "inventory",
    title: t("رصيد صفر", "Zero stock"),
    hint: t("منتجات شغالة ومفيش منها خالص", "Active products with nothing left"),
    perm: INV,
    snapshot: true,
    cols: [c("المنتج", "Product"), c("الوحدة", "Unit")],
    query: (q) => sql`select pr.name, pr.unit from product pr left join stock_batch b on b.product_id = pr.id
      where pr.organization_id = ${q.org} and pr.active group by pr.id having coalesce(sum(b.quantity), 0) <= 0 order by 1`,
  },
  {
    key: "expiring",
    group: "inventory",
    title: t("هيخلص صلاحيته خلال ٦٠ يوم", "Expiring within 60 days"),
    hint: t("التشغيلات اللي صلاحيتها قربت، الأقدم الأول", "Lots expiring soon, soonest first"),
    perm: INV,
    snapshot: true,
    cols: [c("الصلاحية", "Expires", "date"), c("المنتج", "Product"), c("التشغيلة", "Lot"), c("الكمية", "Quantity", "number"), c("الوحدة", "Unit")],
    query: (q) => sql`select b.expires_at, pr.name, b.lot, b.quantity, pr.unit from stock_batch b join product pr on pr.id = b.product_id
      where b.organization_id = ${q.org} and b.quantity > 0 and b.expires_at is not null and b.expires_at <= current_date + 60 order by b.expires_at`,
  },
  {
    key: "expired",
    group: "inventory",
    title: t("منتهي الصلاحية", "Stock expired"),
    hint: t("تشغيلات خلصت صلاحيتها ولسه في المخزن", "Expired lots still on the shelf"),
    perm: INV,
    snapshot: true,
    cols: [c("الصلاحية", "Expired", "date"), c("المنتج", "Product"), c("التشغيلة", "Lot"), c("الكمية", "Quantity", "number"), c("التكلفة", "Cost", "money")],
    query: (q) => sql`select b.expires_at, pr.name, b.lot, b.quantity, b.quantity * coalesce(b.unit_cost, 0) from stock_batch b join product pr on pr.id = b.product_id
      where b.organization_id = ${q.org} and b.quantity > 0 and b.expires_at < current_date order by b.expires_at`,
  },
  {
    key: "open_vials",
    group: "inventory",
    title: t("الفيالات المفتوحة", "Open vials"),
    hint: t("الفيالات المفتوحة دلوقتي والباقي فيها وآخر ميعاد استخدام", "Vials open now, what is left and the use-by time"),
    perm: INV,
    snapshot: true,
    cols: [c("اتفتح", "Opened", "datetime"), c("المنتج", "Product"), c("الباقي", "Left", "number"), c("من", "Of", "number"), c("التخفيف (مل)", "Dilution (ml)", "number"), c("صالح لحد", "Use by", "datetime")],
    query: (q) => sql`select o.opened_at, pr.name, o.units_left, o.units_total, o.dilution_ml, o.use_by from open_container o join product pr on pr.id = o.product_id
      where o.organization_id = ${q.org} and o.closed_at is null order by o.use_by nulls last`,
  },
  /* ---------------------------------------------------------------- labs */
  {
    key: "lab_requests",
    group: "labs",
    title: t("طلبات التحاليل والأشعة", "Lab and radiology requests"),
    hint: t("كل طلب: المعمل، الحالة، العينة", "Every request: lab, status, sample"),
    perm: MED,
    cols: [c("اتطلب", "Requested", "datetime"), c("رقم", "Number", "number"), c("المريض", "Patient"), c("المعمل", "Lab"), c("الطلب", "Work"), c("العينة", "Sample", "datetime"), c("الحالة", "Status")],
    query: (q) => sql`select o.sent_at, o.number, p.full_name, o.lab_name, o.work, o.collected_at, o.status from lab_order o join patient p on p.id = o.patient_id
      where o.organization_id = ${q.org} and o.sent_at >= ${q.from}::timestamptz and o.sent_at < ${q.to}::timestamptz order by o.sent_at`,
  },
  {
    key: "abnormal_results",
    group: "labs",
    title: t("نتايج برا المعدل", "Abnormal results"),
    hint: t("كل نتيجة عالية أو واطية أو حرجة", "Every high, low or critical result"),
    perm: MED,
    cols: [c("النتيجة", "Result at", "datetime"), c("المريض", "Patient"), c("التحليل", "Test"), c("القيمة", "Value"), c("الوحدة", "Unit"), c("العلامة", "Flag")],
    query: (q) => sql`select i.result_at, p.full_name, i.name, coalesce(i.value::text, i.value_text), i.unit, i.flag from lab_order_item i join patient p on p.id = i.patient_id
      where i.organization_id = ${q.org} and i.flag is not null and i.flag <> 'normal' and i.result_at >= ${q.from}::timestamptz and i.result_at < ${q.to}::timestamptz order by i.result_at`,
  },
  /* ---------------------------------------------------------------- team */
  {
    key: "staff_visits",
    group: "team",
    title: t("شغل الفريق", "Staff workload"),
    hint: t("لكل حد: زيارات خلصها، كيس شيت، روشتات", "Per person: visits completed, case sheets, prescriptions"),
    perm: TEAM,
    cols: [c("الاسم", "Name"), c("زيارات", "Visits", "number"), c("كيس شيت", "Case sheets", "number"), c("روشتات", "Prescriptions", "number")],
    query: (q) => sql`select u.name,
        (select count(*)::int from appointment a where a.provider_user_id = u.id and a.organization_id = ${q.org} and a.status = 'completed' and a.starts_at >= ${q.from}::timestamptz and a.starts_at < ${q.to}::timestamptz),
        (select count(*)::int from case_sheet cs where cs.provider_user_id = u.id and cs.organization_id = ${q.org} and cs.created_at >= ${q.from}::timestamptz and cs.created_at < ${q.to}::timestamptz),
        (select count(*)::int from prescription r where r.issued_by_user_id = u.id and r.organization_id = ${q.org} and r.issued_at >= ${q.from}::timestamptz and r.issued_at < ${q.to}::timestamptz)
      from member m join "user" u on u.id = m.user_id where m.organization_id = ${q.org} order by 2 desc`,
  },
  /* ------------------------------------------------------------ security */
  {
    key: "record_views",
    group: "security",
    title: t("مين فتح ملفات المرضى", "Who opened patient records"),
    hint: t("كل فتح لملف مريض (سجل HIPAA)", "Every time a patient record was opened (HIPAA access log)"),
    perm: SEC,
    cols: [c("الوقت", "When", "datetime"), c("مين", "Who"), c("المريض", "Patient"), c("من فين", "Where")],
    query: (q) => sql`select l.created_at, u.name, p.full_name, l.data->>'where' from audit_log l left join "user" u on u.id = l.user_id left join patient p on p.id = l.entity_id
      where l.organization_id = ${q.org} and l.action = 'patient.viewed' and l.created_at >= ${q.from}::timestamptz and l.created_at < ${q.to}::timestamptz order by l.created_at desc limit 5000`,
  },
  {
    key: "exports",
    group: "security",
    title: t("سجل التصدير والتقارير", "Report export audit"),
    hint: t("مين صدّر مرضى أو تقرير وامتى والسبب", "Who exported patients or a report, when and why"),
    perm: SEC,
    cols: [c("الوقت", "When", "datetime"), c("مين", "Who"), c("إيه", "What"), c("التقرير", "Report"), c("السبب", "Reason")],
    query: (q) => sql`select l.created_at, u.name, l.action, l.data->>'report', l.data->>'reason' from audit_log l left join "user" u on u.id = l.user_id
      where l.organization_id = ${q.org} and l.action in ('patient.exported', 'report.exported', 'report.run') and l.created_at >= ${q.from}::timestamptz and l.created_at < ${q.to}::timestamptz order by l.created_at desc limit 5000`,
  },
  {
    key: "deleted",
    group: "security",
    title: t("السجلات اللي اتمسحت أو اتلغت", "Deleted records"),
    hint: t("أي حاجة اتمسحت أو اتلغت ومين عملها", "Anything deleted or voided, and by whom"),
    perm: SEC,
    cols: [c("الوقت", "When", "datetime"), c("مين", "Who"), c("العملية", "Action"), c("النوع", "Entity")],
    query: (q) => sql`select l.created_at, u.name, l.action, l.entity from audit_log l left join "user" u on u.id = l.user_id
      where l.organization_id = ${q.org} and (l.action like '%delete%' or l.action like '%void%' or l.action like '%removed%') and l.created_at >= ${q.from}::timestamptz and l.created_at < ${q.to}::timestamptz order by l.created_at desc limit 5000`,
  },
];

/** Whether this role may run the report. */
export const mayRun = (role: string, def: ReportDef) => can(role, "report", "read") && can(role, def.perm[0], def.perm[1] as never);

export const reportByKey = (key: string) => REPORTS.find((r) => r.key === key);

export async function runReport(def: ReportDef, q: { org: string; from: Date; to: Date; tz: string }) {
  const rows = (await db.execute(def.query({ ...q, from: q.from.toISOString(), to: q.to.toISOString() }))) as unknown as Record<string, unknown>[];
  return rows.slice(0, 5000).map((r) => Object.values(r));
}

