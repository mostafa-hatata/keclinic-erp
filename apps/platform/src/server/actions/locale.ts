"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

export async function toggleLocale() {
  const jar = await cookies();
  const next = jar.get("lang")?.value === "en" ? "ar" : "en";
  jar.set("lang", next, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
}
