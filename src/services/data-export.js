export const BACKUP_SCHEMA_VERSION = 1;

const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const isOptionalText = value => value == null || typeof value === "string";
const isOptionalAmount = value => value == null || (Number.isFinite(Number(value)) && Number(value) >= 0);

function validateBusinessData(business) {
  if (!isRecord(business) || !isRecord(business.cats) ||
      !Array.isArray(business.quotes) || !Array.isArray(business.customers) ||
      !Array.isArray(business.expenses)) {
    throw new TypeError("The backup is missing required business records.");
  }

  for (const [category, items] of Object.entries(business.cats)) {
    if (typeof category !== "string" || !Array.isArray(items) ||
        items.some(item => !isRecord(item) ||
          !isOptionalText(item.n ?? item.name) ||
          !isOptionalAmount(item.p ?? item.price) ||
          !isOptionalAmount(item.c ?? item.cost))) {
      throw new TypeError("The backup contains an invalid product or service catalogue.");
    }
  }

  for (const quote of business.quotes) {
    if (!isRecord(quote) || !isOptionalText(quote.client) ||
        !isOptionalText(quote.status) || !isOptionalAmount(quote.total) ||
        (quote.payments != null && (!Array.isArray(quote.payments) ||
          quote.payments.some(payment => !isRecord(payment) ||
            !Number.isFinite(Number(payment.amount)) || Number(payment.amount) <= 0)))) {
      throw new TypeError("The backup contains an invalid saved quote or payment.");
    }
  }

  for (const customer of business.customers) {
    if (!isRecord(customer) || typeof customer.name !== "string" ||
        !isOptionalText(customer.phone) || !isOptionalText(customer.email) ||
        !isOptionalText(customer.address) || !isOptionalText(customer.notes)) {
      throw new TypeError("The backup contains an invalid customer record.");
    }
  }

  for (const expense of business.expenses) {
    if (!isRecord(expense) || typeof expense.description !== "string" ||
        !Number.isFinite(Number(expense.amount)) || Number(expense.amount) <= 0 ||
        !isOptionalText(expense.date) || !isOptionalText(expense.category) ||
        !isOptionalText(expense.notes)) {
      throw new TypeError("The backup contains an invalid expense record.");
    }
  }

  if (business.bankDetails != null && !isRecord(business.bankDetails)) {
    throw new TypeError("The backup contains invalid banking details.");
  }

  return business;
}

export function createBusinessBackup(business, now = new Date()) {
  const exportedAt = new Date(now);
  if (Number.isNaN(exportedAt.getTime())) throw new TypeError("A valid export date is required.");
  validateBusinessData(business);
  return {
    app: "Quick Quote",
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: exportedAt.toISOString(),
    business: structuredClone(business)
  };
}

export function validateBusinessBackup(value) {
  if (!isRecord(value) || value.app !== "Quick Quote" ||
      value.schemaVersion !== BACKUP_SCHEMA_VERSION ||
      typeof value.exportedAt !== "string" ||
      Number.isNaN(Date.parse(value.exportedAt))) {
    throw new TypeError("This is not a supported Quick Quote backup file.");
  }
  validateBusinessData(value.business);
  return value;
}

export function restoreBusinessBackup(value) {
  const backup = validateBusinessBackup(value);
  return structuredClone(backup.business);
}

const safeCell = value => {
  let text = value == null ? "" : String(value);
  if (/^[\\s]*[=+\\-@]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
};

export function recordsToCSV(records, columns) {
  const rows = [columns.map(column => safeCell(column.label)).join(",")];
  for (const record of records) {
    rows.push(columns.map(column => safeCell(column.value(record))).join(","));
  }
  return "\\uFEFF" + rows.join("\\r\\n");
}

export function quotesToCSV(quotes) {
  return recordsToCSV(quotes, [
    { label: "Reference", value: q => q.reference }, { label: "Customer", value: q => q.client },
    { label: "Date", value: q => q.date }, { label: "Status", value: q => q.status },
    { label: "Total ZAR", value: q => q.total }, { label: "Payment due", value: q => q.paymentDueDate }
  ]);
}

export function customersToCSV(customers) {
  return recordsToCSV(customers, [
    { label: "Name", value: c => c.name }, { label: "Phone", value: c => c.phone },
    { label: "Email", value: c => c.email }, { label: "Address", value: c => c.address },
    { label: "Notes", value: c => c.notes }
  ]);
}

export function paymentsToCSV(quotes) {
  return recordsToCSV(quotes.flatMap(quote => (quote.payments || []).map(payment => ({
    ...payment, quoteReference: quote.reference, customer: quote.client
  }))), [
    { label: "Quote reference", value: p => p.quoteReference }, { label: "Customer", value: p => p.customer },
    { label: "Date", value: p => p.date }, { label: "Amount ZAR", value: p => p.amount },
    { label: "Method", value: p => p.method }, { label: "Reference", value: p => p.reference }
  ]);
}

export function expensesToCSV(expenses) {
  return recordsToCSV(expenses, [
    { label: "Date", value: e => e.date }, { label: "Description", value: e => e.description },
    { label: "Category", value: e => e.category }, { label: "Amount ZAR", value: e => e.amount },
    { label: "Notes", value: e => e.notes }
  ]);
}
