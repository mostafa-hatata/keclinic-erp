// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Fn = (...args: any[]) => any;
export type DeepPartial<T> = T extends Fn ? T : T extends readonly unknown[] ? T : T extends object ? { [K in keyof T]?: DeepPartial<T[K]> } : T;

function isPlain(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}

/**
 * `base` with every key in `over` replaced; nested objects are merged, arrays and functions are
 * replaced whole. Russian and German copy is layered on English this way, so anything not yet
 * translated shows in English instead of breaking the page.
 */
export function withFallback<T>(base: T, over: DeepPartial<NoInfer<T>> | undefined): T {
  if (over === undefined) return base;
  if (!isPlain(base) || !isPlain(over)) return over as T;
  const out: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(over)) {
    if (v === undefined) continue;
    const b = (base as Record<string, unknown>)[k];
    out[k] = isPlain(b) && isPlain(v) ? withFallback(b, v as never) : v;
  }
  return out as T;
}

type WithEn = { en: unknown };
export type Localized<V extends WithEn> = V & { ru: V["en"]; de: V["en"] };
export type Tr<K extends string, V extends WithEn> = Partial<Record<K, DeepPartial<V["en"]>>>;

/** Adds `ru` and `de` (English with the translated keys on top) to every value of a record. */
export function localizeRecord<K extends string, V extends WithEn>(base: Record<K, V>, ru: Tr<K, V>, de: Tr<K, V>): Record<K, Localized<V>> {
  const out = {} as Record<K, Localized<V>>;
  for (const k of Object.keys(base) as K[]) {
    const v = base[k];
    out[k] = { ...v, ru: withFallback(v.en, ru[k] as never), de: withFallback(v.en, de[k] as never) } as Localized<V>;
  }
  return out;
}

/** The same for a list, matching translations by one of its fields (its id). */
export function localizeList<V extends WithEn, F extends keyof V>(base: readonly V[], field: F, ru: Partial<Record<string, DeepPartial<V["en"]>>>, de: Partial<Record<string, DeepPartial<V["en"]>>>): Localized<V>[] {
  return base.map((v) => {
    const k = String(v[field]);
    return { ...v, ru: withFallback(v.en, ru[k] as never), de: withFallback(v.en, de[k] as never) } as Localized<V>;
  });
}
