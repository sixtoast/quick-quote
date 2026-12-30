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
    card.append(info, metrics, actions);
    container.append(card);
  });
  return container;
}
