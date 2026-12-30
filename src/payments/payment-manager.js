const roundMoney = value => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

export function getPaymentSummary(quote = {}) {
  const rawTotal = Number(quote.total);
  const total = Number.isFinite(rawTotal) ? Math.max(0, roundMoney(rawTotal)) : 0;
  const payments = Array.isArray(quote.payments) ? quote.payments : [];
  const recorded = roundMoney(payments.reduce((sum, payment) => {
    const amount = Number(payment?.amount);
    return sum + (Number.isFinite(amount) && amount > 0 ? amount : 0);
  }, 0));
  // Older quotes manually marked Paid predate the payment ledger.
  const paid = quote.status === "Paid" && recorded === 0 ? total : Math.min(total, recorded);
  return { total, paid, balance: roundMoney(Math.max(0, total - paid)), paymentCount: payments.length };
}

export function recordQuotePayment(quote, amount, {
  date = new Date(),
  method = "Cash",
  reference = ""
} = {}) {
  if (!quote || typeof quote !== "object") throw new TypeError("A quote is required");
  const value = roundMoney(amount);
  if (!Number.isFinite(value) || value <= 0) throw new RangeError("Payment must be greater than zero");
  const summary = getPaymentSummary(quote);
  if (value > summary.balance + 0.001) throw new RangeError("Payment cannot exceed the outstanding balance");
  const paidAt = new Date(date);
  if (Number.isNaN(paidAt.getTime())) throw new TypeError("A valid payment date is required");
  quote.payments ??= [];
  const payment = {
    id: globalThis.crypto?.randomUUID?.() || ("pay-" + paidAt.getTime().toString(36) + "-" + Math.random().toString(36).slice(2, 8)),
    amount: value,
    date: paidAt.toISOString(),
    method: String(method || "Other").trim(),
    reference: String(reference || "").trim()
  };
  quote.payments.push(payment);
  if (getPaymentSummary(quote).balance <= 0.001) quote.status = "Paid";
  return { payment, summary: getPaymentSummary(quote) };
}

export function setQuotePaymentDueDate(quote, dueDate) {
  if (!quote || typeof quote !== "object") throw new TypeError("A quote is required");
  const value = String(dueDate || "").trim();
  if (value && !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new TypeError("Payment due date must use YYYY-MM-DD format");
  }
  if (value) {
    const [year, month, day] = value.split("-").map(Number);
    const parsed = new Date(year, month - 1, day);
    if (parsed.getFullYear() !== year || parsed.getMonth() !== month - 1 || parsed.getDate() !== day) {
      throw new TypeError("Payment due date must be a real calendar date");
    }
  }
  quote.paymentDueDate = value;
  return value;
}

export function isPaymentOverdue(quote, now = new Date()) {
  const summary = getPaymentSummary(quote);
  if (!quote?.paymentDueDate || summary.balance <= 0) return false;
  const due = new Date(quote.paymentDueDate + "T23:59:59");
  const current = new Date(now);
  if (Number.isNaN(due.getTime()) || Number.isNaN(current.getTime())) return false;
  return due.getTime() < current.getTime();
}

export function summarisePayments(quotes = [], now = new Date()) {
  const safeQuotes = Array.isArray(quotes) ? quotes : [];
  const totals = safeQuotes.reduce((result, quote) => {
    const summary = getPaymentSummary(quote);
    result.quoted += summary.total;
    result.received += summary.paid;
    result.outstanding += summary.balance;
    if (isPaymentOverdue(quote, now)) result.overdue += summary.balance;
    return result;
  }, { quoted: 0, received: 0, outstanding: 0, overdue: 0 });
  return Object.fromEntries(Object.entries(totals).map(([key, value]) => [key, roundMoney(value)]));
}
