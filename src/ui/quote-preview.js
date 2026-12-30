import { createElement } from "./dom.js";

/** Render a quote from the shared quote-details view model. */
export function renderQuotePreview({ document, container, details }) {
  container.replaceChildren();

  const line = (label, value, className = "") => {
    const row = createElement(document, "div", null, "ql " + className);
    row.append(
      createElement(document, "span", label, "grow"),
      createElement(document, "span", value)
    );
    container.append(row);
  };

  container.append(createElement(document, "div", details.business, "qbiz"));
  if (details.contact) container.append(createElement(document, "small", details.contact));
  if (details.address) container.append(createElement(document, "small", details.address));
  if (details.vatNumber) container.append(createElement(document, "small", "VAT number: " + details.vatNumber));
  container.append(
    createElement(document, "p", "Quote for " + details.client),
    createElement(document, "small", details.date),
    createElement(document, "hr")
  );

  details.lines.forEach(item => {
    line(item.name, item.amount);
    container.append(createElement(
      document, "small", item.quantity + " x " + item.unitPrice
    ));
  });

  container.append(createElement(document, "hr"));
  if (details.adjustments.length) {
    line("Subtotal", details.subtotal);
    details.adjustments.forEach(([label, value]) => line(label, value));
    container.append(createElement(document, "hr"));
  }

  line("Total", details.total, "qt");
  if (Object.values(details.payment || {}).some(Boolean)) {
    container.append(createElement(document, "hr"));
    container.append(createElement(document, "b", "EFT PAYMENT DETAILS"));
    [
      ["Bank", details.payment.bankName],
      ["Account holder", details.payment.accountName],
      ["Account number", details.payment.accountNumber],
      ["Branch code", details.payment.branchCode],
      ["Account type", details.payment.accountType],
      ["Reference", details.payment.paymentReference]
    ].forEach(([label, value]) => { if (value) line(label, value); });
  }
  if (details.depositPercent) {
    line("Deposit to book (" + details.depositPercent + "%)", details.deposit, "qd");
  }
  container.append(createElement(document, "p", "Valid until " + details.validUntil + "."));
  return container;
}
