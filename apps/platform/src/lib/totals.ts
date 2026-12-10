/** Same math as the server's computeTotals (integer cents), for the live invoice form. */
const c = (v: number) => Math.round((v || 0) * 100);

export function computeTotalsClient(items: { quantity: number; unitPrice: number; discount?: number }[], discount = 0, taxRate = 0) {
  const subtotal = items.reduce((s, it) => {
    const gross = Math.round(c(it.unitPrice) * it.quantity);
    return s + gross - Math.min(gross, c(it.discount ?? 0));
  }, 0);
  const disc = Math.min(subtotal, c(discount));
  const taxable = subtotal - disc;
  const tax = Math.round((taxable * (taxRate || 0)) / 100);
  return { subtotal, discount: disc, tax, total: taxable + tax };
}
