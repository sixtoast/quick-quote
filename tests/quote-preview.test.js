import test from "node:test";
import assert from "node:assert/strict";
import { createQuoteDetails } from "../src/quotes/quote-format.js";

test("quote details expose all values required by the preview renderer", () => {
  const details = createQuoteDetails({
    business: { biz: "Bakes", contact: "0123" },
    draft: { client: "Sam", extra: 15, disc: 5, dep: 50 },
    calculation: {
      lines: [{ name: "Cake", quantity: 2, unitPrice: 100, lineTotal: 200 }],
      subtotal: 200,
      total: 210
    },
    now: new Date("2026-12-30T12:00:00Z")
  });

  assert.deepEqual(details.lines[0], {
    name: "Cake", quantity: 2, unitPrice: "R100", amount: "R200"
  });
  assert.equal(details.subtotal, "R200");
  assert.equal(details.total, "R210");
  assert.deepEqual(details.adjustments, [
    ["Transport / extras", "R15"],
    ["Discount", "-R5"]
  ]);
  assert.equal(details.deposit, "R105");
});
