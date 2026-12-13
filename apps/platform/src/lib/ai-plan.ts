import { AI_USD_CAP, type Country } from "./pricing";

/** What each AI action is for, as logged in ai_usage.kind. */
export const AI_KINDS = ["summary", "dictation", "ask", "report"] as const;
export type AiKind = (typeof AI_KINDS)[number];

/**
 * Typical cost in USD of one action on Claude Haiku 5.5 ($0.10 in / $0.50 out per million tokens),
 * rounded up. Used only to tell a clinic what its monthly allowance buys; the real cost of every
 * call is measured from its token counts and logged in ai_usage.
 *  - dictation: ~1.2k tokens in (prompt + 1-2 minutes of speech as text), ~0.9k out
 *  - ask: ~3 model turns with tool results, ~9k in, ~1.5k out
 *  - report: one week's numbers, ~3k in, ~1.2k out
 *  - summary: patient history, ~4k in, ~0.9k out
 * Speech to text runs in the browser, so it costs nothing.
 */
export const AI_ACTION_COST_USD: Record<AiKind, number> = { summary: 0.001, dictation: 0.0006, ask: 0.002, report: 0.001 };

/** How many of each action one person's monthly allowance covers (if they did only that). */
export function aiAllowance(country: Country): Record<AiKind, number> {
  const cap = AI_USD_CAP[country];
  return Object.fromEntries(AI_KINDS.map((k) => [k, Math.floor(cap / AI_ACTION_COST_USD[k] / 10) * 10])) as Record<AiKind, number>;
}

/** Share of the monthly allowance used, 0-100. */
export function allowanceUsedPct(spentUsd: number, country: Country): number {
  return Math.min(100, Math.round((spentUsd / AI_USD_CAP[country]) * 100));
}
