/** Magic UI OrbitingCircles (MIT): items orbit a centre on a faint ring. */
import { Children } from "react";

export function OrbitingCircles({ children, radius = 140, duration = 30, reverse = false, iconSize = 44 }: { children: React.ReactNode; radius?: number; duration?: number; reverse?: boolean; iconSize?: number }) {
  const items = Children.toArray(children);
  return (
    <>
      <svg aria-hidden className="pointer-events-none absolute inset-0 size-full">
        <circle className="stroke-black/10 stroke-1" cx="50%" cy="50%" r={radius} fill="none" strokeDasharray="4 6" />
      </svg>
      {items.map((child, i) => (
        <div
          key={i}
          className="absolute flex animate-orbit items-center justify-center"
          style={{
            width: iconSize,
            height: iconSize,
            ["--radius" as string]: radius,
            ["--orbit-duration" as string]: `${duration}s`,
            animationDelay: `-${(duration / items.length) * i}s`,
            animationDirection: reverse ? "reverse" : "normal",
          }}
        >
          {child}
        </div>
      ))}
    </>
  );
}
