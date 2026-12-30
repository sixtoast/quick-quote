import { createElement } from "./dom.js";
import { VALID_QUOTE_STATUSES } from "../quotes/quote-manager.js";
import { getPaymentSummary, isPaymentOverdue } from "../payments/payment-manager.js";

/** Render saved quotes with payment ledger controls. */
export function renderQuoteList({
  document,
  container,
  quotes,
  formatMoney = value => String(value),
  businessName = "My Business",
  onStatusChange = () => {},
  onEdit = () => {},
  onFollowUp = () => {},
  onPaymentReminder = () => "",
  onRecordPayment = () => {},
  onDueDateChange = () => {},
  onDelete = () => {}
}) {
  container.replaceChildren();

  if (!quotes.length) {
    container.append(createElement(document, "p", "No saved quotes yet. Make one and tap Save."));
    return container;
  }

  quotes.forEach((quote, index) => {
    const card = createElement(document, "article", null, "card saved-quote-card");
    const top = createElement(document, "div", null, "row");
    top.append(
      createElement(document, "b", quote.client || "Client", "grow"),
      createElement(document, "b", formatMoney(quote.total))
    );

    const date = createElement(document, "small", (quote.reference ? quote.reference + " · " : "") + (quote.date || ""));
    const status = createElement(document, "select");
    status.setAttribute("aria-label", "Quote status");
    VALID_QUOTE_STATUSES.forEach(value => {
      const option = createElement(document, "option", value);
      option.value = value;
      status.append(option);
    });
    status.value = quote.status;
    status.addEventListener("change", () => onStatusChange(index, status.value));

    const summary = getPaymentSummary(quote);
    const paymentPanel = createElement(document, "section", null, "quote-payment-panel");
    const paymentHeading = createElement(document, "div", null, "quote-payment-heading");
    paymentHeading.append(
      createElement(document, "b", "Payment tracking"),
      createElement(document, "span", isPaymentOverdue(quote) ? "Overdue" : summary.balance <= 0 ? "Settled" : "Outstanding", isPaymentOverdue(quote) ? "payment-state overdue" : "payment-state")
    );
    const paymentMetrics = createElement(document, "div", null, "quote-payment-metrics");
    [
      ["Received", formatMoney(summary.paid)],
      ["Balance", formatMoney(summary.balance)]
    ].forEach(([label, value]) => {
      const metric = createElement(document, "div");
      metric.append(createElement(document, "small", label), createElement(document, "b", value));
      paymentMetrics.append(metric);
    });

    const paymentControls = createElement(document, "div", null, "quote-payment-controls");
    const amountField = createElement(document, "label", "Record payment (R)");
    const amountInput = createElement(document, "input");
    amountInput.type = "number";
    amountInput.min = "0.01";
    amountInput.step = "0.01";
    amountInput.max = String(summary.balance);
    amountInput.inputMode = "decimal";
    amountInput.placeholder = "Amount received";
    amountInput.setAttribute("aria-label", "Payment amount in rand");
    amountField.append(amountInput);
    const methodField = createElement(document, "label", "Method");
    const methodInput = createElement(document, "select");
    ["EFT", "Cash", "Card", "Other"].forEach(value => {
      const option = createElement(document, "option", value);
      option.value = value;
      methodInput.append(option);
    });
    methodField.append(methodInput);
    const recordButton = createElement(document, "button", "Add payment", "main alt");
    recordButton.disabled = summary.balance <= 0;
    recordButton.addEventListener("click", () => {
      const value = Number(amountInput.value);
      if (!Number.isFinite(value) || value <= 0) {
        feedback.textContent = "Enter a payment amount greater than zero.";
        return;
      }
      const result = onRecordPayment(index, value, methodInput.value);
      feedback.textContent = result?.ok
        ? "Payment recorded. Remaining balance: " + formatMoney(result.summary.balance) + "."
        : result?.message || "The payment could not be recorded.";
      if (result?.ok) amountInput.value = "";
    });
    paymentControls.append(amountField, methodField, recordButton);

    const dueField = createElement(document, "label", "Payment due date");
    const dueInput = createElement(document, "input");
    dueInput.type = "date";
    dueInput.value = quote.paymentDueDate || "";
    dueInput.addEventListener("change", () => onDueDateChange(index, dueInput.value));
    dueField.append(dueInput);

    const feedback = createElement(document, "small", "", "payment-feedback");
    const paymentHistory = createElement(document, "details", null, "payment-history");
    const paymentSummary = createElement(document, "summary", "Payment history (" + summary.paymentCount + ")");
    const paymentRows = createElement(document, "div", null, "payment-history-list");
    (quote.payments || []).forEach(payment => {
      const row = createElement(document, "div", null, "payment-history-row");
      const detail = createElement(document, "span", new Date(payment.date).toLocaleDateString("en-GB") + " · " + (payment.method || "Other"));
      row.append(detail, createElement(document, "b", formatMoney(payment.amount)));
      paymentRows.append(row);
    });
    if (!summary.paymentCount) paymentRows.append(createElement(document, "small", "No individual payments recorded yet."));
    paymentHistory.append(paymentSummary, paymentRows);
    paymentPanel.append(paymentHeading, paymentMetrics, paymentControls, dueField, feedback, paymentHistory);

    const actions = createElement(document, "div", null, "row quote-actions");
    if (quote.schemaVersion === 1 && quote.id) {
      const edit = createElement(document, "button", "Edit quote", "main alt");
      edit.addEventListener("click", () => onEdit(index, quote));
      actions.append(edit);
    } else {
      actions.append(createElement(document, "small", "This older quote can be tracked, but its item details cannot be restored."));
    }

    const followUp = createElement(document, "button", "Copy follow-up message", "main alt");
    const followFeedback = createElement(document, "small", "");
    followUp.addEventListener("click", async () => {
      followFeedback.textContent = "Copying…";
      const result = await onFollowUp(index, quote, businessName);
      followFeedback.textContent = result?.copied ? "Copied." : "Couldn't copy the follow-up message.";
    });
    actions.append(followUp);
    const reminderUrl = onPaymentReminder(index, quote, summary);
    if (reminderUrl) {
      const reminder = createElement(document, "a", "WhatsApp payment reminder", "btn main alt");
      reminder.href = reminderUrl;
      reminder.target = "_blank";
      reminder.rel = "noopener noreferrer";
      actions.append(reminder);
    }
    const remove = createElement(document, "button", "Delete", "alt");
    remove.addEventListener("click", () => {
      if (remove.dataset.confirmDelete === "true") {
        onDelete(index);
        return;
      }
      remove.dataset.confirmDelete = "true";
      remove.textContent = "Tap again to delete";
    });

    actions.append(remove);
    card.append(top, date, status, paymentPanel, actions, followFeedback);
    container.append(card);
  });

  return container;
}
