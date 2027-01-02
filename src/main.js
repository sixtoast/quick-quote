import { BUSINESS_PRESENTATION, BUSINESS_TYPES } from "./data/business-templates.js";
import { createAppState } from "./core/state.js";
import { calculateQuote, assessBudget, getSellingPrice, toNonNegativeNumber } from "./pricing/calculations.js";
import { createQuoteDetails, formatRand, formatWhatsAppMessage } from "./quotes/quote-format.js";
import { createQuoteSnapshot, removeQuote, updateQuoteStatus, restoreQuoteDraft, replaceQuoteSnapshot } from "./quotes/quote-manager.js";
import { buildWhatsAppUrl } from "./services/whatsapp.js";
import { copyText } from "./services/clipboard.js";
import { createQuotePdf } from "./services/pdf.js";
import { downloadPdf } from "./services/pdf-download.js";
import { renderBusinessEditor, renderBusinessTypes } from "./ui/business-setup.js";
import { renderQuoteItems } from "./ui/quote-items.js";
import { renderQuotePreview } from "./ui/quote-preview.js";
import { renderQuoteList } from "./ui/quote-list.js";
import { renderQuoteDashboard } from "./ui/dashboard.js";
import { createNavigationController } from "./ui/navigation.js";
import { findCustomer, upsertCustomer, removeCustomer } from "./customers/customer-manager.js";
import { renderCustomerList } from "./ui/customer-list.js";
import { getPaymentSummary, recordQuotePayment, setQuotePaymentDueDate, summarisePayments } from "./payments/payment-manager.js";
import { addExpense, removeExpense, summariseMonth } from "./finance/finance-manager.js";
import { createBusinessBackup, restoreBusinessBackup, quotesToCSV, customersToCSV, paymentsToCSV, expensesToCSV } from "./services/data-export.js";

const documentRef = globalThis.document;
if (!documentRef) throw new Error("Quick Quote requires a browser document");

const $ = id => {
  const node = documentRef.getElementById(id);
  if (!node) throw new Error("Missing required Quick Quote element: #" + id);
  return node;
};

let browserStorage = null;
try {
  const nativeStorage = globalThis.localStorage;
  const pilotUserId = globalThis.QuickQuotePilot?.userId;
  browserStorage = pilotUserId
    ? {
        getItem: key => nativeStorage.getItem("qq_pilot_workspace_" + pilotUserId),
        setItem: (key, value) => nativeStorage.setItem("qq_pilot_workspace_" + pilotUserId, value)
      }
    : nativeStorage;
} catch { /* Storage can be disabled by the browser. */ }
const app = createAppState(browserStorage);
const business = app.business;
const draft = app.quote;
let activeEditingQuoteId = null;
let activeEditingCustomerId = null;
business.ready = Boolean(business.ready);
business.contact ??= "";
business.vatEnabled ??= false;
business.vatRate ??= 15;
business.address ??= "";
business.phone ??= "";
business.email ??= "";
business.vatNumber ??= "";
business.bankDetails ??= {};
business.quotes ??= [];
business.customers ??= [];
business.expenses ??= [];
if (!business.cats[business.type]) business.type = BUSINESS_TYPES[0];

const catalogue = () => business.cats[business.type] || [];
const allItems = () => catalogue().concat(draft.custom);
const calculate = () => calculateQuote({
  items: allItems(),
  quantities: draft.qty,
  markup: draft.mark,
  extras: draft.extra,
  discount: draft.disc,
  vatRate: business.vatEnabled ? business.vatRate : 0
});
const persist = () => {
  const result = app.persist();
  const warning = documentRef.getElementById("storageStatus");
  if (warning) {
    if (result.saved) {
      warning.hidden = true;
      warning.textContent = "";
      warning.dataset.state = "";
    } else {
      warning.hidden = false;
      warning.dataset.state = "error";
      warning.textContent = result.reason === "quota"
        ? "Changes are not saved: this device's browser storage is full. Export a backup before clearing any data."
        : result.reason === "invalid-existing-data"
          ? "Existing business data could not be read. It has been left untouched to prevent accidental data loss. Do not clear this site's browser data."
          : "Changes are not saved: browser storage is unavailable. Check browser privacy settings and export a backup if possible.";
    }
  }
  return result;
};
const setMessage = value => { $("msg").textContent = value; };

