import { and, desc, eq, gt, isNull, lte, or } from "drizzle-orm";
import { ArrowUpRight, CheckCircle2, Megaphone, TriangleAlert } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { pickText } from "@/lib/admin-metrics";
import { cn } from "@/lib/utils";

const tones = {
  info: { cls: "bg-night text-white", icon: Megaphone },
  warn: { cls: "bg-amber-400 text-night", icon: TriangleAlert },
  success: { cls: "bg-emerald-600 text-white", icon: CheckCircle2 },
} as const;

export function AnnouncementBar({ text, tone, href }: { text: string; tone: string; href?: string | null }) {
  const t = tones[tone as keyof typeof tones] ?? tones.info;
  const Icon = t.icon;
  return (
    <div className={cn("no-print flex items-center justify-center gap-2 px-4 py-2 text-center text-sm font-medium", t.cls)}>
      <Icon className="size-4 shrink-0" />
      <span>{text}</span>
      {href && (
        <a href={href} target="_blank" rel="noopener" className="inline-flex items-center underline underline-offset-2">
          <ArrowUpRight className="size-4" />
        </a>
      )}
    </div>
  );
}

/** Live announcements for a clinic, newest first (at most two). Fails quietly so the app never breaks on it. */
export async function ClinicAnnouncements({ country, locale }: { country: string; locale: string }) {
  const now = new Date();
  const rows = await db
    .select()
    .from(schema.announcement)
    .where(
      and(
        eq(schema.announcement.active, true),
        lte(schema.announcement.startsAt, now),
        or(isNull(schema.announcement.endsAt), gt(schema.announcement.endsAt, now)),
        or(isNull(schema.announcement.country), eq(schema.announcement.country, country)),
      ),
    )
    .orderBy(desc(schema.announcement.startsAt))
    .limit(2)
    .catch(() => []);
  return rows.map((r) => {
    const text = pickText(r.message, locale);
    return text ? <AnnouncementBar key={r.id} text={text} tone={r.tone} href={r.href} /> : null;
  });
}
