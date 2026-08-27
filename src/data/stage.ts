/**
 * Sample data for the 3D product stage.
 *
 * Two deliberate decisions here.
 *
 * 1. The totals are COMPUTED, not typed in. The prototype's invoice listed
 *    ₹8,400 + ₹11,600 + ₹1,220 = ₹21,220 taxable, added 2.5% CGST and 2.5%
 *    SGST, and then declared a total of ₹24,750 — which is ₹2,469 adrift. That
 *    wrong figure was also copied onto the dashboard row and the payment card.
 *    A company selling GST billing software cannot show a tax invoice that does
 *    not add up, on the one page whose job is "can I trust these people with
 *    money". Deriving the tax and the total from the line items means the three
 *    panels can never disagree again.
 *
 * 2. Every business name is invented. The prototype used one real client
 *    (Solan Kadai) alongside three names the spec asked to be replaced, and
 *    attributed to the real one a fabricated GSTIN and fabricated line items.
 *    Publishing an invented tax document under a real registered business's
 *    name is a risk no marketing panel is worth, so the names below are
 *    generic — a river, a region, common words — and the panels are labelled
 *    as sample data in the chrome and in the caption. The invoice carries no
 *    GSTIN at all: a fake one fails its own checksum, and a visibly invalid
 *    registration number on the credibility page is self-defeating.
 */

/** Indian digit grouping: ₹1,84,200 rather than ₹184,200. */
export function inr(amount: number, decimals?: number): string {
  const d = decimals ?? (Number.isInteger(amount) ? 0 : 2);
  return `₹${new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  }).format(amount)}`;
}

const GST_RATE = 0.05; // 5% slab, split evenly into CGST and SGST for an intra-state sale

const lineItems = [
  { label: 'Millet mix · 12 kg', amount: 8400 },
  { label: 'Herbal powder · 20', amount: 11600 },
  { label: 'Cold-pressed oil · 6', amount: 1220 },
] as const;

const taxable = lineItems.reduce((sum, l) => sum + l.amount, 0);
const halfRate = GST_RATE / 2;
const cgst = Math.round(taxable * halfRate * 100) / 100;
const sgst = cgst;
const invoiceTotal = taxable + cgst + sgst;

export const invoice = {
  number: 'INV-2026-0418',
  customer: 'Vaigai Traders',
  place: 'Perundurai, Erode',
  lineItems: lineItems.map((l) => ({ ...l, display: inr(l.amount) })),
  cgst: { label: `CGST ${(halfRate * 100).toFixed(1)}%`, display: inr(cgst, 2) },
  sgst: { label: `SGST ${(halfRate * 100).toFixed(1)}%`, display: inr(sgst, 2) },
  total: invoiceTotal,
  totalDisplay: inr(invoiceTotal),
};

export const dashboard = {
  date: '27 Aug 2026',
  stats: [
    { label: 'Collected', value: inr(184200), positive: true },
    { label: 'Outstanding', value: inr(62400), positive: false },
    { label: 'Invoices', value: '38', positive: false },
  ],
  rows: [
    { customer: 'Vaigai Traders, Perundurai', amount: invoiceTotal, status: 'Paid' as const },
    { customer: 'Kongu Textiles', amount: 41300, status: 'Paid' as const },
    { customer: 'Amudham Stores', amount: 9120, status: 'Due' as const },
    { customer: 'Thendral Agencies', amount: 6890, status: 'Due' as const },
  ].map((r) => ({ ...r, display: inr(r.amount) })),
};

export const payment = {
  amountDisplay: inr(invoiceTotal),
  who: `${invoice.customer} · UPI`,
  ref: 'REF 8814 2290 6633',
};
