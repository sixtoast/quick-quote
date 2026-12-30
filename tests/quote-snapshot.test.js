import test from "node:test";
import assert from "node:assert/strict";
import { createQuoteSnapshot, QUOTE_SNAPSHOT_VERSION } from "../src/quotes/quote-manager.js";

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
    business: { biz: "Bakes by Sam", contact: "hello@example.com" },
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
