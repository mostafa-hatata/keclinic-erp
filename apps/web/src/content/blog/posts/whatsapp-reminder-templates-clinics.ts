import type { Post } from "../types";

export const post: Post = {
  slug: "whatsapp-reminder-templates-clinics",
  category: "whatsapp",
  partner: "kechat",
  date: "2026-12-10",
  ar: {
    title: "١٠ رسايل واتساب جاهزة للعيادات: تأكيد، تذكير، متابعة وطلب تقييم",
    description: "نماذج رسايل واتساب جاهزة للعيادات بالعامية المصرية والسعودية: تأكيد الحجز، تذكير قبلها بيوم وبساعتين، تعليمات قبل الجلسة، اطمئنان بعد الإجراء وطلب تقييم.",
    body: `الرسالة الكويسة قصيرة، فيها اسم المريض واسم الدكتور، وفيها خطوة واحدة واضحة. دي ١٠ رسايل تقدر تنسخها وتعدلها. لو بتستخدم الـ API الرسمي، الرسايل اللي بتبدأها العيادة لازم تكون **قوالب (templates) متوافق عليها من ميتا**، فخليها عامة ومن غير وعود طبية.

## تأكيد الحجز

**١. تأكيد فوري**
> أهلاً {الاسم} 👋 حجزك اتأكد مع {الدكتور} يوم {اليوم} الساعة {الوقت}. العنوان: {اللينك}. لو حابب تغيّر الميعاد رد بكلمة "تغيير".

**٢. تأكيد بعربون**
> أهلاً {الاسم}، ميعادك يوم {اليوم} الساعة {الوقت} اتحجز مبدئياً. لتأكيده، العربون {المبلغ} بيتخصم من الفاتورة. وبيرجع لو الإلغاء قبلها بـ٢٤ ساعة.

## التذكير

**٣. قبلها بيوم**
> تذكير: ميعادك بكرة {الوقت} مع {الدكتور}. هتيجي؟ رد ١ للتأكيد أو ٢ لتغيير الميعاد.

**٤. قبلها بساعتين**
> مستنيينك النهارده الساعة {الوقت} 🌿 العنوان: {اللينك}.

**٥. تعليمات قبل الجلسة (ليزر)**
> قبل جلسة الليزر بكرة: ياريت المنطقة تكون محلوقة من يوم، ومن غير كريمات أو ديودورانت. لو عندك أي سؤال ابعتلنا.

## بعد الزيارة

**٦. اطمئنان بعد إجراء**
> أهلاً {الاسم}، {الدكتور} حابب يطمن عليكي بعد جلسة امبارح. كله تمام؟ لو فيه أي حاجة مضايقاكي ابعتيلنا هنا.

**٧. طلب تقييم**
> شكراً لزيارتك يا {الاسم} 🙏 رأيك بيفرق معانا جداً. ممكن تقيّمنا هنا؟ {لينك التقييم}

**٨. الجلسة الجاية في الباكدج**
> فاضلك {العدد} جلسات في الباكدج. الجلسة الجاية المفروض تكون الأسبوع ده عشان النتيجة. نحجزلك؟

## الرجوع والمتابعة

**٩. ميعاد الرجوع جه**
> أهلاً {الاسم}، بقالك {المدة} من آخر {الخدمة}. عندنا مواعيد الأسبوع ده مع {الدكتور}. تحب نحجزلك؟

**١٠. ميعاد فاضي اتفتح (قائمة الانتظار)**
> خبر حلو! اتفتح ميعاد النهارده الساعة {الوقت} مع {الدكتور}. أول واحد يرد بياخده 😊

## قواعد مهمة

- ابعت بس للي إداك رقمه ووافق يستقبل رسايل. شوف [إزاي تبني قايمة بموافقة](/blog/whatsapp-broadcast-patients-consent).
- متكتبش تفاصيل طبية حساسة في رسالة ممكن حد تاني يشوفها على الموبايل.
- رسالة واحدة في كل مرحلة. الإزعاج بيخلي الناس تبلّك.

## تبعتهم أوتوماتيك إزاي؟

[KeChat](https://kechat.online) بيدعم القوالب والفلوز والتذكيرات على رقمك. ولما يكتمل تكامله مع كي كلينك، الرسايل دي هتطلع لوحدها من [المواعيد](/features#calendar) و[قواعد الرجوع](/features#crm) من غير ما الاستقبال يكتب حاجة.`,
    faq: [
      { q: "لازم القوالب تتوافق من ميتا؟", a: "على الـ API الرسمي، الرسايل اللي العيادة بتبدأها برا نافذة الـ٢٤ ساعة لازم تكون قوالب متوافق عليها. الردود جوه المحادثة المفتوحة مش محتاجة." },
      { q: "أكتب السعر في رسالة التذكير؟", a: "مش ضروري. خلي التذكير بسيط: الوقت والدكتور والعنوان وخطوة التأكيد." },
    ],
  },
  en: {
    title: "10 ready-made WhatsApp messages for clinics: confirmations, reminders, follow-up and reviews",
    description: "Ready WhatsApp message templates for clinics: booking confirmation, day-before and two-hour reminders, pre-session instructions, aftercare check-ins and review requests.",
    body: `A good message is short, uses the patient's and doctor's names, and has one clear next step. Here are 10 messages to copy and adapt. If you use the official API, messages the clinic starts must be **templates approved by Meta**, so keep them general and free of medical promises.

## Booking confirmation

**1. Instant confirmation**
> Hi {name} 👋 Your booking with {doctor} on {day} at {time} is confirmed. Address: {link}. To change it, reply "change".

**2. Confirmation with a deposit**
> Hi {name}, your appointment on {day} at {time} is provisionally booked. To confirm, the {amount} deposit is deducted from your invoice and refunded if you cancel 24 hours ahead.

## Reminders

**3. The day before**
> Reminder: your appointment is tomorrow at {time} with {doctor}. Reply 1 to confirm or 2 to reschedule.

**4. Two hours before**
> See you today at {time} 🌿 Address: {link}.

**5. Pre-session instructions (laser)**
> Before tomorrow's laser session: please shave the area a day before and skip creams and deodorant. Any questions, message us here.

## After the visit

**6. Aftercare check-in**
> Hi {name}, {doctor} wanted to check how you're feeling after yesterday's session. All good? If anything bothers you, message us here.

**7. Review request**
> Thanks for visiting, {name} 🙏 Your opinion means a lot. Could you rate us here? {review link}

**8. Next package session**
> You have {count} sessions left in your package. The next one is due this week for the best result. Shall we book it?

## Recalls

**9. Due back**
> Hi {name}, it's been {period} since your last {service}. We have slots this week with {doctor}. Shall we book you in?

**10. A slot opened (waitlist)**
> Good news! A slot opened today at {time} with {doctor}. First to reply gets it 😊

## Ground rules

- Only message people who gave you their number and agreed to receive messages. See [how to build an opt-in list](/en/blog/whatsapp-broadcast-patients-consent).
- Don't put sensitive medical details in a message someone else might see on the phone.
- One message per stage. Spam gets you blocked.

## Sending them automatically

[KeChat](https://kechat.online) supports templates, flows and reminders on your own number. Once its KeClinic integration is complete, these messages will go out on their own from [appointments](/en/features#calendar) and [recall rules](/en/features#crm) without reception typing anything.`,
    faq: [
      { q: "Do templates need Meta's approval?", a: "On the official API, messages the clinic starts outside the 24-hour window must be approved templates. Replies inside an open conversation don't." },
      { q: "Should reminders include the price?", a: "Not necessary. Keep reminders simple: time, doctor, address and the confirm step." },
    ],
  },
};
