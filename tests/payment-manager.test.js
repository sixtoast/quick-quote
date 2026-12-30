import test from "node:test";
import assert from "node:assert/strict";
import {
  getPaymentSummary, isPaymentOverdue, recordQuotePayment,
  setQuotePaymentDueDate, summarisePayments
} from "../src/payments/payment-manager.js";

test("records partial payments and calculates the remaining balance", () => {
  const quote = { total: 1000, status: "Accepted", payments: [] };
  const result = recordQuotePayment(quote, 350, {
    date: new Date("2026-12-30T10:00:00.000Z"),
    method: "EFT",
    reference: "INV-01"
  });
  assert.equal(result.summary.paid, 350);
  assert.equal(result.summary.balance, 650);
  assert.equal(quote.payments[0].method, "EFT");
  assert.equal(quote.payments[0].reference, "INV-01");
  assert.equal(quote.status, "Accepted");
});

test("rejects zero, negative and over-balance payments", () => {
  const quote = { total: 100, status: "Sent", payments: [] };
  assert.throws(() => recordQuotePayment(quote, 0), RangeError);
  assert.throws(() => recordQuotePayment(quote, -10), RangeError);
  assert.throws(() => recordQuotePayment(quote, 101), RangeError);
  assert.equal(quote.payments.length, 0);
});

test("marks a quote paid when its full balance is received", () => {
  const quote = { total: 250.50, status: "Accepted", payments: [] };
  recordQuotePayment(quote, 100);
  const result = recordQuotePayment(quote, 150.50, { method: "Cash" });
  assert.equal(quote.status, "Paid");
  assert.equal(result.summary.balance, 0);
  assert.equal(result.summary.paid, 250.50);
});

test("sets payment due dates and identifies overdue unpaid balances", () => {
  const quote = { total: 400, status: "Accepted", payments: [] };
  setQuotePaymentDueDate(quote, "2026-12-20");
  assert.equal(isPaymentOverdue(quote, new Date("2026-12-30T12:00:00.000Z")), true);
  recordQuotePayment(quote, 400);
  assert.equal(isPaymentOverdue(quote, new Date("2026-12-30T12:00:00.000Z")), false);
  assert.throws(() => setQuotePaymentDueDate(quote, "20-12-2026"), TypeError);
});

test("summarises received, outstanding and overdue totals", () => {
  const quotes = [
    { total: 100, status: "Accepted", payments: [{ amount: 25 }], paymentDueDate: "2026-12-01" },
    { total: 200, status: "Paid", payments: [] },
    { total: 300, status: "Sent", payments: [] }
  ];
  assert.deepEqual(summarisePayments(quotes, new Date("2026-12-30T12:00:00.000Z")), {
    quoted: 600, received: 225, outstanding: 375, overdue: 75
  });
});

test("treats older manually-paid quotes as paid for balance summaries", () => {
  assert.deepEqual(getPaymentSummary({ total: 120, status: "Paid" }), {
    total: 120, paid: 120, balance: 0, paymentCount: 0
  });
});

test("rejects impossible calendar dates", () => {
  const quote = { total: 100, status: "Sent", payments: [] };
  assert.throws(() => setQuotePaymentDueDate(quote, "2026-02-31"), TypeError);
});

