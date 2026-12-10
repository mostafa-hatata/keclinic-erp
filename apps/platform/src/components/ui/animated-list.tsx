"use client";
import { Children } from "react";
import { motion } from "motion/react";

/** Items rise in one after another (Magic UI AnimatedList / Animate UI stagger). */
export function AnimatedList({ children, className, as = "ul" }: { children: React.ReactNode; className?: string; as?: "ul" | "div" }) {
  const Item = as === "ul" ? motion.li : motion.div;
  const Wrap = as;
  return (
    <Wrap className={className}>
      {Children.toArray(children).map((child, i) => (
        <Item
          key={i}
          initial={{ opacity: 0, y: 8, filter: "blur(3px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ delay: Math.min(i, 12) * 0.045, duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
        >
          {child}
        </Item>
      ))}
    </Wrap>
  );
}

export function BlurFade({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 10, filter: "blur(6px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ delay, duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
    >
      {children}
    </motion.div>
  );
}
