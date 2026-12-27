import type { TutorialId, TutorialSection } from "@/lib/dict-tutorials";

/**
 * The how-to videos in public/tutorials, made by scripts/tutorials/record.mjs.
 * They have no voice: captions are on for everyone (`voiced: true` only if one is
 * re-recorded with `--voice`). `path` is the page the video explains, so that page
 * shows a "How this page works" button; a path ending in "/" covers its sub-pages.
 */
export type Tutorial = { id: TutorialId; seconds: number; voiced: boolean; section: TutorialSection; path: string };

export const TUTORIALS: Tutorial[] = [
  { id: "welcome", seconds: 54, voiced: false, section: "start", path: "/dashboard" },
  { id: "services", seconds: 41, voiced: false, section: "start", path: "/services" },
  { id: "patients", seconds: 36, voiced: false, section: "start", path: "/patients" },
  { id: "booking", seconds: 33, voiced: false, section: "start", path: "/appointments" },
  { id: "cash", seconds: 47, voiced: false, section: "start", path: "/finance/cash" },
  { id: "inventory", seconds: 43, voiced: false, section: "stock", path: "/inventory" },
  { id: "team", seconds: 39, voiced: false, section: "setup", path: "/team" },
  { id: "reception", seconds: 36, voiced: false, section: "desk", path: "/reception" },
  { id: "waitlist", seconds: 22, voiced: false, section: "desk", path: "/waitlist" },
  { id: "noshow", seconds: 27, voiced: false, section: "desk", path: "/no-show" },
  { id: "timeoff", seconds: 19, voiced: false, section: "desk", path: "/time-off" },
  { id: "reassign", seconds: 21, voiced: false, section: "desk", path: "/reassign" },
  { id: "patientfile", seconds: 25, voiced: false, section: "patients", path: "/patients/" },
  { id: "visit", seconds: 25, voiced: false, section: "patients", path: "/visit/" },
  { id: "feedback", seconds: 20, voiced: false, section: "patients", path: "/feedback" },
  { id: "plans", seconds: 24, voiced: false, section: "treatment", path: "/plans" },
  { id: "consents", seconds: 23, voiced: false, section: "treatment", path: "/consents" },
  { id: "casesheets", seconds: 20, voiced: false, section: "treatment", path: "/case-sheets" },
  { id: "labs", seconds: 21, voiced: false, section: "treatment", path: "/labs" },
  { id: "labtests", seconds: 20, voiced: false, section: "treatment", path: "/labs/tests" },
  { id: "photos", seconds: 21, voiced: false, section: "treatment", path: "/photos" },
  { id: "crm", seconds: 18, voiced: false, section: "crm", path: "/crm" },
  { id: "leads", seconds: 22, voiced: false, section: "crm", path: "/crm/leads" },
  { id: "followups", seconds: 21, voiced: false, section: "crm", path: "/crm/tasks" },
  { id: "recalls", seconds: 21, voiced: false, section: "crm", path: "/crm/recalls" },
  { id: "campaigns", seconds: 19, voiced: false, section: "crm", path: "/crm/campaigns" },
  { id: "invoices", seconds: 20, voiced: false, section: "finance", path: "/finance/invoices" },
  { id: "expenses", seconds: 21, voiced: false, section: "finance", path: "/finance/expenses" },
  { id: "finreports", seconds: 19, voiced: false, section: "finance", path: "/finance/reports" },
  { id: "commissions", seconds: 18, voiced: false, section: "finance", path: "/finance/commissions" },
  { id: "insurance", seconds: 22, voiced: false, section: "finance", path: "/insurance" },
  { id: "benchmarks", seconds: 21, voiced: false, section: "finance", path: "/benchmarks" },
  { id: "promos", seconds: 21, voiced: false, section: "marketing", path: "/promos" },
  { id: "loyalty", seconds: 21, voiced: false, section: "marketing", path: "/loyalty" },
  { id: "marketing", seconds: 20, voiced: false, section: "marketing", path: "/marketing" },
  { id: "vials", seconds: 19, voiced: false, section: "stock", path: "/inventory/vials" },
  { id: "purchases", seconds: 19, voiced: false, section: "stock", path: "/inventory/purchases" },
  { id: "packages", seconds: 22, voiced: false, section: "setup", path: "/packages" },
  { id: "resources", seconds: 20, voiced: false, section: "setup", path: "/resources" },
  { id: "clinic", seconds: 17, voiced: false, section: "setup", path: "/clinic" },
  { id: "settings", seconds: 18, voiced: false, section: "setup", path: "/settings" },
  { id: "reports", seconds: 15, voiced: false, section: "setup", path: "/reports" },
  { id: "activity", seconds: 18, voiced: false, section: "setup", path: "/activity" },
  { id: "integrations", seconds: 15, voiced: false, section: "setup", path: "/integrations" },
  { id: "billing", seconds: 23, voiced: false, section: "setup", path: "/billing" },
  { id: "profile", seconds: 18, voiced: false, section: "setup", path: "/profile" },
  { id: "assistant", seconds: 19, voiced: false, section: "ai", path: "/assistant" },
  { id: "secretary", seconds: 20, voiced: false, section: "ai", path: "/secretary" },
];

export const tutorialSrc = (id: TutorialId) => ({
  video: `/tutorials/${id}.mp4`,
  poster: `/tutorials/${id}.jpg`,
  en: `/tutorials/${id}.en.vtt`,
  ar: `/tutorials/${id}.ar.vtt`,
});

export const tutorialFor = (id: TutorialId) => TUTORIALS.find((t) => t.id === id);

/** The video for the page at `path`: an exact match, or the closest parent ending in "/". */
export function tutorialForPath(path: string) {
  const exact = TUTORIALS.find((t) => t.path === path);
  if (exact) return exact;
  return TUTORIALS.filter((t) => t.path.endsWith("/") && path.startsWith(t.path) && path.length > t.path.length).sort((a, b) => b.path.length - a.path.length)[0];
}
