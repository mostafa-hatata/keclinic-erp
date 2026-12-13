import { CreditCard, MapPinned, AppWindow, Columns2, Scale, Rocket, BadgePercent, FileSignature, FlaskConical, Gift, Hourglass, ShieldPlus, ClipboardList, Banknote, Bot, Boxes, CalendarDays, ChartNoAxesCombined, ClipboardPlus, Globe2, Megaphone, MonitorSmartphone, Package, Plug, ReceiptText, Stethoscope, UserRound, UsersRound } from "lucide-react";
import type { FeatureId } from "@/content/features";

/** One icon per feature in content/features.ts. A missing id fails the typecheck. */
export const featureIcons: Record<FeatureId, typeof CalendarDays> = {
  calendar: CalendarDays,
  reception: MonitorSmartphone,
  booking: Globe2,
  directory: MapPinned,
  billing: ReceiptText,
  cash: Banknote,
  payments: CreditCard,
  inventory: Boxes,
  packages: Package,
  medical: Stethoscope,
  ai: Bot,
  crm: Megaphone,
  reports: ChartNoAxesCombined,
  patients: UserRound,
  team: UsersRound,
  freelance: ClipboardPlus,
  integrations: Plug,
  waitlist: Hourglass,
  plans: ClipboardList,
  consents: FileSignature,
  labs: FlaskConical,
  insurance: ShieldPlus,
  promos: BadgePercent,
  loyalty: Gift,
  website: AppWindow,
  marketing: Rocket,
  benchmarks: Scale,
  "before-after": Columns2,
};
