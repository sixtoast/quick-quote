import test from "node:test";
import assert from "node:assert/strict";
import { BUSINESS_PRESENTATION, BUSINESS_TYPES, createBusinessCatalog } from "../src/data/business-templates.js";
import { VALID_QUOTE_STATUSES, summariseQuotes } from "../src/quotes/quote-manager.js";
import { APP_SCREENS } from "../src/ui/navigation.js";

test("every business type has a matching presentation entry", () => {
  assert.deepEqual(Object.keys(BUSINESS_PRESENTATION).sort(), [...BUSINESS_TYPES].sort());
  assert.ok(BUSINESS_TYPES.includes("Caterer"));
  assert.ok(BUSINESS_TYPES.includes("Other"));
});

test("catalogue factory returns independent item objects", () => {
  const first = createBusinessCatalog();
  const second = createBusinessCatalog();
  first.Caterer[0].n = "Changed";
  assert.equal(second.Caterer[0].n, "Chicken plate");
});

test("saved quote statuses and summary metrics match the original interface", () => {
  assert.deepEqual(VALID_QUOTE_STATUSES, ["Sent", "Accepted", "Paid", "Declined"]);
  assert.deepEqual(summariseQuotes([]), {
    count: 0, quotedTotal: 0, wonTotal: 0, winRatePercent: 0
  });
});

test("navigation includes all dedicated workspace screens", () => {
  assert.deepEqual(APP_SCREENS, ["list", "setup", "build", "send", "customers", "quotes", "payments", "expenses", "reports", "settings"]);
});
