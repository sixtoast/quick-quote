import test from "node:test";
import assert from "node:assert/strict";
import { createQuoteSnapshot, QUOTE_SNAPSHOT_VERSION, restoreQuoteDraft, replaceQuoteSnapshot } from "../src/quotes/quote-manager.js";

const calculation = {
  lines: [
    { name: "Cake", quantity: 2, unitPrice: 120, unitCost: 45, lineTotal: 240 },
    { name: "Delivery", quantity: 1, unitPrice: 30, unitCost: 0, lineTotal: 30 }
  ],
  subtotal: 270,
  extras: 30,
  discount: 10,
  total: 290,
  itemCost: 90,
  grossProfit: 170,
  grossMarginPercent: 65.3846153846
};

test("creates a versioned quote snapshot with reproducible line and pricing inputs", () => {
  const quote = createQuoteSnapshot({
    business: { biz: "Bakes by Sam", contact: "hello@example.com", address: "Tsakane, Gauteng", phone: "+27 11 555 0100", email: "hello@example.co.za", vatNumber: "4123456789", bankDetails: { bankName: "Example Bank", accountNumber: "1234567890" } },
    draft: { client: "Ava", dep: 50, mark: 1.2 },
    calculation,
    now: new Date("2026-12-30T10:00:00.000Z"),
    id: "quote-test-123456"
  });

  assert.equal(quote.schemaVersion, QUOTE_SNAPSHOT_VERSION);
  assert.equal(quote.id, "quote-test-123456");
  assert.equal(quote.reference, "QQ-20261230-123456");
  assert.equal(quote.client, "Ava");
  assert.equal(quote.total, 290);
  assert.equal(quote.status, "Sent");
  assert.equal(quote.business.name, "Bakes by Sam");
  assert.equal(quote.business.contact, "hello@example.com");
  assert.equal(quote.business.address, "Tsakane, Gauteng");
  assert.equal(quote.business.phone, "+27 11 555 0100");
  assert.equal(quote.business.email, "hello@example.co.za");
  assert.equal(quote.business.vatNumber, "4123456789");
  assert.deepEqual(quote.business.bankDetails, { bankName: "Example Bank", accountNumber: "1234567890" });
  assert.deepEqual(quote.customer, { name: "Ava" });
  assert.equal(quote.createdAt, "2026-12-30T10:00:00.000Z");
  assert.equal(quote.validUntil, "2027-01-06T10:00:00.000Z");
  assert.deepEqual(quote.items, [
    { name: "Cake", quantity: 2, unitPrice: 120, unitCost: 45, lineTotal: 240, lineCost: 90 },
    { name: "Delivery", quantity: 1, unitPrice: 30, unitCost: 0, lineTotal: 30, lineCost: 0 }
  ]);
  assert.deepEqual(quote.pricing, {
    subtotal: 270,
    extras: 30,
    discount: 10,
    preVatTotal: 290,
    vatRate: 0,
    vatAmount: 0,
    total: 290,
    itemCost: 90,
    grossProfit: 170,
    grossMarginPercent: 65.3846153846,
    depositPercent: 50,
    depositAmount: 145,
    markupMultiplier: 1.2
  });
});

test("snapshot data is independent of later draft and calculation changes", () => {
  const draft = { client: "Ava", dep: 25, mark: 1 };
  const quote = createQuoteSnapshot({
    business: { biz: "Bakes" },
    draft,
    calculation,
    now: new Date("2026-12-30T10:00:00.000Z"),
    id: "independent-123456"
  });
  draft.client = "Someone else";
  calculation.lines[0].unitPrice = 999;
  assert.equal(quote.client, "Ava");
  assert.equal(quote.items[0].unitPrice, 120);
});

test("rejects snapshots without a valid calculation", () => {
  assert.throws(() => createQuoteSnapshot({}), TypeError);
  assert.throws(() => createQuoteSnapshot({ calculation: { lines: "no" } }), TypeError);
});


