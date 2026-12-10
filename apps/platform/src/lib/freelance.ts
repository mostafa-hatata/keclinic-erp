/** Small pure helpers for freelance doctors (no server imports, safe in tests and on the client). */

/** International digits for a WhatsApp link: "010 1234 5678" -> "201012345678", "055 123 4567" -> "966551234567". */
export function waNumber(phone: string | null | undefined): string | null {
  if (!phone) return null;
  let d = phone.replace(/[^\d+]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  else if (d.startsWith("00")) d = d.slice(2);
  else if (/^01\d{9}$/.test(d)) d = `20${d.slice(1)}`;
  else if (/^05\d{8}$/.test(d)) d = `966${d.slice(1)}`;
  return /^\d{10,15}$/.test(d) ? d : null;
}

export function waLink(phone: string | null | undefined, text?: string): string | null {
  const n = waNumber(phone);
  if (!n) return null;
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/** True when the comma separated role field includes a role. */
export const roleHas = (roleField: string, role: string) => roleField.split(",").map((r) => r.trim()).includes(role);

/** Days a record share lasts, picked by the clinic. */
export const SHARE_DAYS = [7, 30, 90, 365] as const;
