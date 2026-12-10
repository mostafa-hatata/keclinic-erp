import type { Post } from "../types";

export const post: Post = {
  slug: "clinic-shared-inbox",
  category: "whatsapp",
  partner: "kechat",
  date: "2026-12-10",
  ar: {
    title: "صندوق رسايل واحد للعيادة: واتساب وإنستجرام وماسنجر من غير ما رسالة تضيع",
    description: "رسايل العيادة متفرقة بين موبايل الاستقبال وإنستجرام والفيسبوك؟ إزاي تجمعها في صندوق واحد للفريق، بتوزيع وتاجات وردود جاهزة ووقت رد واضح.",
    body: `المريض بعت على إنستجرام، وبعدين على واتساب، وبعدين علّق على البوست. تلات أماكن، تلات ناس ممكن يردوا، أو ولا حد. والمشكلة الأكبر: الموبايل اللي عليه واتساب العيادة مع موظفة، ولو غابت، الرسايل كلها واقفة.

## ليه صندوق واحد؟

- **مفيش رسالة تضيع**: كل الرسايل من كل القنوات في مكان واحد.
- **أكتر من حد يرد**: الاستقبال والكول سنتر وصاحب العيادة على نفس الصندوق، من أكتر من جهاز.
- **كل محادثة ليها صاحب**: تتوزع على موظف، والباقيين عارفين إنها متاخدة.
- **التاريخ محفوظ**: لو الموظف اتغير، المحادثات فاضلة.

## نظّم الصندوق بـ ٤ حاجات

### ١. تاجات
"استفسار سعر"، "حجز"، "شكوى"، "بعد الإجراء". التاجات بتوريك الناس بتسأل عن إيه أكتر.

### ٢. ردود جاهزة
الأسعار التقريبية، العنوان، مواعيد العمل، تعليمات قبل الجلسة. بس عدّل الرد لكل مريض، متبعتش نص محفوظ زي ما هو.

### ٣. رد آلي برا مواعيد العمل
"أهلاً، العيادة مقفولة دلوقتي. تقدر تحجز من هنا: {لينك الحجز} وهنرد عليك أول ما نفتح."

### ٤. وقت رد مستهدف
حط هدف: أول رد خلال ١٥ دقيقة في مواعيد العمل. وقيسه. الاستفسار اللي بيترد عليه بسرعة احتمال يتحول لحجز أعلى بكتير.

## من الرسالة للمريض

الصندوق لوحده مش كفاية: لازم الاستفسار يتحول لـ**ليد** في نظام العيادة، تعرف جه منين، واتكلم معاه مين، وحجز ولا لأ. كده تعرف أنهي قناة بتجيب مرضى بجد.

## KeChat + كي كلينك

[KeChat](https://kechat.online) بيجمع واتساب وإنستجرام وماسنجر وتيليجرام في صندوق واحد للفريق، بتوزيع وتاجات وردود جاهزة وذكاء اصطناعي بيرد ويحجز. وفي كي كلينك [الليدز](/features#crm) بتتسجل بمصدرها لحد ما تبقى مرضى. لما التكامل يكتمل، أي رقم جديد بيكلم العيادة هيتسجل ليد في كي كلينك لوحده ([قريباً](/features#integrations)).`,
    faq: [
      { q: "ينفع أكتر من موظف يرد على نفس رقم الواتساب؟", a: "أيوه، مع أدوات الصندوق المشترك زي KeChat الفريق كله يرد من أكتر من جهاز على نفس الرقم." },
      { q: "أرد على الأسعار في الشات ولا أطلب المريض يتصل؟", a: "رد بسعر تقريبي أو نطاق، ومعاه خطوة حجز واضحة. طلب الاتصال بيخسرك ناس كتير بتفضل الكتابة." },
    ],
  },
  en: {
    title: "One inbox for the clinic: WhatsApp, Instagram and Messenger without losing a message",
    description: "Clinic messages scattered across the reception phone, Instagram and Facebook? How to bring them into one team inbox with assignment, tags, saved replies and a response-time goal.",
    body: `A patient messaged on Instagram, then on WhatsApp, then commented on a post. Three places, three people who might reply, or nobody. Worse, the phone with the clinic's WhatsApp sits with one receptionist; if she's off, every message waits.

## Why one inbox?

- **No message gets lost**: every channel in one place.
- **Several people can reply**: reception, call centre and owner on the same inbox, from several devices.
- **Every conversation has an owner**: it's assigned, and everyone else can see it's taken.
- **History stays**: if staff change, the conversations remain.

## Organise it with 4 things

### 1. Tags
"Price question", "booking", "complaint", "aftercare". Tags show what people ask about most.

### 2. Saved replies
Guide prices, the address, opening hours, pre-session instructions. But personalise each reply; don't paste the same text as-is.

### 3. An out-of-hours auto-reply
"Hi, the clinic is closed right now. You can book here: {booking link} and we'll reply as soon as we open."

### 4. A response-time goal
Set a target: first reply within 15 minutes during opening hours, and measure it. Enquiries answered quickly are far more likely to become bookings.

## From message to patient

The inbox alone isn't enough: each enquiry should become a **lead** in the clinic system, with where it came from, who spoke to them and whether they booked. That's how you learn which channel brings real patients.

## KeChat + KeClinic

[KeChat](https://kechat.online) brings WhatsApp, Instagram, Messenger and Telegram into one team inbox with assignment, tags, saved replies and an AI agent that answers and books. In KeClinic, [leads](/en/features#crm) are recorded with their source until they become patients. Once the integration is complete, any new number that messages the clinic will become a lead in KeClinic automatically ([soon](/en/features#integrations)).`,
    faq: [
      { q: "Can several staff reply on the same WhatsApp number?", a: "Yes. With a shared inbox tool such as KeChat the whole team replies on the same number from several devices." },
      { q: "Should I give prices in chat or ask patients to call?", a: "Give a guide price or a range with a clear booking step. Asking people to call loses many who prefer to type." },
    ],
  },
};