function renderSetup() {
  $("biz").value = business.biz || "";
  $("contact").value = business.contact || "";
  $("vatEnabled").checked = Boolean(business.vatEnabled);
  $("vatRate").value = String(business.vatRate);
  $("bizAddress").value = business.address;
  $("bizPhone").value = business.phone;
  $("bizEmail").value = business.email;
  $("vatNumber").value = business.vatNumber;
  $("bankName").value = business.bankDetails.bankName || "";
  $("accountName").value = business.bankDetails.accountName || "";
  $("accountNumber").value = business.bankDetails.accountNumber || "";
  $("branchCode").value = business.bankDetails.branchCode || "";
  $("accountType").value = business.bankDetails.accountType || "";
  $("paymentReference").value = business.bankDetails.paymentReference || "";
  $("badge").textContent = business.type.slice(0, 1);

  renderBusinessTypes({
    document: documentRef,
    container: $("types"),
    types: BUSINESS_TYPES,
    selectedType: business.type,
    presentation: BUSINESS_PRESENTATION,
    onSelect(type) {
      if (type === business.type) return;
      business.type = type;
      draft.qty = [];
      draft.custom = [];
      draft.mark = 1;
      persist();
      renderSetup();
    }
  });

  renderBusinessEditor({
    document: documentRef,
    container: $("edit"),
    items: catalogue(),
    onChange(index, key, value, type) {
      catalogue()[index][key] = type === "number" ? toNonNegativeNumber(value) : value;
      persist();
      if (documentRef.getElementById("build") && !$("build").hidden) renderBuilder();
    },
    onRemove(index) {
      catalogue().splice(index, 1);
      draft.qty = [];
      persist();
      renderSetup();
    }
  });
}

function renderItems() {
  const visibleItems = allItems().map(item => ({
    ...item,
    p: getSellingPrice(item, draft.mark)
  }));
  renderQuoteItems({
    document: documentRef,
    container: $("items"),
    items: visibleItems,
    quantities: draft.qty,
    formatPrice: formatRand,
    onQuantityChange(index, quantity) {
      draft.qty[index] = quantity;
      updateTotals();
    }
  });
}

function updateTotals() {
  const result = calculate();
  $("total").textContent = formatRand(result.total);

  const marginBase = result.preVatTotal - result.extras;
  const margin = marginBase > 0 ? result.grossProfit / marginBase * 100 : 0;
  $("fill").style.width = Math.max(0, Math.min(100, margin * 2)) + "%";
  $("fill").style.background = margin < 15 ? "#FF8A7A" : margin < 30 ? "#FFC53D" : "#6FD3B0";

  $("profit").textContent = !result.lines.length
    ? "Add items to see your profit."
    : result.grossProfit < 0
      ? "Stop. You would lose " + formatRand(-result.grossProfit) + "."
      : "Gross profit about " + formatRand(result.grossProfit) + " (" + Math.round(margin) + "%). " +
        (margin < 15 ? "Very thin!" : margin < 30 ? "Could be better." : "Nice work!");

  const goal = Number($("goal").value) / 100;
  $("goalv").textContent = $("goal").value;
  $("apply").hidden = !(result.lines.length && result.itemCost > 0);
  $("goalmsg").textContent = !result.lines.length || !result.itemCost
    ? "Add items with a cost first."
    : "Charge about " + formatRand(Math.round(Math.ceil(result.itemCost / (1 - goal) + result.extras) * (1 + result.vatRate / 100) * 100) / 100) + " in total, including VAT if enabled.";

  const budget = toNonNegativeNumber($("budget").value);
  const assessment = assessBudget({
    budget,
    extras: result.extras,
    itemCost: result.itemCost,
    quotedTotal: result.total,
    vatRate: result.vatRate
  });
  $("usebud").hidden = !(assessment.valid && result.lines.length && !assessment.fitsQuote && assessment.profitable);
  $("budmsg").textContent = !budget || !result.lines.length
    ? "Add items, then type their budget to see if you still make money."
    : assessment.fitsQuote
      ? "Good news: your price already fits their budget."
      : !assessment.profitable
        ? "Don't accept. You'd lose " + formatRand(-assessment.grossProfit) + ". Offer fewer or cheaper items."
        : "At " + formatRand(budget) + " your gross profit would be " + formatRand(assessment.grossProfit) + ".";
}

