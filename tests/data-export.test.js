import test from "node:test";
import assert from "node:assert/strict";
import {
  createBusinessBackup, validateBusinessBackup, restoreBusinessBackup,
  quotesToCSV, customersToCSV, paymentsToCSV, expensesToCSV
} from "../src/services/data-export.js";

const business = { biz: "Test", cats: {}, quotes: [], customers: [], expenses: [], bankDetails: { accountNumber: "123" } };

test("creates and validates a complete versioned backup", () => {
  const backup = createBusinessBackup(business, new Date("2026-12-30T12:00:00Z"));
  assert.equal(backup.schemaVersion, 1);
  assert.deepEqual(restoreBusinessBackup(backup), business);
  assert.throws(() => validateBusinessBackup({ ...backup, schemaVersion: 99 }), TypeError);
  assert.throws(() => validateBusinessBackup({ ...backup, business: { ...business, expenses: null } }), TypeError);
});

test("CSV escapes quotes and protects spreadsheet formulas", () => {
  const csv = customersToCSV([{ name: '=HYPERLINK("x")', phone: '071,123', notes: "said \"hello\"" }]);
  assert.match(csv, /'=HYPERLINK/);
  assert.match(csv, /""hello""/);
  assert.match(csv, /071,123/);
  assert.ok(csv.startsWith("\\uFEFF"));
});

test("exports quote, payment and expense ledgers", () => {
  assert.match(quotesToCSV([{ reference: "Q1", client: "A", total: 10 }]), /Q1/);
  assert.match(paymentsToCSV([{ reference: "Q1", client: "A", payments: [{ date: "2026-12-01", amount: 5 }] }]), /Q1/);
  assert.match(expensesToCSV([{ description: "Fuel", amount: 3 }]), /Fuel/);
});
