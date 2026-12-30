import test from "node:test";
import assert from "node:assert/strict";
import {
  createSavedQuote,
  isValidQuoteStatus,
  removeQuote,
  summariseQuotes,
  updateQuoteStatus
} from "../src/quotes/quote-manager.js";

test("creates the legacy saved-quote record shape", () => {
  assert.deepEqual(
    createSavedQuote({ client: "Sam", total: "125.5", date: new Date("2026-12-30T12:00:00Z") }),
    { client: "Sam", total: 125.5, status: "Sent", date: "30/12/2026" }
  );
});

test("accepts only the prototype's four statuses", () => {
  assert.equal(isValidQuoteStatus("Sent"), true);
  assert.equal(isValidQuoteStatus("Paid"), true);
  assert.equal(isValidQuoteStatus("Expired"), false);
});

test("updates a quote status without changing its other fields", () => {
  const quotes = [{ client: "Sam", total: 100, status: "Sent", date: "30/12/2026" }];
  assert.equal(updateQuoteStatus(quotes, 0, "Accepted"), true);
  assert.deepEqual(quotes[0], {
    client: "Sam", total: 100, status: "Accepted", date: "30/12/2026"
  });
  assert.equal(updateQuoteStatus(quotes, 4, "Paid"), false);
  assert.throws(() => updateQuoteStatus(quotes, 0, "Expired"), RangeError);
});

test("removes only a valid indexed quote", () => {
  const quotes = [{ total: 10 }, { total: 20 }];
  assert.equal(removeQuote(quotes, 0), true);
  assert.deepEqual(quotes, [{ total: 20 }]);
  assert.equal(removeQuote(quotes, -1), false);
});

test("summarises quoted totals, won totals and win rate", () => {
  assert.deepEqual(summariseQuotes([
    { total: 100, status: "Sent" },
    { total: 250, status: "Accepted" },
    { total: 50, status: "Paid" },
    { total: 75, status: "Declined" }
  ]), {
    count: 4, quotedTotal: 475, wonTotal: 300, winRatePercent: 50
  });
});
