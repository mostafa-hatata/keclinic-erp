/**
 * Integrations shown on /integrations. Mirrors apps/platform/src/lib/integrations.ts (keep in step):
 * when one ships there, flip it to "available" here and add a changelog entry.
 */
import { ruIntegrations } from "./i18n/ru/integrations";
import { deIntegrations } from "./i18n/de/integrations";

export type IntegrationStatus = "available" | "building" | "soon";
export type IntegrationCategory = "messaging" | "payments" | "marketing" | "calendar" | "invoicing" | "insurance" | "clinical" | "accounting" | "developers";

export type SiteIntegration = {
  key: string;
  name: string;
  category: IntegrationCategory;
  markets: ("EG" | "SA")[];
  status: IntegrationStatus;
  family?: boolean;
  mono: string;
  tone: string;
  site?: string;
  ar: string;
  en: string;
};

export const integrationCategories: IntegrationCategory[] = ["developers", "messaging", "marketing", "payments", "insurance", "clinical", "calendar", "accounting", "invoicing"];

const baseIntegrations: SiteIntegration[] = [
  { key: "webhooks", name: "Webhooks & API", category: "developers", markets: ["EG", "SA"], status: "available", mono: "</>", tone: "bg-zinc-900 text-white", ar: "Webhooks موقّعة لكل حجز وإلغاء ودفع وعميل محتمل لـ Zapier وMake وn8n، ومفاتيح API لموقعك يحجز من جدول الدكاترة، وسجل إرسال مع إعادة.", en: "Signed webhooks for every booking, cancellation, payment and lead for Zapier, Make and n8n, API keys so your website books from doctors' schedules, and a delivery log with resend." },
  { key: "kechat", name: "KeChat", category: "messaging", markets: ["EG", "SA"], status: "building", family: true, mono: "KC", tone: "bg-emerald-500 text-white", site: "https://kechat.online", ar: "حجز وتأكيد وتذكير ومتابعة على واتساب برقم العيادة، والمحادثات الجديدة بتدخل ليدز.", en: "WhatsApp booking, confirmations, reminders and follow-up on the clinic's number; new chats become leads." },
  { key: "kepixel", name: "KePixel", category: "marketing", markets: ["EG", "SA"], status: "building", family: true, mono: "KP", tone: "bg-indigo-600 text-white", site: "https://kepixel.online", ar: "بيبعت الحجز والزيارة والفاتورة لميتا وجوجل وتيك توك من السيرفر، من غير بيانات طبية.", en: "Sends bookings, visits and invoices to Meta, Google and TikTok server-side, with no medical data." },
  { key: "kemarq", name: "KeMarq", category: "marketing", markets: ["EG", "SA"], status: "soon", family: true, mono: "KM", tone: "bg-rose-500 text-white", site: "https://kemarq.net", ar: "فريق التسويق يشوف نتايج الحملات من كي كلينك مباشرة.", en: "Your marketing team sees campaign results from KeClinic directly." },
  { key: "paymob", name: "Paymob", category: "payments", markets: ["EG", "SA"], status: "available", mono: "PM", tone: "bg-sky-600 text-white", site: "https://paymob.com", ar: "دفع العربون والباقات والفواتير أونلاين بالكارت والمحافظ والتقسيط، والدفعة تتسجل لوحدها.", en: "Deposits, packages and invoices paid online by card, wallet or installments, recorded by themselves." },
  { key: "fawry", name: "Fawry", category: "payments", markets: ["EG"], status: "available", mono: "FW", tone: "bg-yellow-400 text-sky-900", site: "https://fawry.com", ar: "المريض ياخد كود ويدفعه في أي منفذ فوري، والدفعة تتسجل لوحدها.", en: "The patient pays a Fawry code at any outlet, and the payment records itself." },
  { key: "instapay", name: "InstaPay", category: "payments", markets: ["EG"], status: "available", mono: "IP", tone: "bg-purple-700 text-white", site: "https://www.instapay.eg", ar: "المريض يحوّل ويرفع صورة التحويل، والـ AI يراجعها وانت تأكد بضغطة.", en: "The patient transfers and uploads the screenshot; AI checks it and you confirm in one click." },
  { key: "valu", name: "valU", category: "payments", markets: ["EG"], status: "available", mono: "VU", tone: "bg-teal-600 text-white", site: "https://valu.com.eg", ar: "تقسيط الباقات والعلاجات من لينك الدفع، عن طريق Paymob.", en: "Installments for packages and treatments from the payment link, through Paymob." },
  { key: "moyasar", name: "Moyasar", category: "payments", markets: ["SA"], status: "soon", mono: "MY", tone: "bg-blue-700 text-white", site: "https://moyasar.com", ar: "مدى وفيزا وApple Pay أونلاين.", en: "mada, Visa and Apple Pay online." },
  { key: "tap", name: "Tap Payments", category: "payments", markets: ["SA"], status: "soon", mono: "TP", tone: "bg-zinc-900 text-white", site: "https://tap.company", ar: "دفع أونلاين للعيادات في السعودية.", en: "Online payments for clinics in Saudi Arabia." },
  { key: "tabby", name: "Tabby", category: "payments", markets: ["SA"], status: "available", mono: "TB", tone: "bg-emerald-300 text-zinc-900", site: "https://tabby.ai", ar: "قسّمها على ٤ دفعات من لينك الدفع، عن طريق Paymob.", en: "Split into 4 payments from the payment link, through Paymob." },
  { key: "zatca", name: "ZATCA Fatoora", category: "invoicing", markets: ["SA"], status: "soon", mono: "ZT", tone: "bg-green-700 text-white", ar: "الربط مع منصة فاتورة للمرحلة التانية.", en: "Fatoora phase 2 integration." },
  { key: "eta", name: "ETA e-Receipt", category: "invoicing", markets: ["EG"], status: "soon", mono: "ET", tone: "bg-red-700 text-white", ar: "الإيصال الإلكتروني لمصلحة الضرائب المصرية.", en: "The Egyptian Tax Authority e-receipt." },
  { key: "google-calendar", name: "Google Calendar", category: "calendar", markets: ["EG", "SA"], status: "soon", mono: "GC", tone: "bg-blue-500 text-white", ar: "مواعيد كل دكتور على كالندر جوجل بتاعه.", en: "Each doctor's appointments on their Google Calendar." },
  { key: "google-reviews", name: "Google Business", category: "marketing", markets: ["EG", "SA"], status: "soon", mono: "GB", tone: "bg-amber-500 text-white", ar: "طلب تقييم على جوجل بعد الزيارة.", en: "Ask for a Google review after the visit." },
  { key: "meta-ads", name: "Meta Ads", category: "marketing", markets: ["EG", "SA"], status: "soon", mono: "MA", tone: "bg-blue-600 text-white", ar: "تكلفة الإعلانات جنب الإيراد في تقرير الحملات.", en: "Ad spend next to revenue in the campaigns report." },
  { key: "sms-eg", name: "SMS Egypt", category: "messaging", markets: ["EG"], status: "soon", mono: "SM", tone: "bg-slate-600 text-white", ar: "رسايل SMS للمرضى اللي مش على واتساب.", en: "SMS for patients who aren't on WhatsApp." },
  { key: "unifonic", name: "Unifonic SMS", category: "messaging", markets: ["SA"], status: "soon", mono: "UN", tone: "bg-fuchsia-700 text-white", site: "https://unifonic.com", ar: "رسايل SMS في السعودية.", en: "SMS in Saudi Arabia." },
  { key: "nphies", name: "NPHIES", category: "insurance", markets: ["SA"], status: "soon", mono: "NP", tone: "bg-cyan-700 text-white", site: "https://nphies.sa", ar: "موافقات ومطالبات التأمين مع منصة نفيس، من غير ما تدخل البيانات مرتين.", en: "Insurance eligibility, approvals and claims through NPHIES, without typing things twice." },
  { key: "egypt-tpa", name: "Insurance TPAs (Egypt)", category: "insurance", markets: ["EG"], status: "soon", mono: "TP", tone: "bg-sky-800 text-white", ar: "موافقات التأمين ومطالبات شركات إدارة التأمين في مصر من ملف المريض.", en: "Insurance approvals and claims with Egypt's TPAs, straight from the patient file." },
  { key: "wasfaty", name: "Wasfaty", category: "clinical", markets: ["SA"], status: "soon", mono: "WF", tone: "bg-teal-700 text-white", ar: "الروشتة تتبعت لوصفتي، والمريض يصرفها من أي صيدلية.", en: "Prescriptions go to Wasfaty and the patient collects them at any pharmacy." },
  { key: "labs", name: "Lab results (HL7 FHIR)", category: "clinical", markets: ["EG", "SA"], status: "soon", mono: "LB", tone: "bg-violet-600 text-white", ar: "نتايج التحاليل توصل ملف المريض لوحدها من المعامل اللي بتدعم HL7 FHIR.", en: "Lab results land in the patient file from labs that support HL7 FHIR." },
  { key: "google-meet", name: "Google Meet", category: "calendar", markets: ["EG", "SA"], status: "soon", mono: "GM", tone: "bg-green-600 text-white", ar: "كشف أونلاين: رابط ميت يتعمل مع الحجز ويتبعت للمريض.", en: "Online consultations: a Meet link is made with the booking and sent to the patient." },
  { key: "vezeeta", name: "Vezeeta", category: "calendar", markets: ["EG", "SA"], status: "soon", mono: "VZ", tone: "bg-blue-800 text-white", site: "https://www.vezeeta.com", ar: "حجوزات فيزيتا تنزل في الكالندر، ومفيش حجز مكرر.", en: "Vezeeta bookings land on your calendar, with no double booking." },
  { key: "wafeq", name: "Wafeq", category: "accounting", markets: ["EG", "SA"], status: "soon", mono: "WQ", tone: "bg-emerald-700 text-white", site: "https://www.wafeq.com", ar: "الفواتير والمصروفات تروح لوافق للمحاسبة.", en: "Invoices and expenses flow to Wafeq for accounting." },
  { key: "zoho-books", name: "Zoho Books", category: "accounting", markets: ["EG", "SA"], status: "soon", mono: "ZB", tone: "bg-red-600 text-white", site: "https://www.zoho.com/books/", ar: "مزامنة الفواتير والمدفوعات مع زوهو بوكس لمحاسبك.", en: "Invoices and payments sync to Zoho Books for your accountant." },
  { key: "tamara", name: "Tamara", category: "payments", markets: ["SA"], status: "available", mono: "TM", tone: "bg-orange-300 text-zinc-900", site: "https://tamara.co", ar: "قسّط مع تمارا من لينك الدفع، عن طريق Paymob.", en: "Pay in installments with Tamara from the payment link, through Paymob." },
  { key: "geidea", name: "Geidea", category: "payments", markets: ["EG", "SA"], status: "soon", mono: "GD", tone: "bg-indigo-900 text-white", site: "https://geidea.net", ar: "ماكينة الكارت تسجّل الدفعة على الفاتورة لوحدها.", en: "The card terminal records the payment on the invoice by itself." },
];

/** Russian and German descriptions; an integration without one shows the English text. */
export const siteIntegrations = baseIntegrations.map((x) => ({ ...x, ru: ruIntegrations[x.key] ?? x.en, de: deIntegrations[x.key] ?? x.en }));
