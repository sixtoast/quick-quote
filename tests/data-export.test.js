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
  assert.ok(csv.startsWith("\uFEFF"));
});

test("exports quote, payment and expense ledgers", () => {
  assert.match(quotesToCSV([{ reference: "Q1", client: "A", total: 10 }]), /Q1/);
  assert.match(paymentsToCSV([{ reference: "Q1", client: "A", payments: [{ date: "2026-12-01", amount: 5 }] }]), /Q1/);
  assert.match(expensesToCSV([{ description: "Fuel", amount: 3 }]), /Fuel/);
});


test("rejects malformed records inside an otherwise valid backup", () => {
  const backup = createBusinessBackup(business, new Date("2026-12-30T12:00:00Z"));
  const badQuote = structuredClone(backup);
  badQuote.business.quotes = [{ client: "A", total: 100, payments: [{ amount: -1 }] }];
  assert.throws(() => restoreBusinessBackup(badQuote), /invalid saved quote or payment/);

  const badCustomer = structuredClone(backup);
  badCustomer.business.customers = [{ phone: "0712345678" }];
  assert.throws(() => restoreBusinessBackup(badCustomer), /invalid customer/);

  const badExpense = structuredClone(backup);
  badExpense.business.expenses = [{ description: "Fuel", amount: -20, date: "2026-12-30" }];
  assert.throws(() => restoreBusinessBackup(badExpense), /invalid expense/);

  const badCatalogue = structuredClone(backup);
  badCatalogue.business.cats = { Catering: [{ n: "Cake", p: -1, c: 10 }] };
  assert.throws(() => restoreBusinessBackup(badCatalogue), /invalid product or service catalogue/);
});

test("accepts legacy quote records without snapshot or payment arrays", () => {
  const legacy = createBusinessBackup({
    ...business,
    quotes: [{ client: "Legacy customer", total: 250, status: "Paid", date: "30/12/2026" }]
  });
  assert.equal(restoreBusinessBackup(legacy).quotes[0].total, 250);
});

test("rejects backups with missing or invalid export timestamps", () => {
  const backup = createBusinessBackup(business);
  assert.throws(() => validateBusinessBackup({ ...backup, exportedAt: "not-a-date" }), TypeError);
  assert.throws(() => validateBusinessBackup({ ...backup, exportedAt: undefined }), TypeError);
});
