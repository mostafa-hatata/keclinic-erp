/** Magic UI BorderBeam (MIT): a light that travels around the parent's border. */
export function BorderBeam({ size = 220, duration = 10, from = "#f59e0b", to = "#fde68a", delay = 0 }: { size?: number; duration?: number; from?: string; to?: string; delay?: number }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 rounded-[inherit] border-[1.5px] border-transparent [mask-clip:padding-box,border-box] [mask-composite:intersect] [mask-image:linear-gradient(transparent,transparent),linear-gradient(#000,#000)]"
    >
      <div
        className="absolute aspect-square animate-beam"
        style={{
          width: size,
          offsetPath: `rect(0 auto auto 0 round ${size}px)`,
          background: `linear-gradient(to left, ${from}, ${to}, transparent)`,
          ["--beam-duration" as string]: `${duration}s`,
          animationDelay: `-${delay}s`,
        }}
      />
    </div>
  );
}
