import { toNonNegativeNumber } from "../pricing/calculations.js";

export function formatRand(value) {
  const amount = Math.round(Number(value) * 100) / 100;
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const decimals = Number.isInteger(safeAmount) ? 0 : 2;
  return "R" + safeAmount.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

function formatDate(date) {
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

/** Build the shared quote data used by preview, WhatsApp and PDF renderers. */
export function createQuoteDetails({ business = {}, draft = {}, calculation, now = new Date() } = {}) {
  if (!calculation) throw new TypeError("A quote calculation is required");

  const validUntil = new Date(now);
  validUntil.setDate(validUntil.getDate() + 7);

  const extras = toNonNegativeNumber(draft.extra);
  const discount = toNonNegativeNumber(draft.disc);
  const adjustments = [];

  if (extras) adjustments.push(["Transport / extras", formatRand(extras)]);
  if (discount) adjustments.push(["Discount", "-" + formatRand(discount)]);
  const vatRate = Number(calculation.vatRate) || 0;
  const vatAmount = Number(calculation.vatAmount) || 0;
  if (vatRate > 0 && vatAmount > 0) adjustments.push(["VAT (" + vatRate + "%)", formatRand(vatAmount)]);

  return {
    business: business.biz || "My Business",
    contact: [business.phone, business.email].filter(Boolean).join(" · ") || String(business.contact || "").trim(),
    address: String(business.address || "").trim(),
    vatNumber: String(business.vatNumber || "").trim(),
    payment: {
      bankName: String(business.bankDetails?.bankName || "").trim(),
      accountName: String(business.bankDetails?.accountName || "").trim(),
      accountNumber: String(business.bankDetails?.accountNumber || "").trim(),
      branchCode: String(business.bankDetails?.branchCode || "").trim(),
      accountType: String(business.bankDetails?.accountType || "").trim(),
      paymentReference: String(business.bankDetails?.paymentReference || "").trim()
    },
    client: draft.client || "Client",
    date: formatDate(now),
    validUntil: formatDate(validUntil),
    lines: calculation.lines.map(line => ({
      name: line.name,
      quantity: line.quantity,
      unitPrice: formatRand(line.unitPrice),
      amount: formatRand(line.lineTotal)
    })),
    subtotal: formatRand(calculation.subtotal),
    vatRate,
    vatAmount: formatRand(vatAmount),
    adjustments,
    total: formatRand(calculation.total),
    depositPercent: Number(draft.dep) || 0,
    deposit: draft.dep ? formatRand(calculation.total * Number(draft.dep) / 100) : ""
  };
}

export function formatWhatsAppMessage(details) {
  return [
    "*" + details.business + "*",
    details.contact || null,
    details.address || null,
    details.vatNumber ? "VAT number: " + details.vatNumber : null,
    "",
    "*Quote for " + details.client + "*",
    details.date,
    "",
    "*Items*",
    ...details.lines.map(line =>
      "• " + line.name + "\n   " + line.quantity + " x " + line.unitPrice + " = " + line.amount
    ),
    "",
    ...(details.adjustments.length
      ? ["Subtotal: " + details.subtotal, ...details.adjustments.map(([label, value]) => label + ": " + value), ""]
      : []),
    "*TOTAL: " + details.total + "*",
    details.depositPercent
      ? "Deposit to book (" + details.depositPercent + "%): " + details.deposit
      : null,
    ...(Object.values(details.payment || {}).some(Boolean)
      ? [
          "",
          "*EFT PAYMENT DETAILS*",
          details.payment.bankName ? "Bank: " + details.payment.bankName : null,
          details.payment.accountName ? "Account holder: " + details.payment.accountName : null,
          details.payment.accountNumber ? "Account number: " + details.payment.accountNumber : null,
          details.payment.branchCode ? "Branch code: " + details.payment.branchCode : null,
          details.payment.accountType ? "Account type: " + details.payment.accountType : null,
          details.payment.paymentReference ? "Reference: " + details.payment.paymentReference : null
        ]
      : []),
    "",
    "Valid until " + details.validUntil + "."
  ].filter(value => value !== null).join("\n");
}
