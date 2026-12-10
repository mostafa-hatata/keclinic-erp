import "server-only";
import { cookies } from "next/headers";
import { THEMES, type Theme } from "./theme-shared";

export async function getTheme(): Promise<Theme> {
  const v = (await cookies()).get("theme")?.value;
  return (THEMES as readonly string[]).includes(v ?? "") ? (v as Theme) : "light";
}
