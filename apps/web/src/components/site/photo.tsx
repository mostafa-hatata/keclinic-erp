import { photos, type PhotoKey } from "@/content/photos";
import type { Locale } from "@/lib/site";
import { cn } from "@/lib/cn";

/**
 * A stock photo from public/photos as a plain responsive <img> (no Next image optimizer, so the
 * same HTML works on the WordPress export). Width and height are set to stop layout shift;
 * `priority` is for the one photo above the fold (eager + high fetch priority), the rest lazy-load.
 */
export function Photo({ k, l, sizes, className, priority = false }: { k: PhotoKey; l: Locale; sizes: string; className?: string; priority?: boolean }) {
  const p = photos[k];
  const max = p.widths[p.widths.length - 1] ?? 800;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/photos/${k}-${p.widths[0]}.webp`}
      srcSet={p.widths.map((w) => `/photos/${k}-${w}.webp ${w}w`).join(", ")}
      sizes={sizes}
      width={max}
      height={Math.round((max * p.h) / p.w)}
      alt={p.alt[l]}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding={priority ? "sync" : "async"}
      className={cn("h-full w-full object-cover", className)}
    />
  );
}
