/**
 * WordPress export build only (WP_EXPORT=1): a stand-in for "motion/react" that renders every animated
 * element in its final state, so the static HTML is complete without React. Elements that animate in
 * get data-kc-rv (and data-kc-delay), which the WordPress theme's kc.js reveals on scroll with CSS.
 */
import { createElement, forwardRef, Fragment, type ReactNode } from "react";

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const val = (v: unknown): unknown => (isObj(v) && typeof (v as { get?: unknown }).get === "function" ? (v as { get: () => unknown }).get() : v);
const px = (v: unknown) => (typeof v === "number" ? `${v}px` : String(v));

function toStyle(src: Obj | undefined, base: Obj | undefined) {
  const out: Obj = {};
  const tf: string[] = [];
  const all = { ...(base ?? {}), ...(src ?? {}) };
  for (const [k, raw] of Object.entries(all)) {
    const v = val(Array.isArray(raw) ? raw[raw.length - 1] : raw);
    if (v === undefined || v === null) continue;
    if (k === "x") tf.push(`translateX(${px(v)})`);
    else if (k === "y") tf.push(`translateY(${px(v)})`);
    else if (k === "scale" || k === "scaleX" || k === "scaleY") tf.push(`${k}(${v})`);
    else if (k === "rotate" || k === "rotateX" || k === "rotateY") tf.push(`${k}(${typeof v === "number" ? `${v}deg` : v})`);
    else if (k === "transformPerspective") out.perspective = px(v);
    else out[k] = v;
  }
  // Identity transforms are noise in the HTML.
  const t = tf.filter((s) => !/^(translate[XY]\((0|0px)\)|scale[XY]?\(1\)|rotate[XY]?\((0|0deg)\))$/.test(s));
  if (t.length) out.transform = t.join(" ");
  if (out.filter === "blur(0px)") delete out.filter;
  if (out.opacity === 1) delete out.opacity;
  return out;
}

const DROP = new Set(["initial", "animate", "exit", "whileInView", "whileHover", "whileTap", "viewport", "transition", "layout", "layoutId", "variants", "onAnimationComplete", "onAnimationStart", "custom", "drag", "dragElastic", "dragMomentum", "dragConstraints", "dragListener", "dragSnapToOrigin", "whileDrag", "onDrag", "onDragStart", "onDragEnd", "onUpdate"]);

const cache = new Map<string, unknown>();
function make(tag: string) {
  if (!cache.has(tag)) {
    const C = forwardRef<unknown, Obj>(function M(props, ref) {
      const rest: Obj = {};
      for (const [k, v] of Object.entries(props)) if (!DROP.has(k)) rest[k] = v;
      const target = { ...(isObj(props.animate) ? props.animate : {}), ...(isObj(props.whileInView) ? props.whileInView : {}) };
      const style = toStyle(target, isObj(props.style) ? props.style : undefined);
      const animatesIn = isObj(props.initial) && (isObj(props.whileInView) || isObj(props.animate));
      if (animatesIn) {
        rest["data-kc-rv"] = "";
        const delay = isObj(props.transition) ? (props.transition as Obj).delay : undefined;
        if (typeof delay === "number" && delay > 0) rest["data-kc-delay"] = String(Math.round(delay * 1000));
      }
      return createElement(tag, { ...rest, ref, style: Object.keys(style).length ? style : undefined });
    });
    cache.set(tag, C);
  }
  return cache.get(tag);
}

export const motion = new Proxy({} as Record<string, React.ComponentType<Obj>>, { get: (_t, tag: string) => make(tag) });
export const m = motion;
export function AnimatePresence({ children }: { children?: ReactNode }) {
  return createElement(Fragment, null, children);
}
export const useReducedMotion = () => false;
export const useInView = () => false;
export function animate(..._a: unknown[]) {
  return { stop() {}, then() {} };
}
export function useMotionValue<T>(v: T) {
  return { get: () => v, set() {}, on: () => () => {} };
}
export function useMotionValueEvent() {}
export function useScroll() {
  return { scrollYProgress: useMotionValue(1), scrollY: useMotionValue(0) };
}
export function useTransform(_mv: unknown, _input: unknown, output: unknown[]) {
  return useMotionValue(Array.isArray(output) ? output[output.length - 1] : 0);
}
export function useSpring(v: unknown) {
  return useMotionValue(val(v));
}
