/** AI spend math, in micro-dollars (1e-6 USD) so it fits the integer `counter` table. */
export function costMicroUsd(inputTokens: number, outputTokens: number, inPerMTok: number, outPerMTok: number): number {
  return Math.ceil(inputTokens * inPerMTok + outputTokens * outPerMTok);
}

export const doctorSpendKey = (userId: string, month: string) => `ai$:${userId}:${month}`;

export const usd = (micro: number) => micro / 1_000_000;
