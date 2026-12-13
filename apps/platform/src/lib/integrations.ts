/**
 * The integrations marketplace catalog. Static on purpose: nothing here is
 * connected yet, so every entry says honestly whether it is being built now
 * ("building") or planned ("soon"). When an integration ships, flip its status
 * to "available" and give it a `connectHref`.
 */
export type IntegrationStatus = "available" | "building" | "soon";
export type IntegrationCategory = "messaging" | "payments" | "marketing" | "calendar" | "invoicing" | "insurance" | "clinical" | "accounting" | "developers";
export type Market = "EG" | "SA";

export type Integration = {
  key: string;
  name: string;
  category: IntegrationCategory;
  /** Markets it serves. Both when it works everywhere. */
  markets: Market[];
  status: IntegrationStatus;
  /** Sister product of KeFamily: shown first and marked as such. */
  family?: boolean;
  /** Two letters for the logo tile, and its colors. */
  mono: string;
  tone: string;
  site?: string;
  /** Own page with the connect steps. */
  detailHref?: string;
};

export const integrations: Integration[] = [
  { key: "kechat", name: "KeChat", category: "messaging", markets: ["EG", "SA"], status: "building", family: true, mono: "KC", tone: "bg-emerald-500 text-white", site: "https://kechat.online", detailHref: "/integrations/kechat" },
  { key: "kepixel", name: "KePixel", category: "marketing", markets: ["EG", "SA"], status: "building", family: true, mono: "KP", tone: "bg-indigo-600 text-white", site: "https://kepixel.online", detailHref: "/integrations/kepixel" },
  { key: "webhooks", name: "Webhooks & API", category: "developers", markets: ["EG", "SA"], status: "available", mono: "</>", tone: "bg-zinc-900 text-white", detailHref: "/integrations/developers" },
  { key: "kemarq", name: "KeMarq", category: "marketing", markets: ["EG", "SA"], status: "soon", family: true, mono: "KM", tone: "bg-rose-500 text-white", site: "https://kemarq.net" },

  { key: "paymob", name: "Paymob", category: "payments", markets: ["EG", "SA"], status: "available", mono: "PM", tone: "bg-sky-600 text-white", site: "https://paymob.com", detailHref: "/integrations/payments" },
  { key: "fawry", name: "Fawry", category: "payments", markets: ["EG"], status: "available", mono: "FW", tone: "solid bg-yellow-400 text-sky-900", site: "https://fawry.com", detailHref: "/integrations/payments" },
  { key: "instapay", name: "InstaPay", category: "payments", markets: ["EG"], status: "available", mono: "IP", tone: "bg-purple-700 text-white", site: "https://www.instapay.eg", detailHref: "/integrations/payments" },
  { key: "moyasar", name: "Moyasar", category: "payments", markets: ["SA"], status: "soon", mono: "MY", tone: "bg-blue-700 text-white", site: "https://moyasar.com" },
  { key: "tap", name: "Tap Payments", category: "payments", markets: ["SA"], status: "soon", mono: "TP", tone: "bg-zinc-900 text-white", site: "https://tap.company" },
  { key: "tabby", name: "Tabby", category: "payments", markets: ["SA"], status: "available", mono: "TB", tone: "solid bg-emerald-300 text-zinc-900", site: "https://tabby.ai", detailHref: "/integrations/payments" },
  { key: "valu", name: "valU", category: "payments", markets: ["EG"], status: "available", mono: "VU", tone: "bg-teal-600 text-white", site: "https://valu.com.eg", detailHref: "/integrations/payments" },

  { key: "google-calendar", name: "Google Calendar", category: "calendar", markets: ["EG", "SA"], status: "soon", mono: "GC", tone: "bg-blue-500 text-white" },
  { key: "google-reviews", name: "Google Business", category: "marketing", markets: ["EG", "SA"], status: "soon", mono: "GB", tone: "bg-amber-500 text-white" },
  { key: "meta-ads", name: "Meta Ads", category: "marketing", markets: ["EG", "SA"], status: "soon", mono: "MA", tone: "bg-blue-600 text-white" },

  { key: "sms-eg", name: "SMS Egypt", category: "messaging", markets: ["EG"], status: "soon", mono: "SM", tone: "bg-slate-600 text-white" },
  { key: "unifonic", name: "Unifonic SMS", category: "messaging", markets: ["SA"], status: "soon", mono: "UN", tone: "bg-fuchsia-700 text-white", site: "https://unifonic.com" },

  { key: "zatca", name: "ZATCA Fatoora", category: "invoicing", markets: ["SA"], status: "soon", mono: "ZT", tone: "bg-green-700 text-white" },
  { key: "eta", name: "ETA e-Receipt", category: "invoicing", markets: ["EG"], status: "soon", mono: "ET", tone: "bg-red-700 text-white" },

  { key: "nphies", name: "NPHIES", category: "insurance", markets: ["SA"], status: "soon", mono: "NP", tone: "bg-cyan-700 text-white", site: "https://nphies.sa" },
  { key: "egypt-tpa", name: "Insurance TPAs (Egypt)", category: "insurance", markets: ["EG"], status: "soon", mono: "TP", tone: "bg-sky-800 text-white" },
  { key: "wasfaty", name: "Wasfaty", category: "clinical", markets: ["SA"], status: "soon", mono: "WF", tone: "bg-teal-700 text-white" },
  { key: "labs", name: "Lab results (HL7 FHIR)", category: "clinical", markets: ["EG", "SA"], status: "soon", mono: "LB", tone: "bg-violet-600 text-white" },
  { key: "google-meet", name: "Google Meet", category: "calendar", markets: ["EG", "SA"], status: "soon", mono: "GM", tone: "bg-green-600 text-white" },
  { key: "vezeeta", name: "Vezeeta", category: "calendar", markets: ["EG", "SA"], status: "soon", mono: "VZ", tone: "bg-blue-800 text-white", site: "https://www.vezeeta.com" },
  { key: "wafeq", name: "Wafeq", category: "accounting", markets: ["EG", "SA"], status: "soon", mono: "WQ", tone: "bg-emerald-700 text-white", site: "https://www.wafeq.com" },
  { key: "zoho-books", name: "Zoho Books", category: "accounting", markets: ["EG", "SA"], status: "soon", mono: "ZB", tone: "bg-red-600 text-white", site: "https://www.zoho.com/books/" },
  { key: "tamara", name: "Tamara", category: "payments", markets: ["SA"], status: "available", mono: "TM", tone: "solid bg-orange-300 text-zinc-900", site: "https://tamara.co", detailHref: "/integrations/payments" },
  { key: "geidea", name: "Geidea", category: "payments", markets: ["EG", "SA"], status: "soon", mono: "GD", tone: "bg-indigo-900 text-white", site: "https://geidea.net" },
];

export const categories: IntegrationCategory[] = ["messaging", "payments", "marketing", "calendar", "insurance", "clinical", "accounting", "invoicing", "developers"];

const rank: Record<IntegrationStatus, number> = { available: 0, building: 1, soon: 2 };

/**
 * Integrations for one market (or all), family first, then by status.
 * `live` lists keys whose partner credentials are configured: those show as available.
 */
export function listIntegrations(opts: { market?: Market | "all"; category?: IntegrationCategory | "all"; live?: string[] } = {}): Integration[] {
  const { market = "all", category = "all", live = [] } = opts;
  return integrations
    .map((i) => (live.includes(i.key) ? { ...i, status: "available" as const } : i))
    .filter((i) => (market === "all" || i.markets.includes(market)) && (category === "all" || i.category === category))
    .sort((a, b) => Number(!!b.family) - Number(!!a.family) || rank[a.status] - rank[b.status]);
}