function renderBuilder() {
  $("client").value = draft.client;
  $("customerOptions").replaceChildren(...business.customers.map(customer => {
    const option = documentRef.createElement("option");
    option.value = customer.name;
    return option;
  }));
  $("extra").value = draft.extra;
  $("disc").value = draft.disc;
  $("dep").value = String(draft.dep);
  $("goal").value = String(draft.goal || 35);
  $("budget").value = draft.budget || "";
  renderItems();
  updateTotals();
}

function currentQuoteDetails() {
  return createQuoteDetails({
    business,
    draft,
    calculation: calculate()
  });
}

function renderPreview() {
  const details = currentQuoteDetails();
  renderQuotePreview({
    document: documentRef,
    container: $("preview"),
    details
  });
  $("wa").href = buildWhatsAppUrl(formatWhatsAppMessage(details));
}

function downloadTextFile(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = documentRef.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  globalThis.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function renderFinance() {
  const monthInput = $("reportMonth");
  if (!monthInput.value) monthInput.value = new Date().toISOString().slice(0, 7);
  const report = summariseMonth({ quotes: business.quotes, expenses: business.expenses, month: monthInput.value });
  $("financeStats").replaceChildren();
  [
    ["Received this month", report.received],
    ["Expenses this month", report.expenses],
    ["Cash difference", report.cashDifference],
    ["Outstanding quotes", report.outstanding]
  ].forEach(([label, amount]) => {
    const card = documentRef.createElement("div");
    const value = documentRef.createElement("b");
    value.textContent = formatRand(amount);
    card.append(value, documentRef.createTextNode(label));
    $("financeStats").append(card);
  });
  const breakdown = Object.entries(report.expenseBreakdown);
  $("expenseBreakdown").textContent = breakdown.length
    ? "Expense categories: " + breakdown.map(([category, amount]) => category + " " + formatRand(amount)).join(" · ")
    : "No expenses recorded for this month.";
  $("expenseList").replaceChildren();
  if (!business.expenses.length) $("expenseList").textContent = "No expenses recorded yet.";
  business.expenses.forEach(expense => {
    const row = documentRef.createElement("div");
    row.className = "expense-row";
    const detail = documentRef.createElement("span");
    detail.textContent = expense.date + " · " + expense.description + " · " + expense.category;
    const amount = documentRef.createElement("b");
    amount.textContent = formatRand(expense.amount);
    const remove = documentRef.createElement("button");
    remove.type = "button";
    remove.className = "alt";
    remove.textContent = "Delete";
    remove.addEventListener("click", () => {
      if (!globalThis.confirm("Delete this expense record?")) return;
      removeExpense(business.expenses, expense.id);
      persist();
      renderFinance();
    });
    row.append(detail, amount, remove);
    $("expenseList").append(row);
  });
}

function renderPayments() {
  const totals = summarisePayments(business.quotes);
  const stats = $("paymentStats");
  stats.replaceChildren();
  [["Received", totals.received], ["Outstanding", totals.outstanding], ["Overdue", totals.overdue]].forEach(([label, amount]) => {
    const card = documentRef.createElement("div");
    const value = documentRef.createElement("b");
    value.textContent = formatRand(amount);
    card.append(value, documentRef.createTextNode(label));
    stats.append(card);
  });
  const list = $("paymentList");
  list.replaceChildren();
  const rows = business.quotes.filter(quote => getPaymentSummary(quote).paymentCount || getPaymentSummary(quote).balance > 0);
  if (!rows.length) {
    list.textContent = "No payment records yet. Save a quote to start tracking payments.";
    return;
  }
  rows.forEach(quote => {
    const summary = getPaymentSummary(quote);
    const card = documentRef.createElement("article");
    card.className = "card payment-overview-card";
    const heading = documentRef.createElement("div");
    heading.className = "row";
    const name = documentRef.createElement("b");
    name.textContent = quote.client || "Customer";
    const balance = documentRef.createElement("b");
    balance.textContent = formatRand(summary.balance) + " due";
    heading.append(name, balance);
    const meta = documentRef.createElement("p");
    meta.className = "supporting-copy";
    meta.textContent = (quote.reference || "Quote") + " · " + (quote.date || "") + " · Received " + formatRand(summary.paid);
    const history = documentRef.createElement("div");
    history.className = "payment-history-list";
    (quote.payments || []).forEach(payment => {
      const row = documentRef.createElement("div");
      row.className = "payment-history-row";
      const detail = documentRef.createElement("span");
      const parsedDate = new Date(payment.date);
      detail.textContent = (Number.isNaN(parsedDate.getTime()) ? "Payment" : parsedDate.toLocaleDateString("en-GB")) + " · " + (payment.method || "Other");
      const amount = documentRef.createElement("b");
      amount.textContent = formatRand(payment.amount);
      row.append(detail, amount);
      history.append(row);
    });
    if (!summary.paymentCount) history.textContent = "No individual payment entries recorded.";
    card.append(heading, meta, history);
    list.append(card);
  });
}

function renderSavedQuotes() {
  renderFinance();
  renderQuoteDashboard({
    document: documentRef,
    hero: $("hero"),
    stats: $("stats"),
    quotes: business.quotes,
    formatMoney: formatRand
  });

  renderQuoteList({
    document: documentRef,
    container: $("quotesList"),
    quotes: business.quotes,
    formatMoney: formatRand,
    businessName: business.biz,
    onEdit(index, quote) {
      try {
        const restored = restoreQuoteDraft(quote);
        Object.assign(draft, restored);
        business.vatEnabled = restored.vatEnabled;
        business.vatRate = restored.vatRate;
        // The live builder prepends the current catalogue before custom items.
        draft.qty = Array(catalogue().length).fill(0).concat(restored.qty);
        activeEditingQuoteId = quote.id;
        show("build");
        $("profit").textContent = "Editing " + (quote.reference || "saved quote") + ". Review the details, then save your changes.";
      } catch {
        setMessage("This saved quote cannot be edited because its snapshot is incomplete.");
      }
    },
    onStatusChange(index, status) {
      const quote = business.quotes[index];
      if (status === "Paid" && quote) {
        const balance = getPaymentSummary(quote).balance;
        if (balance > 0) {
          try { recordQuotePayment(quote, balance, { method: "Marked paid manually" }); }
          catch (error) { setMessage(error.message); return; }
        } else {
          updateQuoteStatus(business.quotes, index, status);
        }
      } else {
        updateQuoteStatus(business.quotes, index, status);
      }
      persist();
      renderSavedQuotes();
    },
    onRecordPayment(index, amount, method) {
      try {
        const result = recordQuotePayment(business.quotes[index], amount, { method });
        persist();
        renderSavedQuotes();
        return { ok: true, summary: result.summary };
      } catch (error) {
        return { ok: false, message: error.message };
      }
    },
    onDueDateChange(index, dueDate) {
      try {
        setQuotePaymentDueDate(business.quotes[index], dueDate);
        persist();
        renderSavedQuotes();
      } catch (error) {
        setMessage(error.message);
      }
    },
    onPaymentReminder(index, quote, summary) {
      if (summary.balance <= 0) return "";
      const customer = business.customers.find(record => record.id === quote.customer?.id);
      const phone = quote.customer?.phone || customer?.phone || "";
      if (!phone) return "";
      const digits = String(phone).replace(/\D/g, "");
      const international = digits.startsWith("0") ? "27" + digits.slice(1) : digits;
      const message = "Hi " + quote.client + ", a friendly reminder that " +
        formatRand(summary.balance) + " remains outstanding on quote " +
        (quote.reference || "") + " from " + (business.biz || "our business") +
        (quote.paymentDueDate ? ". The payment due date was " + quote.paymentDueDate + "." : ".") +
        " Please let me know if you need the payment details again. Thank you.";
      return buildWhatsAppUrl(message, international);
    },
    async onFollowUp(index, quote, businessName) {
      const message = "Hi " + quote.client + ", just checking if you had a chance to look at your quote of " +
        formatRand(quote.total) + " from " + businessName + ". Happy to answer any questions.";
      return copyText(message);
    },
    onDelete(index) {
      removeQuote(business.quotes, index);
      persist();
      renderSavedQuotes();
    }
  });
}

function resetCustomerForm() {
  activeEditingCustomerId = null;
  ["customerName", "customerPhone", "customerEmail", "customerAddress", "customerNotes"]
    .forEach(id => { $(id).value = ""; });
  $("customerFormTitle").textContent = "Add a customer.";
  $("saveCustomer").textContent = "Save customer";
  $("cancelCustomer").hidden = true;
}

function editCustomer(customer) {
  activeEditingCustomerId = customer.id;
  $("customerName").value = customer.name || "";
  $("customerPhone").value = customer.phone || "";
  $("customerEmail").value = customer.email || "";
  $("customerAddress").value = customer.address || "";
  $("customerNotes").value = customer.notes || "";
  $("customerFormTitle").textContent = "Edit customer.";
  $("saveCustomer").textContent = "Update customer";
  $("cancelCustomer").hidden = false;
  $("customerMessage").textContent = "";
  $("customerName").focus();
}

function renderCustomers() {
  $("customerCount").textContent = business.customers.length + (business.customers.length === 1 ? " CUSTOMER" : " CUSTOMERS");
  renderCustomerList({
    document: documentRef,
    container: $("customerList"),
    customers: business.customers,
    quotes: business.quotes,
    query: $("customerSearch").value,
    formatMoney: formatRand,
    onEdit: editCustomer,
    onDelete(customer) {
      removeCustomer(business.customers, customer.id);
      persist();
      renderCustomers();
    },
    onSelect(customer) {
      Object.assign(draft, app.resetQuote());
      draft.client = customer.name;
      draft.customerId = customer.id;
      activeEditingQuoteId = null;
      show("build");
    }
  });
}

function showScreen(screen) {
  const page = {
    list: ["Overview", "WORKSPACE / OVERVIEW"],
    setup: ["Catalogue", "WORKSPACE / CATALOGUE"],
    build: ["New quote", "WORKSPACE / NEW QUOTE"],
    send: ["Quote preview", "WORKSPACE / NEW QUOTE / PREVIEW"],
    customers: ["Customers", "WORKSPACE / CUSTOMERS"],
    quotes: ["Quotes", "WORKSPACE / QUOTES"],
    payments: ["Payments", "WORKSPACE / PAYMENTS"],
    expenses: ["Expenses", "WORKSPACE / EXPENSES"],
    reports: ["Reports", "WORKSPACE / REPORTS"],
    settings: ["Settings", "WORKSPACE / SETTINGS"]
  }[screen];
  if (page) {
    $("pageTitle").textContent = page[0];
    $("breadcrumb").textContent = page[1];
    documentRef.title = page[0] + " | Quick Quote";
  }
  if (screen === "setup" || screen === "settings") renderSetup();
  if (screen === "build") renderBuilder();
  if (screen === "list" || screen === "quotes") renderSavedQuotes();
  if (screen === "payments") renderPayments();
  if (screen === "expenses" || screen === "reports") renderFinance();
  if (screen === "customers") renderCustomers();
}

const navigation = createNavigationController({
  document: documentRef,
  onEnter: showScreen,
  scrollToTop: () => globalThis.scrollTo?.(0, 0)
});
const show = navigation.bind();

$("biz").addEventListener("input", event => {
  business.biz = event.target.value;
  persist();
});
$("contact").addEventListener("input", event => {
  business.contact = event.target.value;
  persist();
});
[
  ["bizAddress", "address"], ["bizPhone", "phone"], ["bizEmail", "email"],
  ["vatNumber", "vatNumber"]
].forEach(([id, key]) => {
  $(id).addEventListener("input", event => {
    business[key] = event.target.value.trim();
    persist();
  });
});
[
  ["bankName", "bankName"], ["accountName", "accountName"],
  ["accountNumber", "accountNumber"], ["branchCode", "branchCode"],
  ["accountType", "accountType"], ["paymentReference", "paymentReference"]
].forEach(([id, key]) => {
  $(id).addEventListener("input", event => {
    business.bankDetails[key] = event.target.value.trim();
    persist();
  });
});
$("client").addEventListener("input", event => {
  draft.client = event.target.value.trim();
  draft.customerId = findCustomer(business.customers, draft.client)?.id || "";
});
$("saveCustomer").addEventListener("click", () => {
  const name = $("customerName").value.trim();
  if (!name) {
    $("customerMessage").textContent = "Enter a customer name first.";
    $("customerName").focus();
    return;
  }
  try {
    const customer = upsertCustomer(business.customers, {
      id: activeEditingCustomerId,
      name,
      phone: $("customerPhone").value,
      email: $("customerEmail").value,
      address: $("customerAddress").value,
      notes: $("customerNotes").value
    });
    persist();
    resetCustomerForm();
    $("customerMessage").textContent = "Customer saved.";
    renderCustomers();
    if (!$("build").hidden) renderBuilder();
    draft.customerId = customer.id;
  } catch {
    $("customerMessage").textContent = "The customer could not be saved. Please check the details.";
  }
});
$("cancelCustomer").addEventListener("click", resetCustomerForm);
$("customerSearch").addEventListener("input", renderCustomers);
$("extra").addEventListener("input", event => { draft.extra = event.target.value; updateTotals(); });
$("disc").addEventListener("input", event => { draft.disc = event.target.value; updateTotals(); });
$("dep").addEventListener("change", event => { draft.dep = Number(event.target.value); });
$("goal").addEventListener("input", event => { draft.goal = Number(event.target.value); updateTotals(); });
$("budget").addEventListener("input", event => { draft.budget = event.target.value; updateTotals(); });

$("add").addEventListener("click", () => {
  catalogue().push({ n: "New item", p: 0, c: 0 });
  draft.qty = [];
  persist();
  renderSetup();
});
$("next").addEventListener("click", () => {
  business.ready = true;
  persist();
  show("build");
});
$("cadd").addEventListener("click", () => {
  const name = $("cn").value.trim();
  if (!name) return $("cn").focus();
  draft.custom.push({
    n: name,
    p: toNonNegativeNumber($("cp").value) / draft.mark,
    c: toNonNegativeNumber($("cc").value)
  });
  draft.qty[allItems().length - 1] = 1;
  ["cn", "cp", "cc"].forEach(id => { $(id).value = ""; });
  renderBuilder();
});
$("apply").addEventListener("click", () => {
  const result = calculate();
  const margin = Number($("goal").value) / 100;
  if (!result.subtotal || !result.itemCost || margin >= 1) return;
  draft.mark *= (result.itemCost / (1 - margin)) / result.subtotal;
  draft.disc = "";
  $("disc").value = "";
  renderBuilder();
});
$("usebud").addEventListener("click", () => {
  const result = calculate();
  draft.disc = Math.max(0, Math.round((result.subtotal + result.extras - toNonNegativeNumber($("budget").value) / (1 + result.vatRate / 100)) * 100) / 100);
  $("disc").value = String(draft.disc);
  updateTotals();
});
$("toSend").addEventListener("click", () => {
  if (!calculate().lines.length) {
    $("profit").textContent = "Add at least one item first.";
    return;
  }
  renderPreview();
  setMessage("");
  show("send");
});
$("pdf").addEventListener("click", () => {
  try {
    const context = documentRef.createElement("canvas").getContext("2d");
    const details = currentQuoteDetails();
    const blob = createQuotePdf(details, (value, size, bold) => {
      context.font = (bold ? "bold " : "") + size + "px Helvetica, Arial, sans-serif";
      return context.measureText(value).width;
    });
    const filename = ("Quote " + (draft.client || "Client"))
      .replace(/[^\p{L}\p{N} _-]/gu, "").trim() + ".pdf";
    const result = downloadPdf(blob, filename);
    setMessage(result.downloaded ? "Check your Downloads for " + filename + "." : "The PDF could not be downloaded.");
  } catch {
    setMessage("The PDF could not be created. Please try again.");
  }
});
$("copy").addEventListener("click", async () => {
  const result = await copyText(formatWhatsAppMessage(currentQuoteDetails()));
  setMessage(result.copied ? "Copied." : "Couldn't copy. Press and hold the quote text to copy it.");
});
$("save").addEventListener("click", () => {
  const matchedCustomer = findCustomer(business.customers, draft.customerId || draft.client);
  const customer = draft.client.trim()
    ? upsertCustomer(business.customers, {
        ...(matchedCustomer || {}),
        id: matchedCustomer?.id,
        name: draft.client
      })
    : null;
  if (customer) draft.customerId = customer.id;
  const snapshot = createQuoteSnapshot({
    business,
    draft,
    customer,
    calculation: calculate(),
    ...(activeEditingQuoteId ? { id: activeEditingQuoteId } : {})
  });
  if (activeEditingQuoteId) {
    if (!replaceQuoteSnapshot(business.quotes, activeEditingQuoteId, snapshot)) {
      setMessage("This quote could not be updated. It may have been deleted.");
      return;
    }
    activeEditingQuoteId = null;
  } else {
    business.quotes.unshift(snapshot);
  }
  persist();
  Object.assign(draft, app.resetQuote());
  ["client", "extra", "disc", "budget"].forEach(id => { $(id).value = ""; });
  $("dep").value = "0";
  show("list");
});
$("addExpense").addEventListener("click", () => {
  try {
    addExpense(business.expenses, {
      description: $("expenseDescription").value,
      amount: $("expenseAmount").value,
      date: $("expenseDate").value || new Date(),
      category: $("expenseCategory").value,
      notes: $("expenseNotes").value
    });
    persist();
    ["expenseDescription", "expenseAmount", "expenseNotes"].forEach(id => { $(id).value = ""; });
    $("expenseMessage").textContent = "Expense recorded.";
    renderFinance();
  } catch (error) {
    $("expenseMessage").textContent = error.message || "The expense could not be recorded.";
  }
});
$("reportMonth").addEventListener("change", renderFinance);

$("downloadBackup").addEventListener("click", () => {
  const backup = createBusinessBackup(business);
  downloadTextFile(JSON.stringify(backup, null, 2), "quick-quote-backup-" + new Date().toISOString().slice(0, 10) + ".json", "application/json");
  $("backupMessage").textContent = "Full backup downloaded. Store it somewhere safe.";
});
const exportCSV = (id, makeCSV, filename, getRecords) => {
  $(id).addEventListener("click", () => {
    downloadTextFile(makeCSV(getRecords()), filename, "text/csv;charset=utf-8");
    $("backupMessage").textContent = filename + " downloaded.";
  });
};
exportCSV("exportQuotes", quotesToCSV, "quick-quote-quotes.csv", () => business.quotes);
exportCSV("exportCustomers", customersToCSV, "quick-quote-customers.csv", () => business.customers);
exportCSV("exportPayments", paymentsToCSV, "quick-quote-payments.csv", () => business.quotes);
exportCSV("exportExpenses", expensesToCSV, "quick-quote-expenses.csv", () => business.expenses);
$("restoreBackup").addEventListener("change", async event => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    if (file.size > 10 * 1024 * 1024) throw new RangeError("Backup files must be 10 MB or smaller.");
    const parsed = JSON.parse(await file.text());
    const restored = restoreBusinessBackup(parsed);
    if (!globalThis.confirm("This will replace all current Quick Quote business data on this device. Continue only if you have a backup of the current data.")) return;
    const previousBusiness = structuredClone(business);
    for (const key of Object.keys(business)) delete business[key];
    Object.assign(business, restored);
    business.expenses ??= [];
    business.customers ??= [];
    business.quotes ??= [];
    const saved = app.persist({ recoverInvalidData: true });
    const warning = documentRef.getElementById("storageStatus");
    if (warning) {
      warning.hidden = saved.saved;
      warning.textContent = saved.saved ? "" : saved.reason === "quota"
        ? "Changes are not saved: this device's browser storage is full. Export a backup before clearing any data."
        : "Changes are not saved: browser storage is unavailable. Check browser privacy settings and export a backup if possible.";
    }
    if (!saved.saved) {
      for (const key of Object.keys(business)) delete business[key];
      Object.assign(business, previousBusiness);
      throw new Error("The restored data could not be saved in this browser. Your previous in-memory data has been kept.");
    }
    renderSetup();
    renderSavedQuotes();
    renderCustomers();
    $("backupMessage").textContent = "Backup restored successfully.";
  } catch (error) {
    $("backupMessage").textContent = error instanceof SyntaxError
      ? "That file is not valid JSON."
      : error.message || "The backup could not be restored.";
  } finally {
    event.target.value = "";
  }
});

$("again").addEventListener("click", () => {
  activeEditingQuoteId = null;
  Object.assign(draft, app.resetQuote());
  show("build");
});

$("today").textContent = new Date().toLocaleDateString("en-GB", {
  weekday: "short", day: "numeric", month: "short"
});
show(business.ready ? "build" : "setup");

function updateConnectionStatus() {
  const status = $("connectionStatus");
  const online = globalThis.navigator?.onLine !== false;
  status.textContent = online ? "Online" : "Offline · saved on this device";
  status.dataset.state = online ? "online" : "offline";
}

if (globalThis.window && "serviceWorker" in globalThis.navigator &&
    globalThis.location?.protocol !== "file:") {
  globalThis.window.addEventListener("load", () => {
    globalThis.navigator.serviceWorker.register("./sw.js")
      .catch(error => console.warn("Quick Quote offline support could not be enabled:", error));
  }, { once: true });
}

if (globalThis.window) {
  updateConnectionStatus();
  globalThis.window.addEventListener("online", updateConnectionStatus);
  globalThis.window.addEventListener("offline", updateConnectionStatus);
}


export { business, draft, calculate, currentQuoteDetails, renderSavedQuotes, show };
