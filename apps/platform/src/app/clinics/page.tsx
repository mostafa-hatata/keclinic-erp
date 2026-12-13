import { redirect } from "next/navigation";
import { getLocale } from "@/lib/i18n";

/** app.keclinic.online/clinics: the directory in the visitor's language. */
export default async function ClinicsRedirect() {
  redirect(`/${await getLocale()}/clinics`);
}
