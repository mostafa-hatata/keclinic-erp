"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { toLocale } from "@/lib/locale";

/** Switches the interface language for this browser (any page, signed in or not). */
export async function setLocale(form: FormData) {
  const jar = await cookies();
  jar.set("lang", toLocale(form.get("locale")), { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
}
