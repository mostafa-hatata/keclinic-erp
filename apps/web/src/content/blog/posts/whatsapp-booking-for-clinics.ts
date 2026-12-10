import type { Post } from "../types";

export const post: Post = {
  slug: "whatsapp-booking-for-clinics",
  category: "whatsapp",
  partner: "kechat",
  date: "2026-12-10",
  ar: {
    title: "الحجز على واتساب للعيادات: إزاي المريض يحجز من الشات من غير ما حد يرد",
    description: "أغلب مرضى مصر والسعودية بيسألوا على واتساب. إزاي تحوّل الشات لحجز حقيقي في الأوقات الفاضية بس، بتأكيد وتذكير ومتابعة، مع KeChat وكي كلينك.",
    body: `في مصر والسعودية المريض مش بيملى فورم، المريض بيبعت "السلام عليكم، بكام البوتوكس؟ وفيه مواعيد إمتى؟". لو الرد اتأخر ساعتين، غالباً حجز في مكان تاني. المشكلة إن الاستقبال مش فاضي يرد على كل رسالة وهو بيستقبل مرضى في الصالة.

## الرحلة اللي محتاجها

1. **المريض يبعت** من إعلان أو من البايو.
2. **رد فوري** بالخدمات والأسعار التقريبية وزرار "احجز".
3. **يختار الخدمة والدكتور واليوم**، ويظهرله الأوقات **الفاضية فعلاً** بس.
4. **يتأكد الحجز** ويوصله تأكيد فيه العنوان والتحضير.
5. **تذكير** قبلها بيوم وبساعتين.
6. **متابعة** بعد الزيارة وطلب تقييم.

أهم نقطة هي رقم ٣: لو البوت بيعرض أوقات من غير ما يشوف الكالندر الحقيقي، هتحجز مريضين في نفس الوقت وتتصل تعتذر.

## ليه الرقم والجهاز مهمين

فيه طريقتين للربط: **مسح QR** زي واتساب ويب على رقم العيادة الحالي، أو **الـ API الرسمي من ميتا** لرقم بيزنس رسمي. الاتنين ليهم مميزات، وشوف المقارنة عند KeChat. المهم إنك متستخدمش برامج إرسال عشوائية بتعرّض الرقم للحظر.

## رقم واحد لكل الدكاترة

عيادة فيها ٤ دكاترة مش محتاجة ٤ أرقام. رقم العيادة يستقبل، والحجز بيروح لكل دكتور حسب مواعيد شغله. ولو دكتور عنده رقم خاص، ينفع يتربط لوحده.

## KeChat + كي كلينك

[KeChat](https://kechat.online) بيدّيك صندوق واحد لواتساب وإنستجرام وماسنجر للفريق كله، مع ردود آلية وفلوز وحجز وتذكيرات على رقمك. وإحنا في كي كلينك بنجهز التكامل معاهم: الشات يسأل كي كلينك عن الأوقات الفاضية، والحجز يتسجل في الكالندر بمصدره، والتذكيرات والمتابعة تطلع أوتوماتيك. التكامل [عليه "قريباً"](/features/integrations) لحد ما يخلص. لحد ده الوقت، تقدر تبعت [لينك الحجز أونلاين](/features/booking) من كي كلينك في رد واتساب سريع.

اقرأ كمان: [رسايل تذكير جاهزة للعيادات](/blog/whatsapp-reminder-templates-clinics).`,
    faq: [
      { q: "ينفع أستخدم رقم العيادة الحالي؟", a: "أيوه، KeChat بيدعم الربط بمسح QR على الرقم الحالي، أو رقم رسمي على الـ API من ميتا." },
      { q: "البوت ممكن يحجز في وقت محجوز؟", a: "لو مربوط بالكالندر الحقيقي لأ. ده بالظبط اللي التكامل بين KeChat وكي كلينك بيعمله: الأوقات بتيجي من كي كلينك نفسه." },
      { q: "التكامل متاح إمتى؟", a: "بيتبني دلوقتي، وهيظهر في صفحة التكاملات جوه كي كلينك أول ما يبقى جاهز." },
    ],
  },
  en: {
    title: "WhatsApp booking for clinics: let patients book from the chat without anyone typing",
    description: "Most patients in Egypt and Saudi Arabia ask on WhatsApp. How to turn the chat into a real booking in free slots only, with confirmations, reminders and follow-up, with KeChat and KeClinic.",
    body: `In Egypt and Saudi Arabia patients don't fill in forms; they send "Hi, how much is Botox, and when are you free?". If the reply takes two hours, they've probably booked elsewhere. The trouble is that reception can't answer every message while greeting patients in the waiting room.

## The journey you need

1. **The patient messages** from an ad or your bio.
2. **An instant reply** with services, guide prices and a "Book" button.
3. **They pick the service, doctor and day**, and see only **genuinely free** slots.
4. **The booking is confirmed** with the address and any preparation.
5. **Reminders** the day before and two hours before.
6. **Follow-up** after the visit and a review request.

Step 3 is the one that matters: if the bot offers times without checking the real calendar, you'll book two patients at once and call to apologise.

## Why the number and connection matter

There are two ways to connect: **scan a QR code** like WhatsApp Web on the clinic's existing number, or use **Meta's official API** for an official business number. Both have their place; see KeChat's comparison. What matters is not using random bulk-sending tools that put the number at risk of a ban.

## One number for every doctor

A clinic with four doctors doesn't need four numbers. The clinic number receives, and bookings route to each doctor by their working hours. A doctor with a private number can be connected separately.

## KeChat + KeClinic

[KeChat](https://kechat.online) gives your whole team one inbox for WhatsApp, Instagram and Messenger, with auto-replies, flows, bookings and reminders on your own number. At KeClinic we're building the integration with them: the chat asks KeClinic for free slots, the booking lands in the calendar with its source, and reminders and follow-ups go out automatically. The integration is [marked "soon"](/en/features/integrations) until it's done. Meanwhile, you can send KeClinic's [online booking link](/en/features/booking) in a quick WhatsApp reply.

Read next: [ready-made reminder messages for clinics](/en/blog/whatsapp-reminder-templates-clinics).`,
    faq: [
      { q: "Can I use the clinic's current number?", a: "Yes. KeChat supports connecting the existing number by QR scan, or an official number on Meta's API." },
      { q: "Could the bot book an occupied slot?", a: "Not if it's connected to the real calendar. That's exactly what the KeChat and KeClinic integration does: free slots come from KeClinic itself." },
      { q: "When is the integration available?", a: "It's being built now and will appear on the integrations page inside KeClinic as soon as it's ready." },
    ],
  },
};
