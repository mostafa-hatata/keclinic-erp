/**
 * Integrations shown on /integrations. Mirrors apps/platform/src/lib/integrations.ts (keep in step):
 * when one ships there, flip it to "available" here and add a changelog entry.
 */
export type IntegrationStatus = "available" | "building" | "soon";
export type IntegrationCategory = "messaging" | "payments" | "marketing" | "calendar" | "invoicing";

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

export const integrationCategories: IntegrationCategory[] = ["messaging", "marketing", "payments", "invoicing", "calendar"];

export const siteIntegrations: SiteIntegration[] = [
  { key: "kechat", name: "KeChat", category: "messaging", markets: ["EG", "SA"], status: "building", family: true, mono: "KC", tone: "bg-emerald-500 text-white", site: "https://kechat.online", ar: "حجز وتأكيد وتذكير ومتابعة على واتساب برقم العيادة، والمحادثات الجديدة بتدخل ليدز.", en: "WhatsApp booking, confirmations, reminders and follow-up on the clinic's number; new chats become leads." },
  { key: "kepixel", name: "KePixel", category: "marketing", markets: ["EG", "SA"], status: "building", family: true, mono: "KP", tone: "bg-indigo-600 text-white", site: "https://kepixel.online", ar: "بيبعت الحجز والزيارة والفاتورة لميتا وجوجل وتيك توك من السيرفر، من غير بيانات طبية.", en: "Sends bookings, visits and invoices to Meta, Google and TikTok server-side, with no medical data." },
  { key: "kemarq", name: "KeMarq", category: "marketing", markets: ["EG", "SA"], status: "soon", family: true, mono: "KM", tone: "bg-rose-500 text-white", site: "https://kemarq.net", ar: "فريق التسويق يشوف نتايج الحملات من كي كلينك مباشرة.", en: "Your marketing team sees campaign results from KeClinic directly." },
  { key: "paymob", name: "Paymob", category: "payments", markets: ["EG", "SA"], status: "soon", mono: "PM", tone: "bg-sky-600 text-white", site: "https://paymob.com", ar: "دفع أونلاين بالكارت والمحافظ وقت الحجز أو من الفاتورة.", en: "Online card and wallet payments at booking or from the invoice." },
  { key: "fawry", name: "Fawry", category: "payments", markets: ["EG"], status: "soon", mono: "FW", tone: "bg-yellow-400 text-sky-900", site: "https://fawry.com", ar: "الدفع بكود فوري.", en: "Pay with a Fawry reference code." },
  { key: "instapay", name: "InstaPay", category: "payments", markets: ["EG"], status: "soon", mono: "IP", tone: "bg-purple-700 text-white", site: "https://www.instapay.eg", ar: "تحصيل إنستاباي متسجل على الفاتورة لوحده.", en: "InstaPay collections recorded on the invoice automatically." },
  { key: "valu", name: "valU", category: "payments", markets: ["EG"], status: "soon", mono: "VU", tone: "bg-teal-600 text-white", site: "https://valu.com.eg", ar: "تقسيط الباكدجات والعلاجات الكبيرة.", en: "Instalments for packages and larger treatments." },
  { key: "moyasar", name: "Moyasar", category: "payments", markets: ["SA"], status: "soon", mono: "MY", tone: "bg-blue-700 text-white", site: "https://moyasar.com", ar: "مدى وفيزا وApple Pay أونلاين.", en: "mada, Visa and Apple Pay online." },
  { key: "tap", name: "Tap Payments", category: "payments", markets: ["SA"], status: "soon", mono: "TP", tone: "bg-zinc-900 text-white", site: "https://tap.company", ar: "دفع أونلاين للعيادات في السعودية.", en: "Online payments for clinics in Saudi Arabia." },
  { key: "tabby", name: "Tabby", category: "payments", markets: ["SA"], status: "soon", mono: "TB", tone: "bg-emerald-300 text-zinc-900", site: "https://tabby.ai", ar: "قسّمها على دفعات للمريض.", en: "Split payments for patients." },
  { key: "zatca", name: "ZATCA Fatoora", category: "invoicing", markets: ["SA"], status: "soon", mono: "ZT", tone: "bg-green-700 text-white", ar: "الربط مع منصة فاتورة للمرحلة التانية.", en: "Fatoora phase 2 integration." },
  { key: "eta", name: "ETA e-Receipt", category: "invoicing", markets: ["EG"], status: "soon", mono: "ET", tone: "bg-red-700 text-white", ar: "الإيصال الإلكتروني لمصلحة الضرائب المصرية.", en: "The Egyptian Tax Authority e-receipt." },
  { key: "google-calendar", name: "Google Calendar", category: "calendar", markets: ["EG", "SA"], status: "soon", mono: "GC", tone: "bg-blue-500 text-white", ar: "مواعيد كل دكتور على كالندر جوجل بتاعه.", en: "Each doctor's appointments on their Google Calendar." },
  { key: "google-reviews", name: "Google Business", category: "marketing", markets: ["EG", "SA"], status: "soon", mono: "GB", tone: "bg-amber-500 text-white", ar: "طلب تقييم على جوجل بعد الزيارة.", en: "Ask for a Google review after the visit." },
  { key: "meta-ads", name: "Meta Ads", category: "marketing", markets: ["EG", "SA"], status: "soon", mono: "MA", tone: "bg-blue-600 text-white", ar: "تكلفة الإعلانات جنب الإيراد في تقرير الحملات.", en: "Ad spend next to revenue in the campaigns report." },
  { key: "sms-eg", name: "SMS Egypt", category: "messaging", markets: ["EG"], status: "soon", mono: "SM", tone: "bg-slate-600 text-white", ar: "رسايل SMS للمرضى اللي مش على واتساب.", en: "SMS for patients who aren't on WhatsApp." },
  { key: "unifonic", name: "Unifonic SMS", category: "messaging", markets: ["SA"], status: "soon", mono: "UN", tone: "bg-fuchsia-700 text-white", site: "https://unifonic.com", ar: "رسايل SMS في السعودية.", en: "SMS in Saudi Arabia." },
];
