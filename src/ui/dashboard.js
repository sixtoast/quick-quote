import { createElement } from "./dom.js";
import { summariseQuotes } from "../quotes/quote-manager.js";
import { summarisePayments } from "../payments/payment-manager.js";

/** Render the prototype's won total, latest-quote bars and summary cards. */
export function renderQuoteDashboard({
  document,
  hero,
  stats,
  quotes,
  formatMoney = value => String(value)
}) {
  const summary = summariseQuotes(quotes);
  const payments = summarisePayments(quotes);
  hero.replaceChildren();
  stats.replaceChildren();

  hero.append(
    createElement(document, "small", "Won so far"),
    createElement(document, "b", formatMoney(summary.wonTotal))
  );

  const latest = quotes.slice(0, 8).reverse();
  const maximum = Math.max(1, ...latest.map(quote => Number(quote.total) || 0));
  const bars = createElement(document, "div", null, "bars");
  bars.setAttribute("aria-hidden", "true");

  latest.forEach(quote => {
    const won = quote.status === "Accepted" || quote.status === "Paid";
    const bar = createElement(document, "i", null, won ? "won" : "");
    bar.style.height = Math.max(0, Number(quote.total) || 0) / maximum * 100 + "%";
    bars.append(bar);
  });

  hero.append(
    bars,
    createElement(document, "small", quotes.length
      ? "Your latest quotes. Gold bars are won."
      : "Save a quote to see it here.")
  );

  [
    ["Quoted", formatMoney(summary.quotedTotal)],
    ["Received", formatMoney(payments.received)],
    ["Outstanding", formatMoney(payments.outstanding)],
    ["Overdue", formatMoney(payments.overdue)],
    ["Win rate", summary.winRatePercent + "%"]
  ].forEach(([label, value]) => {
    const card = createElement(document, "div", label);
    card.prepend(createElement(document, "b", value));
    stats.append(card);
  });

  return summary;
}
