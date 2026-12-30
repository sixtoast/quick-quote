import test from "node:test";
import assert from "node:assert/strict";
import {
  assessBudget,
  calculateQuote,
  calculateTargetTotal,
  getSellingPrice,
  toNonNegativeNumber
} from "../src/pricing/calculations.js";

test("normalises invalid and negative numeric inputs to zero", () => {
  assert.equal(toNonNegativeNumber("12.5"), 12.5);
  assert.equal(toNonNegativeNumber("-4"), 0);
  assert.equal(toNonNegativeNumber("not a number"), 0);
});

test("applies the prototype's markup rounding rule", () => {
  assert.equal(getSellingPrice({ p: 85 }, 1), 85);
  assert.equal(getSellingPrice({ p: 85 }, 1.1), 94);
});

test("calculates quote subtotal, extras, discount, cost and gross profit", () => {
  const result = calculateQuote({
    items: [{ n: "Cake", p: 100, c: 40 }, { n: "Juice", p: 30, c: 12 }],
    quantities: [2, 1],
    extras: 20,
    discount: 10
  });

  assert.deepEqual(result.lines.map(line => line.lineTotal), [200, 30]);
  assert.equal(result.subtotal, 230);
  assert.equal(result.extras, 20);
  assert.equal(result.discount, 10);
  assert.equal(result.total, 240);
  assert.equal(result.itemCost, 92);
  assert.equal(result.grossProfit, 128);
  assert.equal(result.grossMarginPercent, (128 / 220) * 100);
});

test("discount cannot make the customer total negative", () => {
  const result = calculateQuote({
    items: [{ n: "Service", p: 50, c: 20 }],
    quantities: [1],
    discount: 500
  });

  assert.equal(result.total, 0);
  assert.equal(result.grossProfit, -20);
});

test("does not include unselected items", () => {
  const result = calculateQuote({
    items: [{ n: "A", p: 100, c: 40 }, { n: "B", p: 200, c: 80 }],
    quantities: [0, 2]
  });

  assert.equal(result.lines.length, 1);
  assert.equal(result.subtotal, 400);
  assert.equal(result.itemCost, 160);
});

test("budget assessment distinguishes affordability from profitability", () => {
  assert.deepEqual(
    assessBudget({ budget: 150, extras: 20, itemCost: 100, quotedTotal: 180 }),
    { valid: true, fitsQuote: false, profitable: true, grossProfit: 30 }
  );
  assert.equal(
    assessBudget({ budget: 100, extras: 20, itemCost: 100, quotedTotal: 180 }).profitable,
    false
  );
});

test("target total rounds up and rejects invalid margin values", () => {
  assert.equal(calculateTargetTotal({ itemCost: 100, targetMargin: 0.5, extras: 20 }), 220);
  assert.throws(
    () => calculateTargetTotal({ itemCost: 100, targetMargin: 1 }),
    RangeError
  );
});


test("adds configurable VAT to the customer total without counting it as gross profit", () => {
  const result = calculateQuote({
    items: [{ n: "Service", p: 100, c: 40 }],
    quantities: [1],
    extras: 20,
    discount: 10,
    vatRate: 15
  });
  assert.equal(result.preVatTotal, 110);
  assert.equal(result.vatRate, 15);
  assert.equal(result.vatAmount, 16.5);
  assert.equal(result.total, 126.5);
  assert.equal(result.grossProfit, 70);
  assert.equal(result.grossMarginPercent, (70 / 110) * 100);
});

test("does not add VAT when disabled and clamps invalid VAT rates", () => {
  const base = calculateQuote({
    items: [{ n: "Item", p: 100, c: 20 }],
    quantities: [1]
  });
  assert.equal(base.total, 100);
  assert.equal(base.vatAmount, 0);
  const capped = calculateQuote({
    items: [{ n: "Item", p: 100, c: 20 }],
    quantities: [1],
    vatRate: 150
  });
  assert.equal(capped.vatRate, 100);
  assert.equal(capped.total, 200);
});


test("assesses budget profitability before VAT while checking the full customer total", () => {
  const result = assessBudget({
    budget: 115,
    extras: 0,
    itemCost: 105,
    quotedTotal: 126.5,
    vatRate: 15
  });
  assert.equal(result.fitsQuote, false);
  assert.equal(result.profitable, false);
  assert.equal(result.grossProfit, -5);
});
