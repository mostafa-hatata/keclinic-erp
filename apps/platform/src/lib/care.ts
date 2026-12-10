/** Pure helpers for time off, prescriptions, ratings and documents (safe in tests and on the client). */

export type DateRange = { startsOn: string; endsOn: string };

/** True when `date` ("YYYY-MM-DD") falls inside any of the ranges (inclusive). */
export function isOff(date: string, ranges: DateRange[]): boolean {
  return ranges.some((r) => r.startsOn <= date && date <= r.endsOn);
}

/** Inclusive number of days between two "YYYY-MM-DD" dates. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000) + 1;
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** Known drug families: an allergy to the family name also matches the drugs in it. */
const FAMILIES: Record<string, string[]> = {
  penicillin: ["amoxicillin", "augmentin", "ampicillin", "flucloxacillin", "penicillin", "hibiotic", "megamox", "amoxil", "بنسلين", "اموكسيسيلين", "اوجمنتين", "هاي بيوتك", "ميجاموكس"],
  sulfa: ["sulfamethoxazole", "septrin", "bactrim", "sulfa", "سلفا", "سبترين"],
  nsaid: ["ibuprofen", "brufen", "diclofenac", "voltaren", "cataflam", "ketoprofen", "naproxen", "aspirin", "aspocid", "بروفين", "فولتارين", "كتافلام", "اسبرين", "اسبوسيد"],
  aspirin: ["aspirin", "aspocid", "اسبرين", "اسبوسيد"],
  cephalosporin: ["cefuroxime", "zinnat", "ceftriaxone", "cefotax", "cefixime", "cephalexin", "زينات", "سيفترياكسون"],
  lidocaine: ["lidocaine", "xylocaine", "articaine", "mepivacaine", "ليدوكايين", "زيلوكايين"],
};
const FAMILY_ALIASES: Record<string, string> = {
  penicillin: "penicillin", بنسلين: "penicillin", البنسلين: "penicillin",
  sulfa: "sulfa", سلفا: "sulfa",
  nsaid: "nsaid", nsaids: "nsaid", "مسكنات": "nsaid",
  aspirin: "aspirin", اسبرين: "aspirin",
  cephalosporin: "cephalosporin", cephalosporins: "cephalosporin",
  lidocaine: "lidocaine", بنج: "lidocaine", "المخدر الموضعي": "lidocaine",
};

/**
 * Drugs on a prescription that the patient is recorded as allergic to: a direct name match
 * either way ("Augmentin" vs allergy "augmentin 1g") or a known family (allergy "penicillin"
 * flags "Augmentin"). Returns the drug lines that clash, with the allergy they hit.
 */
export function allergyClashes(drugs: string[], allergies: string[]): { drug: string; allergy: string }[] {
  const out: { drug: string; allergy: string }[] = [];
  for (const drug of drugs) {
    const d = norm(drug);
    if (!d) continue;
    for (const allergy of allergies) {
      const a = norm(allergy);
      if (a.length < 3) continue;
      const family = FAMILY_ALIASES[a] ?? Object.keys(FAMILIES).find((f) => a.includes(f));
      const first = d.split(" ")[0]!;
      const direct = d.includes(a) || (first.length >= 4 && a.includes(first));
      const inFamily = family ? FAMILIES[family]!.some((name) => d.includes(norm(name))) : false;
      if (direct || inFamily) {
        out.push({ drug, allergy });
        break;
      }
    }
  }
  return out;
}

/** Age in whole years on `today` ("YYYY-MM-DD"). */
export function ageOn(birthDate: string | null | undefined, today: string): number | null {
  if (!birthDate) return null;
  const [by, bm, bd] = birthDate.split("-").map(Number) as [number, number, number];
  const [ty, tm, td] = today.split("-").map(Number) as [number, number, number];
  let age = ty - by;
  if (tm < bm || (tm === bm && td < bd)) age--;
  return age >= 0 && age < 130 ? age : null;
}

/** Average, count and the 1..5 histogram of a list of ratings. */
export function ratingSummary(ratings: number[]) {
  const counts = [0, 0, 0, 0, 0];
  for (const r of ratings) if (r >= 1 && r <= 5) counts[r - 1]!++;
  const n = counts.reduce((a, b) => a + b, 0);
  const avg = n ? counts.reduce((s, c, i) => s + c * (i + 1), 0) / n : 0;
  // share of 5s minus share of 1-3s, like an NPS on a five-star scale
  const promoters = n ? Math.round(((counts[4]! - counts[0]! - counts[1]! - counts[2]!) / n) * 100) : 0;
  return { n, avg: Math.round(avg * 10) / 10, counts, promoters };
}

/** Splits "a, b، c\nd" into trimmed unique items. */
export function splitItems(s: string | null | undefined, max = 30): string[] {
  return [...new Set((s ?? "").split(/[,،\n]/).map((x) => x.trim()).filter(Boolean))].slice(0, max).map((x) => x.slice(0, 80));
}

/** Merges new items into a list, ignoring case and Arabic letter variants. */
export function mergeItems(current: string[], add: string[]): string[] {
  const seen = new Set(current.map(norm));
  const out = [...current];
  for (const a of add) {
    if (!seen.has(norm(a))) {
      seen.add(norm(a));
      out.push(a);
    }
  }
  return out;
}
