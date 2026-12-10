import type { Post } from "../types";

export const post: Post = {
  slug: "clinic-net-profit-calculation",
  category: "clinic-management",
  date: "2026-12-10",
  ar: {
    title: "إزاي تحسب صافي ربح عيادتك الحقيقي كل شهر",
    description: "الإيراد مش ربح. طريقة بسيطة لحساب صافي ربح العيادة: الإيراد المحصّل، تكلفة الخامات، العمولات، المصروفات الثابتة، والباكدجات المدفوعة اللي لسه متاخدتش.",
    body: `أصحاب عيادات كتير بيعرفوا "دخل كام" بس مش عارفين "كسبوا كام". العيادة ممكن تكون مليانة مرضى وفي الآخر صافي الربح ضعيف، لأن العمولات والخامات والإيجار بياكلوا الفرق. الحسبة دي بتاخد ساعة في الشهر وبتغير قراراتك.

## المعادلة

**صافي الربح = الإيراد المحصّل − تكلفة الخامات − عمولات الدكاترة − المصروفات التشغيلية − المصروفات الثابتة**

| البند | مثال شهري (ج.م) |
|---|---|
| الإيراد المحصّل | ٢٤٠٬٠٠٠ |
| خامات (بوتوكس، فيلر، جل، حشوات) | −٤٢٬٠٠٠ |
| عمولات الدكاترة | −٦٠٬٠٠٠ |
| رواتب الفريق | −٣٥٬٠٠٠ |
| إيجار وكهربا وإنترنت | −٢٢٬٠٠٠ |
| إعلانات | −١٥٬٠٠٠ |
| **صافي الربح** | **٦٦٬٠٠٠** |

## ٤ حاجات بتلخبط الحسبة

### ١. المحصّل غير المفوتر
فاتورة بـ٥٠٠٠ والمريض دفع ٣٠٠٠: الإيراد المحصّل ٣٠٠٠ بس. الـ٢٠٠٠ دين على المريض، تابعه لوحده.

### ٢. الباكدجات
مريضة دفعت ٦ جلسات ليزر مقدماً وأخدت ٢. الفلوس في الدرج، بس عليك ٤ جلسات لسه هتصرف عليهم جل ووقت جهاز. اعرف دايماً قيمة **الجلسات المدفوعة اللي لسه متاخدتش**.

### ٣. الخامات اللي بتتصرف من غير ما تتسجل
لو الخامات مش مربوطة بالخدمة، مش هتعرف تكلفة الجلسة الحقيقية. اربط كل خدمة بالخامات اللي بتستهلكها.

### ٤. المصروفات الصغيرة
ضيافة، مواصلات، صيانة بسيطة. لوحدها صغيرة، بس في الشهر ممكن توصل لآلاف.

## اسأل الأسئلة دي كل شهر

- أنهي **خدمة** بتكسب بعد الخامات والعمولة؟ (ساعات خدمة رخيصة وسريعة بتكسب أكتر من خدمة غالية).
- أنهي **دكتور** بيدخّل أكتر، وبعد العمولة؟
- أنهي **مصدر** بيجيب مرضى بيدفعوا؟ إنستجرام ولا جوجل ولا الترشيح؟
- المصروفات زادت ليه عن الشهر اللي فات؟

## في كي كلينك

[التقارير](/features#reports) بتطلعلك الإيراد حسب الدكتور والخدمة والمصدر، والمصروفات وصافي الربح، والتحصيل حسب طريقة الدفع. و[المخزون](/features#inventory) بيخصم الخامات من كل جلسة، و[العمولات](/features#team) بتتحسب لوحدها. اقرأ كمان: [قفل الخزنة اليومي](/blog/clinic-daily-cash-closing) و[نظام عمولات الدكاترة](/blog/doctor-commission-models).`,
    faq: [
      { q: "أحسب الإيراد بالفواتير ولا بالمحصّل؟", a: "للربح الفعلي استخدم المحصّل. الفواتير مهمة عشان تعرف الديون، بس الفلوس اللي لسه مدخلتش مش ربح." },
      { q: "إيه نسبة الربح الكويسة للعيادة؟", a: "بتختلف كتير حسب التخصص والإيجار ونظام العمولات. الأهم تقارن نفسك بنفسك كل شهر وتعرف أنهي خدمة ودكتور ومصدر بيرفعوا الربح." },
    ],
  },
  en: {
    title: "How to calculate your clinic's real net profit every month",
    description: "Revenue isn't profit. A simple way to work out clinic net profit: cash collected, consumables, doctor commissions, running and fixed costs, and prepaid sessions not yet used.",
    body: `Many clinic owners know how much came in but not how much they made. A clinic can be full of patients and still have a weak net profit, because commissions, consumables and rent eat the difference. This calculation takes an hour a month and changes your decisions.

## The formula

**Net profit = cash collected − consumables − doctor commissions − running costs − fixed costs**

| Line | Monthly example (EGP) |
|---|---|
| Cash collected | 240,000 |
| Consumables (Botox, filler, gel, fillings) | −42,000 |
| Doctor commissions | −60,000 |
| Team salaries | −35,000 |
| Rent, power and internet | −22,000 |
| Ads | −15,000 |
| **Net profit** | **66,000** |

## 4 things that distort the numbers

### 1. Invoiced but not collected
An invoice of 5,000 with 3,000 paid means 3,000 collected. The 2,000 is a patient balance; track it separately.

### 2. Packages
A patient prepaid 6 laser sessions and has taken 2. The money is in the drawer, but you still owe 4 sessions of gel and device time. Always know the value of **prepaid sessions not yet taken**.

### 3. Consumables used without being recorded
If consumables aren't linked to services you'll never know the real cost of a session. Link every service to what it uses.

### 4. Small expenses
Hospitality, transport, small repairs. Small on their own, thousands over a month.

## Ask these questions every month

- Which **service** earns after consumables and commission? (A cheap, quick service can earn more than an expensive one.)
- Which **doctor** brings in the most, and after commission?
- Which **source** brings paying patients: Instagram, Google or referrals?
- Why did costs rise compared to last month?

## In KeClinic

[Reports](/en/features#reports) show revenue by doctor, service and source, expenses and net profit, and collections by payment method. [Stock](/en/features#inventory) deducts consumables from every session, and [commissions](/en/features#team) are calculated for you. Read next: [daily cash closing](/en/blog/clinic-daily-cash-closing) and [doctor commission models](/en/blog/doctor-commission-models).`,
    faq: [
      { q: "Should I count revenue by invoices or by cash collected?", a: "Use cash collected for real profit. Invoices tell you what patients owe, but money that hasn't arrived isn't profit." },
      { q: "What's a good profit margin for a clinic?", a: "It varies a lot with specialty, rent and commission model. Compare yourself month to month and learn which services, doctors and sources lift profit." },
    ],
  },
};
