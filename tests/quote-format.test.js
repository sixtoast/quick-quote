import test from "node:test";
import assert from "node:assert/strict";
import { createQuoteDetails, formatRand, formatWhatsAppMessage } from "../src/quotes/quote-format.js";

const calculation = {
  lines: [{ name: "Cake", quantity: 2, unitPrice: 100, lineTotal: 200 }],
  subtotal: 200,
  total: 215,
  itemCost: 80,
  grossProfit: 120
};

test("formats rand values using the prototype's currency style", () => {
  assert.equal(formatRand(1200), "R1,200");
  assert.equal(formatRand(12.5), "R12.50");
});

test("builds a quote document with a seven-day validity date", () => {
  const details = createQuoteDetails({
    business: { biz: "Bakes", contact: "0123" },
    draft: { client: "Sam", extra: "15", disc: "0", dep: 50 },
    calculation,
    now: new Date("2026-12-30T12:00:00Z")
  });

  assert.equal(details.business, "Bakes");
  assert.equal(details.client, "Sam");
  assert.equal(details.validUntil, "6 January 2027");
  assert.deepEqual(details.adjustments, [["Transport / extras", "R15"]]);
  assert.equal(details.deposit, "R107.50");
  assert.equal(details.lines[0].amount, "R200");
});

test("formats the same quote details as a WhatsApp message", () => {
  const details = createQuoteDetails({
    business: { biz: "Bakes" },
    draft: { client: "Sam" },
    calculation,
    now: new Date("2026-12-30T12:00:00Z")
  });
  const message = formatWhatsAppMessage(details);

  assert.match(message, /\*Bakes\*/);
  assert.match(message, /Quote for Sam/);
  assert.match(message, /2 x R100 = R200/);
  assert.match(message, /\*TOTAL: R215\*/);
});


test("shows VAT as a separate line in customer-facing quote details", () => {
  const details = createQuoteDetails({
    business: { biz: "Bakes" },
    draft: { client: "Sam" },
    calculation: {
      ...calculation,
      preVatTotal: 200,
      vatRate: 15,
      vatAmount: 30,
      total: 230
    },
    now: new Date("2026-12-30T12:00:00Z")
  });
  assert.deepEqual(details.adjustments, [["VAT (15%)", "R30"]]);
  assert.equal(details.total, "R230");
  assert.match(formatWhatsAppMessage(details), /VAT \(15%\): R30/);
  assert.match(formatWhatsAppMessage(details), /\*TOTAL: R230\*/);
});


test("includes configured South African business and EFT details in customer messages", () => {
  const details = createQuoteDetails({
    business: {
      biz: "Studio",
      phone: "+27 11 555 0100",
      email: "hello@example.co.za",
      address: "Tsakane, Gauteng",
      vatNumber: "4123456789",
      bankDetails: {
        bankName: "Example Bank",
        accountName: "Studio CC",
        accountNumber: "1234567890",
        branchCode: "123456",
        accountType: "Business current",
        paymentReference: "Use your quote reference"
      }
    },
    draft: { client: "Sam" },
    calculation,
    now: new Date("2026-12-30T12:00:00Z")
  });
  assert.equal(details.contact, "+27 11 555 0100 · hello@example.co.za");
  assert.equal(details.address, "Tsakane, Gauteng");
  const message = formatWhatsAppMessage(details);
  assert.match(message, /VAT number: 4123456789/);
  assert.match(message, /Account number: 1234567890/);
  assert.match(message, /Branch code: 123456/);
  assert.match(message, /Reference: Use your quote reference/);
});
