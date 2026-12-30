import test from "node:test";
import assert from "node:assert/strict";
import { addExpense, removeExpense, summariseMonth } from "../src/finance/finance-manager.js";

test("validates and records expenses", () => {
  const expenses = [];
  const item = addExpense(expenses, { description: "Fuel", amount: 120.5, date: "2026-12-03", category: "Travel" });
  assert.equal(item.amount, 120.5);
  assert.equal(expenses.length, 1);
  assert.equal(removeExpense(expenses, item.id), true);
  assert.equal(removeExpense(expenses, item.id), false);
  assert.throws(() => addExpense(expenses, { description: "", amount: 1 }), TypeError);
  assert.throws(() => addExpense(expenses, { description: "Bad", amount: -1 }), RangeError);
  assert.throws(() => addExpense(expenses, { description: "Bad date", amount: 1, date: "2026-02-31" }), TypeError);
});

test("reports cash received and expenses by transaction month", () => {
  const report = summariseMonth({
    month: "2026-12",
    quotes: [{ total: 500, status: "Accepted", payments: [
      { date: "2026-12-02", amount: 200 }, { date: "2026-11-30", amount: 100 }
    ] }],
    expenses: [
      { date: "2026-12-04", amount: 50, category: "Travel" },
      { date: "2026-12-05", amount: 25, category: "Stock" },
      { date: "2026-11-30", amount: 90, category: "Travel" }
    ]
  });
  assert.equal(report.received, 200);
  assert.equal(report.expenses, 75);
  assert.equal(report.cashDifference, 125);
  assert.equal(report.outstanding, 200);
  assert.deepEqual(report.expenseBreakdown, { Travel: 50, Stock: 25 });
  const negative = summariseMonth({
    month: "2026-12", quotes: [],
    expenses: [{ date: "2026-12-01", amount: 12 }]
  });
  assert.equal(negative.cashDifference, -12);
});
