import type { Post } from "../types";

export const post: Post = {
  slug: "clinic-inventory-expiry",
  category: "clinic-management",
  date: "2026-12-10",
  ar: {
    title: "مخزون العيادة: إزاي متخسرش فلوس في خامات خلصت أو صلاحيتها عدّت",
    description: "دليل عملي لمخزون العيادات: حد أدنى لكل صنف، باتشات بتاريخ صلاحية، صرف الأقرب انتهاءً أولاً (FEFO)، ربط الخامات بالخدمات، وجرد شهري سريع.",
    body: `الجل خلص في نص جلسة ليزر. علبة بوتوكس صلاحيتها عدّت في التلاجة. حشو مطلوب ومش موجود والمريض على الكرسي. كل دي فلوس وسمعة بتضيع، والحل مش محتاج محاسب مخازن، محتاج ٥ قواعد.

## ١. حد أدنى لكل صنف

لكل صنف رقم لو المخزون نزل تحته تطلب فوراً. احسبه كده: **استهلاك الأسبوع × عدد أسابيع التوريد + احتياطي بسيط**. لو بتستهلك ٣ عبوات جل في الأسبوع والمورد بياخد أسبوع، الحد الأدنى ٤-٥.

## ٢. باتشات بتاريخ صلاحية

الأصناف الطبية بتيجي على باتشات، وكل باتش ليه رقم وتاريخ انتهاء. سجّل الاتنين وقت الاستلام. ده مهم كمان طبياً: لو حصلت مشكلة مع منتج، تعرف أنهي مرضى خدوا من نفس الباتش.

## ٣. اصرف الأقرب انتهاءً أولاً (FEFO)

مش "الأقدم أولاً"، لكن **الأقرب في الصلاحية أولاً**. ممكن تستلم باتش جديد صلاحيته أقصر من القديم. النظام الصح بيختار الباتش تلقائياً.

## ٤. اربط الخامات بالخدمات

كل خدمة ليها "وصفة": جلسة ليزر جسم كامل = جل + كريم بعد الجلسة. تنظيف أسنان = معجون تلميع + فرشة. لما الزيارة تخلص، الخامات تتخصم لوحدها. كده المخزون في النظام يفضل قريب من الحقيقة من غير ما حد يكتب.

## ٥. مخزن لكل تخصص

لو العيادة فيها أسنان وتجميل، خلي لكل تخصص مخزن: خامات الأسنان متتخلطش ببوتوكس التجميل. ده بيسهل الجرد وبيوضح تكلفة كل قسم.

## الجرد الشهري في ٣٠ دقيقة

1. اطبع قائمة الأصناف بالكميات اللي في النظام.
2. عدّ الأصناف الغالية بس (حقن، فيلر، زراعات) كل شهر، والباقي كل ٣ شهور.
3. أي فرق كبير: راجع حركة الصنف، غالباً خدمة مش مربوطة بخامتها.

## في كي كلينك

[مخزون كي كلينك](/features#inventory) فيه مخزن لكل تخصص، باتشات بتاريخ صلاحية، صرف الأقرب انتهاءً أولاً، تنبيه للنواقص والصلاحية، وأوامر شراء واستلام من الموردين. والخامات بتتخصم مع كل جلسة. اقرأ كمان: [حساب صافي الربح](/blog/clinic-net-profit-calculation).`,
    faq: [
      { q: "إيه الفرق بين FIFO وFEFO؟", a: "FIFO بيصرف الأقدم استلاماً، وFEFO بيصرف الأقرب في تاريخ الانتهاء. في الخامات الطبية FEFO أدق لأن الباتش الأحدث ممكن يكون صلاحيته أقصر." },
      { q: "لازم أسجل رقم الباتش؟", a: "يفضل جداً، خصوصاً للحقن والفيلر، عشان لو حصلت مشكلة في منتج تعرف أنهي مرضى خدوا منه." },
    ],
  },
  en: {
    title: "Clinic inventory: stop losing money on stock-outs and expired consumables",
    description: "A practical guide to clinic stock: a minimum per item, batches with expiry dates, first-expiry-first-out (FEFO), linking consumables to services, and a quick monthly count.",
    body: `The gel ran out mid-laser session. A vial of Botox expired in the fridge. A filling material is missing while the patient is in the chair. Each one costs money and reputation, and the fix doesn't need a warehouse accountant, just five rules.

## 1. A minimum for every item

Each item gets a number: when stock drops below it, reorder. Work it out as **weekly use × weeks to deliver + a small buffer**. If you use 3 tubs of gel a week and the supplier takes a week, the minimum is 4-5.

## 2. Batches with expiry dates

Medical products come in batches, each with a number and an expiry date. Record both on receipt. It also matters clinically: if there's a problem with a product, you know which patients received that batch.

## 3. First expiry, first out (FEFO)

Not "oldest first" but **closest to expiry first**. A new delivery can expire sooner than the old one. The right system picks the batch for you.

## 4. Link consumables to services

Every service gets a "recipe": full-body laser = gel + aftercare cream. Dental cleaning = polishing paste + brush. When the visit is completed, consumables are deducted automatically, so the system stays close to reality without anyone typing.

## 5. One store per specialty

If the clinic does dental and aesthetics, give each its own store: dental materials don't mix with Botox. It makes counting easier and shows the cost of each department.

## A monthly count in 30 minutes

1. Print the item list with the quantities in the system.
2. Count expensive items (injectables, filler, implants) monthly, the rest every 3 months.
3. Any large difference: check the item's movements; usually a service isn't linked to its consumable.

## In KeClinic

[KeClinic stock](/en/features#inventory) has a store per specialty, batches with expiry dates, first-expiry-first-out, low-stock and expiry alerts, and purchase orders and receipts from suppliers. Consumables are deducted with every session. Read next: [calculating net profit](/en/blog/clinic-net-profit-calculation).`,
    faq: [
      { q: "What's the difference between FIFO and FEFO?", a: "FIFO uses the oldest received first; FEFO uses the one closest to expiry first. For medical consumables FEFO is more accurate, because a newer batch may expire sooner." },
      { q: "Do I need to record batch numbers?", a: "It's strongly recommended, especially for injectables and fillers, so that if a product has a problem you know which patients received it." },
    ],
  },
};
