export const BACKUP_SCHEMA_VERSION = 1;

export function createBusinessBackup(business, now = new Date()) {
  return {
    app: "Quick Quote",
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    business: structuredClone(business)
  };
}

export function validateBusinessBackup(value) {
  if (!value || typeof value !== "object" || value.app !== "Quick Quote" ||
      value.schemaVersion !== BACKUP_SCHEMA_VERSION || !value.business ||
      typeof value.business !== "object" || !value.business.cats ||
      !Array.isArray(value.business.quotes) || !Array.isArray(value.business.customers) ||
      !Array.isArray(value.business.expenses)) {
    throw new TypeError("This is not a supported Quick Quote backup file.");
  }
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
