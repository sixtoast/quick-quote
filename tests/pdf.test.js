import test from "node:test";
import assert from "node:assert/strict";
import { createQuotePdf } from "../src/services/pdf.js";

const details = {
  business: "Bakes",
  contact: "0123456789",
  client: "Sam",
  date: "30 December 2026",
  validUntil: "6 January 2027",
  lines: [{ name: "Cake", quantity: 2, unitPrice: "R100", amount: "R200" }],
  subtotal: "R200",
  adjustments: [["Transport / extras", "R15"]],
  total: "R215",
  depositPercent: 50,
  deposit: "R107.50"
};

test("generates a PDF blob with quote content and PDF signature", async () => {
  const blob = createQuotePdf(details, (text, size, bold) =>
    String(text).length * size * (bold ? 0.56 : 0.5)
  );
  assert.equal(blob.type, "application/pdf");
  const output = await blob.text();
  assert.ok(output.startsWith("%PDF-1.4"));
  assert.match(output, /Bakes/);
  assert.match(output, /Cake/);
  assert.match(output, /TOTAL/);
  assert.match(output, /6 January 2027/);
  assert.match(output, /%%EOF/);
});

test("requires quote details and a text measurement function", () => {
  assert.throws(() => createQuotePdf(null, () => 1), TypeError);
  assert.throws(() => createQuotePdf(details), TypeError);
});


test("adds configured business and EFT details to PDF output", async () => {
  const blob = createQuotePdf({
    ...details,
    address: "Tsakane, Gauteng",
    vatNumber: "4123456789",
    payment: {
      bankName: "Example Bank",
      accountName: "Studio CC",
      accountNumber: "1234567890",
      branchCode: "123456",
      accountType: "Business current",
      paymentReference: "Use quote reference"
    }
  }, (text, size, bold) => String(text).length * size * (bold ? 0.56 : 0.5));
  const output = await blob.text();
  assert.match(output, /Tsakane, Gauteng/);
  assert.match(output, /VAT number: 4123456789/);
  assert.match(output, /EFT PAYMENT DETAILS/);
  assert.match(output, /Account number: 1234567890/);
});