test("restores an editable draft from a saved snapshot", () => {
  const saved = createQuoteSnapshot({
    business: { biz: "Bakes by Sam" },
    draft: { client: "Ava", dep: 50, mark: 1.5, extra: "30", disc: "10" },
    calculation: {
      ...calculation,
      lines: [{ name: "Cake", quantity: 2, unitPrice: 120, unitCost: 45, lineTotal: 240 }]
    },
    now: new Date("2026-12-30T10:00:00.000Z"),
    id: "restore-test-123456"
  });
  const draft = restoreQuoteDraft(saved);
  assert.equal(draft.client, "Ava");
  assert.equal(draft.dep, 50);
  assert.equal(draft.mark, 1.5);
  assert.equal(draft.vatEnabled, false);
  assert.equal(draft.vatRate, 15);
  assert.equal(draft.extra, "30");
  assert.equal(draft.disc, "10");
  assert.deepEqual(draft.qty, [2]);
  assert.deepEqual(draft.custom, [{ n: "Cake", p: 80, c: 45 }]);
});

test("replaces a saved quote in place while preserving identity and status", () => {
  const original = createQuoteSnapshot({
    business: { biz: "Bakes" },
    draft: { client: "Ava", dep: 25, mark: 1 },
    calculation,
    now: new Date("2026-12-30T10:00:00.000Z"),
    id: "update-test-123456"
  });
  original.status = "Accepted";
  const quotes = [original];
  const revised = createQuoteSnapshot({
    business: { biz: "Bakes" },
    draft: { client: "Ava updated", dep: 50, mark: 1.2 },
    calculation: { ...calculation, total: 310 },
    now: new Date("2026-12-31T10:00:00.000Z"),
    id: original.id
  });
  assert.equal(replaceQuoteSnapshot(quotes, original.id, revised), true);
  assert.equal(quotes.length, 1);
  assert.equal(quotes[0].id, original.id);
  assert.equal(quotes[0].reference, original.reference);
  assert.equal(quotes[0].status, "Accepted");
  assert.equal(quotes[0].createdAt, original.createdAt);
  assert.equal(quotes[0].total, 310);
  assert.equal(quotes[0].client, "Ava updated");
  assert.equal(replaceQuoteSnapshot(quotes, "missing", revised), false);
});

test("does not restore legacy quote records without snapshot data", () => {
  assert.throws(() => restoreQuoteDraft({ client: "Old", total: 100 }), TypeError);
});


test("stores and restores VAT details with the saved quote", () => {
  const quote = createQuoteSnapshot({
    business: { biz: "Bakes" },
    draft: { client: "Ava", dep: 0, mark: 1 },
    calculation: {
      ...calculation,
      preVatTotal: 290,
      vatRate: 15,
      vatAmount: 43.5,
      total: 333.5
    },
    now: new Date("2026-12-30T10:00:00.000Z"),
    id: "vat-quote-123456"
  });
  assert.equal(quote.pricing.vatRate, 15);
  assert.equal(quote.pricing.vatAmount, 43.5);
  assert.equal(quote.total, 333.5);
  const restored = restoreQuoteDraft(quote);
  assert.equal(restored.vatEnabled, true);
  assert.equal(restored.vatRate, 15);
});


test("stores a linked customer ID and contact snapshot", () => {
  const quote = createQuoteSnapshot({
    business: { biz: "Bakes" },
    draft: { client: "Sam" },
    customer: { id: "customer-sam", name: "Sam", phone: "071 123", email: "sam@example.co.za", address: "Tsakane" },
    calculation,
    now: new Date("2026-12-30T10:00:00.000Z"),
    id: "linked-customer-123"
  });
  assert.deepEqual(quote.customer, {
    id: "customer-sam", name: "Sam", phone: "071 123", email: "sam@example.co.za", address: "Tsakane"
  });
  assert.equal(restoreQuoteDraft(quote).customerId, "customer-sam");
});


test("preserves payment history and payment due date when a quote is edited", () => {
  const original = createQuoteSnapshot({
    business: { biz: "Bakes" },
    draft: { client: "Ava" },
    calculation,
    now: new Date("2026-12-30T10:00:00.000Z"),
    id: "payment-preserve-123"
  });
  original.payments = [{ id: "payment-1", amount: 50, date: "2026-12-30T12:00:00.000Z", method: "EFT" }];
  original.paymentDueDate = "2027-01-15";
  const revised = createQuoteSnapshot({
    business: { biz: "Bakes" },
    draft: { client: "Ava" },
    calculation: { ...calculation, total: 310 },
    now: new Date("2026-12-31T10:00:00.000Z"),
    id: original.id
  });
  const quotes = [original];
  assert.equal(replaceQuoteSnapshot(quotes, original.id, revised), true);
  assert.deepEqual(quotes[0].payments, original.payments);
  assert.equal(quotes[0].paymentDueDate, "2027-01-15");
});
