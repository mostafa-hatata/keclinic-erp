import { foldText } from "./cities";

/**
 * Ranking: a Bayesian average, so one 5-star visit doesn't beat forty 4.8s and a new clinic
 * starts in the middle, then the newest listings first.
 */
export function rankScore(c: { rating: number | null; ratings: number }, prior = 4.2, weight = 5) {
  return ((c.rating ?? 0) * c.ratings + prior * weight) / (c.ratings + weight);
}

export function matchesQuery(c: { name: string; area: string | null; tagline: string | null }, q: string) {
  const words = foldText(q).split(" ").filter(Boolean);
  if (words.length === 0) return true;
  const hay = foldText([c.name, c.area ?? "", c.tagline ?? ""].join(" "));
  return words.every((w) => hay.includes(w));
}

