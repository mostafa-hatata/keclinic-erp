/** Money is stored as numeric(12,2) strings. Do the math in integer piastres/halalas. */
export const toCents = (v: string | number | null | undefined): number => Math.round(Number(v ?? 0) * 100);
export const fromCents = (c: number): string => (c / 100).toFixed(2);
export const qty = (v: string | number | null | undefined): number => Math.round(Number(v ?? 0) * 100) / 100;

export class DomainError extends Error {
  constructor(
    public code: string,
    message?: string,
  ) {
    super(message ?? code);
  }
}
