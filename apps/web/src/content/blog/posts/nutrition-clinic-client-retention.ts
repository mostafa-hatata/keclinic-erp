import type { Post } from "../types";

export const post: Post = {
  slug: "nutrition-clinic-client-retention",
  category: "clinic-management",
  date: "2026-12-10",
  ar: {
    title: "عيادة التغذية: إزاي العميل ميبطّلش المتابعة بعد أول شهر",
    description: "أكبر مشكلة في عيادات التغذية إن العميل بيبطل بعد أول شهر. خطوات عملية: باكدج متابعات، الوزن في كل زيارة، متابعة كل أسبوعين، وقايمة المتأخرين.",
    body: `عيادة التغذية بتعيش على المتابعة. أول زيارة بتحط الخطة، لكن النتيجة بتيجي من الالتزام شهور. والواقع إن عدد كبير من العملاء بيبطلوا بعد أول شهر أو شهرين، خصوصاً لما الوزن يثبت شوية.

## ١. باكدج متابعات بدل زيارة بزيارة

لما الاستشارة والمتابعات تتباع كباكدج (مثلاً استشارة + ٦ متابعات)، العميل بيبقى ملتزم من الأول، وعارف فاضله كام زيارة. ده كمان بيخلي إيرادك أوضح.

## ٢. الوزن في كل زيارة، على ملف واحد

الوزن والقياسات تتسجل في كل متابعة، في نفس الملف. لما العميل يشوف الرسم بتاع وزنه من أول زيارة، حتى لو الأسبوع ده مفيش نزول، بيفتكر هو وصل لفين.

## ٣. متابعة كل أسبوعين

متابعة كل ١٤ يوم مدة شائعة في التغذية. الأهم إن الميعاد الجاي يتسجل قبل ما العميل يمشي، والنظام يطلعلك مين ميعاده جه.

## ٤. قايمة المتأخرين

كل أسبوع: مين ميعاده عدى ومحجزش؟ رسالة قصيرة، فيها تشجيع مش لوم:

> أهلاً يا أستاذة دينا 🌿 فاضلك ٣ متابعات في الباكدج، ونزلتي ٤ كيلو لحد دلوقتي. نحجزلك المتابعة الجاية امتى؟

## ٥. الأمراض المزمنة والحساسية

السكر والضغط والغدة والحساسية من أكل معين لازم يبقوا قدام أخصائي التغذية في كل زيارة. ده جزء من الملف الطبي، مش ورقة منفصلة.

## في كي كلينك

لما تختار [التغذية](/specialties/nutrition)، بيتحملك استشارة تغذية ومتابعة وزن، وقاعدتين في [الـ CRM](/features/crm): أول متابعة بعد الاستشارة، ومتابعة الوزن كل ١٤ يوم. [الباكدجات](/features/packages) بتتخصم أوتوماتيك مع كل زيارة، والوزن بيتسجل في العلامات الحيوية على [الملف الطبي](/features/medical).`,
    faq: [
      { q: "العميل يقدر يشوف المتبقي في الباكدج؟", a: "أيوه، من بوابة المريض، والاستقبال شايفه على ملفه." },
      { q: "ينفع المتابعة تبقى أونلاين؟", a: "الحجز أونلاين شغال دلوقتي. الكشف أونلاين برابط جوجل ميت مع الحجز من التكاملات اللي جاية قريباً." },
    ],
  },
  en: {
    title: "Nutrition clinics: keeping clients past the first month",
    description: "The biggest problem in nutrition clinics is clients quitting after a month. Practical steps: follow-up packages, weight every visit, fortnightly follow-ups and a late list.",
    body: `A nutrition clinic lives on follow-ups. The first visit sets the plan, but results come from months of commitment. In reality many clients stop after a month or two, especially when the weight plateaus.

## 1. A follow-up package instead of visit by visit

When the consultation and follow-ups are sold as a package (say a consultation plus 6 follow-ups), the client commits up front and knows how many visits are left. Your revenue gets clearer too.

## 2. Weight every visit, on one file

Weight and measurements are recorded at every follow-up, in the same file. When clients see their weight since the first visit, even in a week with no loss, they remember how far they've come.

## 3. Follow-up every two weeks

Every 14 days is a common interval in nutrition. What matters is that the next visit is recorded before the client leaves, and the system shows who is due.

## 4. The late list

Every week: whose date passed without a booking? A short message, encouraging rather than blaming:

> Hi Dina 🌿 You have 3 follow-ups left in your package and you're down 4 kg so far. When shall we book the next one?

## 5. Chronic conditions and allergies

Diabetes, blood pressure, thyroid and food allergies must be in front of the dietitian every visit, as part of the medical record rather than a separate sheet.

## In KeClinic

Pick [nutrition](/en/specialties/nutrition) and you get nutrition consultation and weight follow-up services, plus two [CRM](/en/features/crm) rules: the first follow-up after the consultation and a weight follow-up every 14 days. [Packages](/en/features/packages) count down automatically each visit, and weight is recorded in vitals on the [medical record](/en/features/medical).`,
    faq: [
      { q: "Can clients see what's left in their package?", a: "Yes, in the patient portal, and reception sees it on their file." },
      { q: "Can follow-ups be online?", a: "Online booking works today. Online consultations with a Google Meet link at booking are among the integrations coming soon." },
    ],
  },
};
