import { createElement } from "./dom.js";
import { VALID_QUOTE_STATUSES } from "../quotes/quote-manager.js";

/** Render saved quote cards. Actions are injected so this view owns no app state. */
export function renderQuoteList({
  document,
  container,
  quotes,
  formatMoney = value => String(value),
  businessName = "My Business",
  onStatusChange = () => {},
  onEdit = () => {},
  onFollowUp = () => {},
  onDelete = () => {}
}) {
  container.replaceChildren();

  if (!quotes.length) {
    container.append(createElement(document, "p", "No saved quotes yet. Make one and tap Save."));
    return container;
  }

  quotes.forEach((quote, index) => {
    const card = createElement(document, "div", null, "card");
    const top = createElement(document, "div", null, "row");
    top.append(
      createElement(document, "b", quote.client || "Client", "grow"),
      createElement(document, "b", formatMoney(quote.total))
    );

    const date = createElement(document, "small", quote.date || "");
    const status = createElement(document, "select");
    status.setAttribute("aria-label", "Status");
    VALID_QUOTE_STATUSES.forEach(value => {
      const option = createElement(document, "option", value);
      option.value = value;
      status.append(option);
    });
    status.value = quote.status;
    status.addEventListener("change", () => onStatusChange(index, status.value));

    const actions = createElement(document, "div", null, "row");
    if (quote.schemaVersion === 1 && quote.id) {
      const edit = createElement(document, "button", "Edit quote", "main alt");
      edit.addEventListener("click", () => onEdit(index, quote));
      actions.append(edit);
    } else {
      const legacyNote = createElement(document, "small", "This older quote can be tracked, but its item details cannot be restored.");
      actions.append(legacyNote);
    }

    const followUp = createElement(document, "button", "Copy follow-up message", "main alt");
    const feedback = createElement(document, "small", "");
    followUp.addEventListener("click", async () => {
      feedback.textContent = "Copying…";
      const result = await onFollowUp(index, quote, businessName);
      feedback.textContent = result?.copied ? "Copied." : "Couldn't copy the follow-up message.";
    });
    const remove = createElement(document, "button", "Delete", "alt");
    remove.addEventListener("click", () => {
      if (remove.dataset.confirmDelete === "true") {
        onDelete(index);
        return;
      }
      remove.dataset.confirmDelete = "true";
      remove.textContent = "Tap again to delete";
    });

    actions.append(followUp, remove);\n    card.append(top, date, status, actions, feedback);
    container.append(card);
  });

  return container;
}
