import { createElement } from "./dom.js";
import { getCustomerHistory, searchCustomers } from "../customers/customer-manager.js";

export function renderCustomerList({
  document,
  container,
  customers = [],
  quotes = [],
  query = "",
  formatMoney = value => String(value),
  onEdit = () => {},
  onDelete = () => {},
  onSelect = () => {}
}) {
  container.replaceChildren();
  const records = searchCustomers(customers, query);
  if (!records.length) {
    container.append(createElement(document, "p", query ? "No customers match your search." : "No customers saved yet. Add your first customer above."));
    return container;
  }
  records.forEach(customer => {
    const history = getCustomerHistory(customer, quotes);
    const card = createElement(document, "article", null, "card customer-card");
    const info = createElement(document, "div", null, "customer-info");
    info.append(createElement(document, "h3", customer.name));
    if (customer.phone) info.append(createElement(document, "p", customer.phone));
    if (customer.email) info.append(createElement(document, "p", customer.email));
    if (customer.address) info.append(createElement(document, "p", customer.address));
    if (customer.notes) info.append(createElement(document, "small", customer.notes));
    const metrics = createElement(document, "div", null, "customer-metrics");
    metrics.append(
      createElement(document, "b", String(history.count)),
      createElement(document, "span", "Quotes"),
      createElement(document, "b", formatMoney(history.total)),
      createElement(document, "span", "Quoted"),
      createElement(document, "b", formatMoney(history.paid)),
      createElement(document, "span", "Paid")
    );
    const historyDetails = createElement(document, "details", null, "customer-history");
    const historySummary = createElement(document, "summary", "View quote history (" + history.count + ")");
    const historyList = createElement(document, "div", null, "customer-history-list");
    history.quotes.forEach(quote => {
      const row = createElement(document, "div", null, "customer-history-row");
      const description = createElement(document, "div", null, "customer-history-description");
      description.append(
        createElement(document, "b", quote.reference || "Saved quote"),
        createElement(document, "small", (quote.date || "") + " · " + (quote.status || "Sent"))
      );
      row.append(description, createElement(document, "b", formatMoney(quote.total)));
      historyList.append(row);
    });
    if (!history.count) {
      historyList.append(createElement(document, "small", "No quotes have been saved for this customer yet."));
    }
    historyDetails.append(historySummary, historyList);

    const actions = createElement(document, "div", null, "row customer-actions");
    const select = createElement(document, "button", "Create quote", "main alt");
    select.addEventListener("click", () => onSelect(customer));
    const edit = createElement(document, "button", "Edit", "alt");
    edit.addEventListener("click", () => onEdit(customer));
    const remove = createElement(document, "button", "Delete", "alt");
    remove.addEventListener("click", () => {
      if (remove.dataset.confirmDelete === "true") onDelete(customer);
      else {
        remove.dataset.confirmDelete = "true";
        remove.textContent = "Tap again to delete";
      }
    });
    actions.append(select, edit, remove);
    card.append(info, metrics, historyDetails, actions);
    container.append(card);
  });
  return container;
}
