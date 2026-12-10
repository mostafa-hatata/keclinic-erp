import type { Post } from "../types";

export const post: Post = {
  slug: "clinic-tracking-whatsapp-ads",
  category: "ad-tracking",
  partner: "kepixel",
  date: "2026-12-10",
  ar: {
    title: "إعلانات «ابعت رسالة واتساب» للعيادات: إزاي تقيس الحجز مش الرسالة",
    description: "إعلانات Click to WhatsApp بتجيب رسايل كتير للعيادات بس صعب تعرف مين حجز. إزاي تسجل الحملة على المحادثة، وتربطها بالحجز والفاتورة، وترجّع النتيجة لميتا.",
    body: `أغلب عيادات مصر والسعودية بتعمل إعلانات هدفها "رسايل واتساب"، لأن المريض بيحب يسأل الأول. المشكلة إن الرحلة بتتقطع: ميتا شايفة الرسالة، والاستقبال شايف المريض، ومحدش بيوصّل الاتنين.

## ٣ نقط بتضيع فيها البيانات

1. **أول رسالة**: الرسالة جت من أنهي إعلان؟ ميتا بتبعت بيانات الإعلان مع أول رسالة في الـ API الرسمي، بس لو الرد من موبايل عادي البيانات دي بتضيع.
2. **الحجز**: الاستقبال بيحجز في الكالندر، ومش بيكتب إن المريض جه من حملة البوتوكس.
3. **الدفع**: الفاتورة في نظام، والحملة في نظام تاني.

## الحل خطوة بخطوة

### ١. خلي الرسالة الأولى تقول الحملة
اكتب رسالة مبدئية مختلفة لكل إعلان، زي: "عايز أعرف عن عرض الليزر". كده حتى لو البيانات ضاعت، الاستقبال يعرف الحملة من الكلام.

### ٢. سجّل كل محادثة كـ ليد بمصدرها
المحادثة الجديدة = ليد في نظام العيادة: المصدر (إعلان واتساب) والحملة.

### ٣. الليد يتحول لمريض وفاتورة
لما الليد يحجز ويدفع، الإيراد يتحسب للحملة.

### ٤. رجّع النتيجة لميتا
ابعت "حجز" و"شراء" بقيمته لميتا من السيرفر، عشان الإعلان يتعلم يجيب ناس بتحجز مش بتسأل وبس. شوف [Conversions API للعيادات](/blog/meta-conversions-api-clinics).

## إيه اللي تقيسه كل أسبوع

| المقياس | ليه |
|---|---|
| تكلفة المحادثة | سعر السؤال |
| نسبة المحادثات اللي حجزت | جودة الإعلان والرد |
| نسبة الحضور | جدية الناس |
| تكلفة المريض اللي دفع | الرقم اللي تقرر عليه |

## العيلة كلها بتشتغل مع بعض هنا

- [KeChat](https://kechat.online) بيستقبل المحادثة على رقمك ويحجز.
- [KePixel](https://kepixel.online) بيبعت النتيجة لمنصات الإعلان من السيرفر.
- [كي كلينك](/features/crm) بيسجل الليد والحجز والفاتورة ويحسب عائد كل حملة.

التكاملات بين التلاتة [بتتبني دلوقتي](/features/integrations). لحد ما تخلص، سجّل الحملة يدوي على الليد في كي كلينك، وهتلاقي العائد في تقرير الحملات.`,
    faq: [
      { q: "إعلانات الرسايل أحسن ولا إعلانات الحجز من الموقع؟", a: "الاتنين بيشتغلوا. الرسايل أسهل للمريض، والحجز المباشر أسهل في القياس. المهم تقيس الاتنين لحد تكلفة المريض اللي دفع." },
      { q: "لو الاستقبال بيرد من موبايل عادي، أعرف الحملة إزاي؟", a: "اكتب رسالة مبدئية مختلفة لكل إعلان، والاستقبال يسجل الحملة على الليد من أول رسالة." },
    ],
  },
  en: {
    title: "Click-to-WhatsApp ads for clinics: measure bookings, not messages",
    description: "Click-to-WhatsApp ads bring clinics many messages but it's hard to tell who booked. How to tag the campaign on the chat, tie it to the booking and invoice, and send the result back to Meta.",
    body: `Most clinics in Egypt and Saudi Arabia run ads optimised for "WhatsApp messages", because patients like to ask first. The problem is that the journey breaks: Meta sees the message, reception sees the patient, and nobody connects the two.

## 3 points where data gets lost

1. **The first message**: which ad did it come from? Meta passes ad data with the first message on the official API, but if replies come from an ordinary phone, that data is lost.
2. **The booking**: reception books in the calendar and doesn't note that the patient came from the Botox campaign.
3. **The payment**: the invoice is in one system, the campaign in another.

## The fix, step by step

### 1. Make the first message name the campaign
Use a different pre-filled message for each ad, such as "I'd like to know about the laser offer". Even if the data is lost, reception can tell the campaign from the words.

### 2. Record every conversation as a lead with its source
A new conversation = a lead in the clinic system: source (WhatsApp ad) and campaign.

### 3. The lead becomes a patient and an invoice
When the lead books and pays, the revenue counts towards the campaign.

### 4. Send the result back to Meta
Send "booking" and "purchase" with its value to Meta from the server, so the ad learns to bring people who book, not just ask. See [Conversions API for clinics](/en/blog/meta-conversions-api-clinics).

## What to measure every week

| Metric | Why |
|---|---|
| Cost per conversation | The price of a question |
| Conversations that booked | Ad and reply quality |
| Attendance rate | How serious people are |
| Cost per paying patient | The number to decide on |

## The whole family works together here

- [KeChat](https://kechat.online) receives the conversation on your number and books.
- [KePixel](https://kepixel.online) sends the result to ad platforms from the server.
- [KeClinic](/en/features/crm) records the lead, booking and invoice and works out each campaign's return.

The integrations between the three are [being built now](/en/features/integrations). Until they're done, tag the campaign on the lead in KeClinic by hand and you'll see the return in the campaigns report.`,
    faq: [
      { q: "Message ads or website booking ads?", a: "Both work. Messages are easier for patients; direct booking is easier to measure. Measure both down to the cost per paying patient." },
      { q: "If reception replies from an ordinary phone, how do I know the campaign?", a: "Use a different pre-filled message per ad, and have reception tag the campaign on the lead from the first message." },
    ],
  },
};
