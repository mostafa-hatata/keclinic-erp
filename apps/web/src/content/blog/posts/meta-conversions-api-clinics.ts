import type { Post } from "../types";

export const post: Post = {
  slug: "meta-conversions-api-clinics",
  category: "ad-tracking",
  partner: "kepixel",
  date: "2026-12-10",
  ar: {
    title: "Conversions API للعيادات: إزاي تخلي ميتا تتعلم من الحجوزات مش من الرسايل",
    description: "ليه إعلانات العيادات بتجيب رسايل كتير وحجوزات قليلة، وإزاي التتبع من السيرفر (Conversions API) بيبعت الحجز والزيارة لميتا عشان تلاقيلك مرضى أكتر، مع احترام خصوصية المرضى.",
    body: `إعلانات ميتا بتتعلم من اللي بتقولها عليه "نجاح". لو كل اللي ميتا تعرفه إن فيه رسالة اتبعتت، هتجيبلك ناس بتحب تبعت رسايل. لكن لو عرفت إن الشخص ده **حجز وحضر ودفع**، هتدور على ناس شبهه. ده كل الفرق.

## البكسل لوحده مش كفاية

البكسل (Pixel) كود في المتصفح. مشكلته:
- متصفحات وإضافات كتير بتمنعه.
- الحجز بيحصل غالباً برا الموقع: على واتساب أو في التليفون أو في الاستقبال.
- الحضور والدفع بيحصلوا في العيادة، والبكسل عمره ما هيشوفهم.

## Conversions API بتحل ده إزاي؟

الـ **Conversions API** (أو التتبع من السيرفر) معناها إن نظامك يبعت الحدث لميتا مباشرة من السيرفر: "الشخص اللي جه من الإعلان ده حجز"، وبعدين "حضر"، و"دفع بقيمة كذا". ميتا بتطابق الحدث مع الشخص اللي شاف الإعلان من بيانات **متشفرة** (hashed) زي الموبايل أو الإيميل.

## أحداث منطقية للعيادة

| الحدث | إمتى |
|---|---|
| Lead | أول استفسار من الإعلان |
| Schedule | حجز ميعاد |
| حضور (حدث مخصص) | المريض وصل العيادة |
| Purchase | فاتورة اتدفعت بقيمتها |

## خصوصية المرضى أولاً

ده أهم جزء في المجال الطبي:
- **متبعتش أي معلومة طبية**: لا اسم الخدمة الحساسة ولا التشخيص. ابعت نوع الحدث والقيمة بس.
- البيانات اللي بتعرّف الشخص (موبايل، إيميل) بتتبعت **متشفرة** بس.
- وضّح في سياسة الخصوصية إنك بتقيس الإعلانات، وخد الموافقات المطلوبة.
- ميتا نفسها عندها قيود على بيانات الصحة، فالأحداث لازم تكون عامة.

## من غير ما تكتب كود

[KePixel](https://kepixel.online) بيعمل التتبع من السيرفر لميتا وجوجل وتيك توك وسناب، وبيظبط إزالة التكرار بين البكسل والسيرفر وجودة المطابقة. ولما تكامله مع كي كلينك يخلص ([بيتبني دلوقتي](/features/integrations))، الحجز والزيارة والفاتورة هيتبعتوا أوتوماتيك من [CRM كي كلينك](/features/crm) من غير أي بيانات طبية.

اقرأ كمان: [إعلاناتك جابت كام مريض بجد؟](/blog/clinic-ad-roi-per-patient)`,
    faq: [
      { q: "هل ده بيبعت بيانات المرضى الطبية لميتا؟", a: "لازم لأ. الصح إنك تبعت نوع الحدث (حجز، حضور، دفع) وقيمته، ومعرّف متشفر للشخص، من غير أي تشخيص أو خدمة حساسة." },
      { q: "محتاج مبرمج؟", a: "مع أدوات زي KePixel مش لازم. وفي التكامل مع كي كلينك، الأحداث بتطلع من النظام نفسه." },
    ],
  },
  en: {
    title: "Conversions API for clinics: make Meta learn from bookings, not messages",
    description: "Why clinic ads bring lots of messages and few bookings, and how server-side tracking (Conversions API) sends bookings and visits to Meta so it finds more real patients, while protecting privacy.",
    body: `Meta's ads learn from whatever you call "success". If all Meta knows is that a message was sent, it will find people who like sending messages. If it learns that this person **booked, attended and paid**, it looks for people like them. That's the whole difference.

## The pixel alone isn't enough

The pixel is code in the browser. Its problems:
- Many browsers and extensions block it.
- Bookings often happen off the website: on WhatsApp, by phone or at reception.
- Attendance and payment happen in the clinic, where the pixel never sees them.

## How the Conversions API solves it

The **Conversions API** (server-side tracking) means your system sends the event to Meta directly from the server: "the person from this ad booked", then "attended", then "paid this much". Meta matches the event to the person who saw the ad using **hashed** data such as phone or email.

## Sensible events for a clinic

| Event | When |
|---|---|
| Lead | First enquiry from the ad |
| Schedule | An appointment is booked |
| Attended (custom event) | The patient arrives |
| Purchase | An invoice is paid, with its value |

## Patient privacy first

This matters most in healthcare:
- **Send no medical information**: no sensitive service names or diagnoses. Send the event type and value only.
- Identifying data (phone, email) is sent **hashed** only.
- Say in your privacy policy that you measure ads, and collect the required consent.
- Meta itself restricts health data, so events must stay generic.

## Without writing code

[KePixel](https://kepixel.online) handles server-side tracking for Meta, Google, TikTok and Snapchat, including pixel/server deduplication and match quality. Once its KeClinic integration is done ([being built now](/en/features/integrations)), bookings, visits and invoices will be sent automatically from [KeClinic's CRM](/en/features/crm) with no medical data.

Read next: [how many real patients did your ads bring?](/en/blog/clinic-ad-roi-per-patient)`,
    faq: [
      { q: "Does this send patients' medical data to Meta?", a: "It must not. Send the event type (booking, attendance, payment), its value and a hashed identifier, with no diagnosis or sensitive service." },
      { q: "Do I need a developer?", a: "Not with tools like KePixel. With the KeClinic integration, events come from the system itself." },
    ],
  },
};
