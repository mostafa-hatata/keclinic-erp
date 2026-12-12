/**
 * Phone numbers as clinics actually have them in old spreadsheets: Arabic digits, spaces,
 * "+20", "0020", and Excel's habit of dropping the leading zero (1012345678).
 *
 * `phoneKey` is the number in international digits ("201012345678") and is what duplicates
 * are matched on, so "01012345678" and "+20 101 234 5678" are the same patient.
 * `storedPhone` is what goes in the database: the local form ("01012345678") for numbers in
 * the clinic's own country, "+<digits>" for everyone else.
 */
export type Country = "EG" | "SA";

const DIGITS: Record<string, string> = {};
"٠١٢٣٤٥٦٧٨٩".split("").forEach((d, i) => (DIGITS[d] = String(i)));
"۰۱۲۳۴۵۶۷۸۹".split("").forEach((d, i) => (DIGITS[d] = String(i)));

/** Arabic-Indic and Persian digits to 0-9. */
export const latinDigits = (s: string) => s.replace(/[٠-٩۰-۹]/g, (d) => DIGITS[d] ?? d);

const CC: Record<Country, string> = { EG: "20", SA: "966" };

/** Local (with the trunk 0) and international mobile patterns per country. */
const MOBILE: Record<Country, { local: RegExp; noZero: RegExp }> = {
  EG: { local: /^01[0125]\d{8}$/, noZero: /^1[0125]\d{8}$/ },
  SA: { local: /^05\d{8}$/, noZero: /^5\d{8}$/ },
};

export type ParsedPhone = { key: string; stored: string };

/** Returns null when the text can't be a phone number. */
export function parsePhone(raw: string, clinicCountry: Country): ParsedPhone | null {
  let s = latinDigits(String(raw ?? "")).trim();
  if (!s) return null;
  // Excel can turn a long number into 1.01234E+10: digits were lost, refuse it.
  if (/e\+?\d/i.test(s)) return null;
  // A number cell read back as "1012345678.0".
  s = s.replace(/\.0+$/, "");
  const plus = /^\s*(\+|00)/.test(s);
  let d = s.replace(/[^\d]/g, "");
  if (plus && d.startsWith("00")) d = d.slice(2);
  if (d.length < 6 || d.length > 15) return null;

  const order: Country[] = clinicCountry === "SA" ? ["SA", "EG"] : ["EG", "SA"];
  if (!plus) {
    for (const c of order) {
      if (MOBILE[c].local.test(d)) return local(c, d.slice(1), clinicCountry);
      if (MOBILE[c].noZero.test(d)) return local(c, d, clinicCountry);
    }
    // Country code written without "+": 201012345678, 966512345678.
    for (const c of order) {
      const cc = CC[c];
      if (d.startsWith(cc) && MOBILE[c].noZero.test(d.slice(cc.length))) return local(c, d.slice(cc.length), clinicCountry);
    }
    // Any other local number (a landline, 02xxxxxxxx): treat it as the clinic's country.
    if (d.startsWith("0") && d.length >= 8 && d.length <= 11) return local(clinicCountry, d.slice(1), clinicCountry);
    if (d.length < 8) return null;
    return { key: d, stored: d };
  }
  for (const c of order) {
    const cc = CC[c];
    if (d.startsWith(cc)) {
      let national = d.slice(cc.length);
      if (national.startsWith("0")) national = national.slice(1); // +20 010...
      if (national.length >= 7) return local(c, national, clinicCountry);
    }
  }
  return { key: d, stored: "+" + d };
}

function local(c: Country, national: string, clinicCountry: Country): ParsedPhone {
  const key = CC[c] + national;
  return { key, stored: c === clinicCountry ? "0" + national : "+" + key };
}

/** Key for a phone already saved in the clinic (any format staff typed). Falls back to its digits. */
export function phoneKey(stored: string, clinicCountry: Country): string {
  return parsePhone(stored, clinicCountry)?.key ?? stored.replace(/[^\d]/g, "");
}
