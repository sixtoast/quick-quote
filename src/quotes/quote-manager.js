export const VALID_QUOTE_STATUSES = Object.freeze(["Sent", "Accepted", "Paid", "Declined"]);
export const QUOTE_SNAPSHOT_VERSION = 1;

export function isValidQuoteStatus(status) {
  return VALID_QUOTE_STATUSES.includes(status);
}

/** Preserve the prototype's existing saved-quote record shape for legacy callers. */
export function createSavedQuote({ client, total, date = new Date() }) {
  const amount = Number(total);
  return {
    client: String(client || "Client"),
    total: Number.isFinite(amount) ? amount : 0,
    status: "Sent",
    date: date instanceof Date ? date.toLocaleDateString("en-GB") : String(date)
  };
}

/** Create a durable, versioned snapshot of the quote as it was sent. */
export function createQuoteSnapshot({ business = {}, draft = {}, customer = null, calculation, now = new Date(), id } = {}) {
  if (!calculation || !Array.isArray(calculation.lines)) {
    throw new TypeError("A valid quote calculation is required");
  }
  const created = new Date(now);
  if (Number.isNaN(created.getTime())) throw new TypeError("A valid creation date is required");
  const validUntil = new Date(created);
  validUntil.setDate(validUntil.getDate() + 7);

  const generatedId = id || globalThis.crypto?.randomUUID?.() ||
    ("qq-" + created.getTime().toString(36) + "-" + Math.random().toString(36).slice(2, 10));
  const referenceDate = created.toISOString().slice(0, 10).replace(/-/g, "");
  const reference = "QQ-" + referenceDate + "-" + generatedId.replace(/[^a-zA-Z0-9]/g, "").slice(-6).toUpperCase();
  const items = calculation.lines.map(line => ({
    name: String(line.name || "Item"),
    quantity: Number(line.quantity) || 0,
    unitPrice: Number(line.unitPrice) || 0,
    unitCost: Number(line.unitCost) || 0,
    lineTotal: Number(line.lineTotal) || 0,
    lineCost: (Number(line.quantity) || 0) * (Number(line.unitCost) || 0)
  }));
  const depositPercent = Number(draft.dep) || 0;
  const total = Number(calculation.total) || 0;

  return {
    schemaVersion: QUOTE_SNAPSHOT_VERSION,
    id: generatedId,
    reference,
    client: String(draft.client || "Client"),
    total,
    status: "Sent",
    date: created.toLocaleDateString("en-GB"),
    payments: [],
    paymentDueDate: "",
    business: {
      name: String(business.biz || "My Business"),
      contact: String(business.contact || "").trim(),
      address: String(business.address || "").trim(),
      phone: String(business.phone || "").trim(),
      email: String(business.email || "").trim(),
      vatNumber: String(business.vatNumber || "").trim(),
      bankDetails: { ...(business.bankDetails || {}) }
    },
    customer: {
      ...(customer?.id ? { id: String(customer.id) } : draft.customerId ? { id: String(draft.customerId) } : {}),
      name: String(customer?.name || draft.client || "Client"),
      ...(customer?.phone ? { phone: String(customer.phone).trim() } : {}),
      ...(customer?.email ? { email: String(customer.email).trim() } : {}),
      ...(customer?.address ? { address: String(customer.address).trim() } : {})
    },
    createdAt: created.toISOString(),
    validUntil: validUntil.toISOString(),
    items,
    pricing: {
      subtotal: Number(calculation.subtotal) || 0,
      extras: Number(calculation.extras) || 0,
      discount: Number(calculation.discount) || 0,
      preVatTotal: Number(calculation.preVatTotal ?? total) || 0,
      vatRate: Number(calculation.vatRate) || 0,
      vatAmount: Number(calculation.vatAmount) || 0,
      total,
      itemCost: Number(calculation.itemCost) || 0,
      grossProfit: Number(calculation.grossProfit) || 0,
      grossMarginPercent: Number(calculation.grossMarginPercent) || 0,
      depositPercent,
      depositAmount: total * depositPercent / 100,
      markupMultiplier: Number(draft.mark) > 0 ? Number(draft.mark) : 1
    }
  };
}

export function updateQuoteStatus(quotes, index, status) {
  if (!isValidQuoteStatus(status)) throw new RangeError("Invalid quote status");
  if (!Array.isArray(quotes) || !quotes[index]) return false;
  quotes[index].status = status;
  return true;
}

export function removeQuote(quotes, index) {
  if (!Array.isArray(quotes) || !Number.isInteger(index) || index < 0 || index >= quotes.length) {
    return false;
  }
  quotes.splice(index, 1);
  return true;
}

export function summariseQuotes(quotes = []) {
  const safeQuotes = Array.isArray(quotes) ? quotes : [];
  const won = safeQuotes.filter(quote =>
    quote.status === "Accepted" || quote.status === "Paid"
  );
  const sum = records => records.reduce((total, quote) => {
    const amount = Number(quote.total);
    return total + (Number.isFinite(amount) ? amount : 0);
  }, 0);
  return {
    count: safeQuotes.length,
    quotedTotal: sum(safeQuotes),
    wonTotal: sum(won),
    winRatePercent: safeQuotes.length ? Math.round(won.length / safeQuotes.length * 100) : 0
  };
}


/** Rebuild an editable draft from a versioned quote snapshot. */
export function restoreQuoteDraft(snapshot) {
  if (!snapshot || snapshot.schemaVersion !== QUOTE_SNAPSHOT_VERSION ||
      !Array.isArray(snapshot.items) || !snapshot.pricing) {
    throw new TypeError("This saved quote does not contain editable snapshot data");
  }
  const markup = Number(snapshot.pricing.markupMultiplier) > 0
    ? Number(snapshot.pricing.markupMultiplier) : 1;
  return {
    client: String(snapshot.customer?.name || snapshot.client || ""),
    customerId: String(snapshot.customer?.id || ""),
    qty: snapshot.items.map(item => Number(item.quantity) || 0),
    extra: String(Number(snapshot.pricing.extras) || ""),
    disc: String(Number(snapshot.pricing.discount) || ""),
    dep: Number(snapshot.pricing.depositPercent) || 0,
    mark: markup,
    vatEnabled: Number(snapshot.pricing.vatRate) > 0,
    vatRate: Number(snapshot.pricing.vatRate) > 0 ? Number(snapshot.pricing.vatRate) : 15,
    custom: snapshot.items.map(item => ({
      n: String(item.name || "Item"),
      p: (Number(item.unitPrice) || 0) / markup,
      c: Number(item.unitCost) || 0
    }))
  };
}

/** Replace a saved snapshot by stable ID; never append a duplicate. */
export function replaceQuoteSnapshot(quotes, id, updatedSnapshot) {
  if (!Array.isArray(quotes) || !id || !updatedSnapshot || updatedSnapshot.id !== id) return false;
  const index = quotes.findIndex(quote => quote?.id === id);
  if (index < 0) return false;
  const existing = quotes[index];
  quotes[index] = {
    ...updatedSnapshot,
    id: existing.id,
    reference: existing.reference,
    status: existing.status,
    createdAt: existing.createdAt,
    date: existing.date,
    validUntil: existing.validUntil,
    payments: Array.isArray(existing.payments) ? existing.payments : [],
    paymentDueDate: existing.paymentDueDate || "",
    updatedAt: updatedSnapshot.updatedAt || new Date().toISOString()
  };
  return true;
}
