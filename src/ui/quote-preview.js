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
  if (details.depositPercent) {
    line("Deposit to book (" + details.depositPercent + "%)", details.deposit, "qd");
  }
  container.append(createElement(document, "p", "Valid until " + details.validUntil + "."));
  return container;
}
