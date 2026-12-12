"use client";
import { useLayoutEffect } from "react";

/** Public marketing pages (clinic site, review page, lead form) always render in light colours, even for a team member who uses the app in dark mode. */
export function ForceLight() {
  useLayoutEffect(() => {
    const html = document.documentElement;
    const was = html.classList.contains("dark");
    html.classList.remove("dark");
    return () => {
      if (was) html.classList.add("dark");
    };
  }, []);
  return null;
}
