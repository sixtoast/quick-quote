/**
 * Pure pricing calculations extracted from the original Quick Quote prototype.
 * This module deliberately has no DOM or browser-storage dependencies.
 */

export function toNonNegativeNumber(value) {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

export function getSellingPrice(item, markup = 1) {
  const basePrice = toNonNegativeNumber(item?.p ?? item?.price);
  const multiplier = Number.isFinite(Number(markup)) && Number(markup) > 0
    ? Number(markup)
    : 1;

  return multiplier === 1
    ? basePrice
    : Math.ceil(basePrice * multiplier - 0.001);
}

/**
 * Mirrors the prototype's existing calculation rules:
 * - line-item costs are quantity multiplied by item cost;
 * - extras are added to the customer total but treated as pass-through;
 * - discounts reduce the total;
 * - gross profit excludes extras and only includes costs entered by the user.
 */
export function calculateQuote({
  items = [],
  quantities = [],
  markup = 1,
  extras = 0,
  discount = 0,
  vatRate = 0
} = {}) {
  let subtotal = 0;
  let itemCost = 0;
  const lines = [];

  items.forEach((item, index) => {
    const quantity = Math.floor(toNonNegativeNumber(quantities[index]));
    if (!quantity) return;

    const unitPrice = getSellingPrice(item, markup);
    const unitCost = toNonNegativeNumber(item?.c ?? item?.cost);
    const lineTotal = quantity * unitPrice;

    subtotal += lineTotal;
    itemCost += quantity * unitCost;
    lines.push({
      name: String(item?.n ?? item?.name ?? "Item"),
      quantity,
      unitPrice,
      unitCost,
      lineTotal
    });
  });

  const extraTotal = toNonNegativeNumber(extras);
  const discountTotal = toNonNegativeNumber(discount);
  const preVatTotal = Math.max(0, subtotal + extraTotal - discountTotal);
  const safeVatRate = Number.isFinite(Number(vatRate)) ? Math.min(100, Math.max(0, Number(vatRate))) : 0;
  const vatAmount = Math.round(preVatTotal * safeVatRate) / 100;
  const total = Math.round((preVatTotal + vatAmount) * 100) / 100;
  // VAT collected is not treated as business revenue or gross profit.
  const grossProfit = preVatTotal - extraTotal - itemCost;
  const marginBase = preVatTotal - extraTotal;
  const grossMarginPercent = marginBase > 0
    ? (grossProfit / marginBase) * 100
    : 0;

  return {
    lines,
    subtotal,
    extras: extraTotal,
    discount: discountTotal,
    preVatTotal,
    vatRate: safeVatRate,
    vatAmount,
    total,
    itemCost,
    grossProfit,
    grossMarginPercent
  };
}

export function assessBudget({ budget, extras = 0, itemCost = 0, quotedTotal = 0, vatRate = 0 } = {}) {
  const amount = toNonNegativeNumber(budget);
  const extraTotal = toNonNegativeNumber(extras);
  const costs = toNonNegativeNumber(itemCost);
  const quote = toNonNegativeNumber(quotedTotal);
  const rate = Number.isFinite(Number(vatRate)) ? Math.min(100, Math.max(0, Number(vatRate))) : 0;
  const preVatBudget = amount / (1 + rate / 100);

  if (amount <= 0) {
    return { valid: false, fitsQuote: false, profitable: false, grossProfit: null };
  }

  return {
    valid: true,
    fitsQuote: amount >= quote,
    profitable: preVatBudget - extraTotal - costs >= 0,
    grossProfit: Math.round((preVatBudget - extraTotal - costs) * 100) / 100
  };
}

/**
 * Prototype-equivalent target price: cost / (1 - target margin), plus extras.
 * Returns a rounded-up amount in the application's currency.
 */
export function calculateTargetTotal({ itemCost, targetMargin, extras = 0 } = {}) {
  const cost = toNonNegativeNumber(itemCost);
  const extraTotal = toNonNegativeNumber(extras);
  const margin = Number(targetMargin);

  if (!Number.isFinite(margin) || margin < 0 || margin >= 1) {
    throw new RangeError("targetMargin must be a number from 0 (inclusive) to 1 (exclusive)");
  }

  return Math.ceil(cost / (1 - margin) + extraTotal);
}
