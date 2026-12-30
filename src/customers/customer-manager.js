export function createCustomer({ name, phone = "", email = "", address = "", notes = "", id, now = new Date() } = {}) {
  const cleanName = String(name || "").trim();
  if (!cleanName) throw new TypeError("A customer name is required");
  const created = new Date(now);
  if (Number.isNaN(created.getTime())) throw new TypeError("A valid customer date is required");
  const customerId = id || globalThis.crypto?.randomUUID?.() ||
    ("cust-" + created.getTime().toString(36) + "-" + Math.random().toString(36).slice(2, 8));
  return {
    id: customerId,
    name: cleanName,
    phone: String(phone || "").trim(),
    email: String(email || "").trim(),
    address: String(address || "").trim(),
    notes: String(notes || "").trim(),
    createdAt: created.toISOString(),
    updatedAt: created.toISOString()
  };
}

export function upsertCustomer(customers, input, now = new Date()) {
  if (!Array.isArray(customers)) throw new TypeError("Customers must be an array");
  const name = String(input?.name || "").trim();
  if (!name) throw new TypeError("A customer name is required");
  const id = input.id || findCustomer(customers, name)?.id;
  const existingIndex = id ? customers.findIndex(customer => customer.id === id) : -1;
  if (existingIndex >= 0) {
    const existing = customers[existingIndex];
    customers[existingIndex] = {
      ...existing,
      name,
      phone: input.phone === undefined ? existing.phone : String(input.phone || "").trim(),
      email: input.email === undefined ? existing.email : String(input.email || "").trim(),
      address: input.address === undefined ? existing.address : String(input.address || "").trim(),
      notes: input.notes === undefined ? existing.notes : String(input.notes || "").trim(),
      updatedAt: new Date(now).toISOString()
    };
    return customers[existingIndex];
  }
  const customer = createCustomer({ ...input, name, now });
  customers.unshift(customer);
  return customer;
}

export function findCustomer(customers = [], query) {
  const value = String(query || "").trim().toLocaleLowerCase();
  if (!value) return null;
  return customers.find(customer =>
    customer.id === query ||
    customer.name.toLocaleLowerCase() === value ||
    (customer.email && customer.email.toLocaleLowerCase() === value) ||
    (customer.phone && customer.phone.toLocaleLowerCase() === value)
  ) || null;
}

export function removeCustomer(customers, id) {
  if (!Array.isArray(customers) || !id) return false;
  const index = customers.findIndex(customer => customer.id === id);
  if (index < 0) return false;
  customers.splice(index, 1);
  return true;
}

export function getCustomerHistory(customer, quotes = []) {
  const records = quotes.filter(quote =>
    quote.customer?.id === customer.id ||
    (!quote.customer?.id && quote.client?.trim().toLocaleLowerCase() === customer.name.toLocaleLowerCase())
  );
  return {
    count: records.length,
    total: records.reduce((sum, quote) => sum + (Number(quote.total) || 0), 0),
    paid: records.filter(quote => quote.status === "Paid").reduce((sum, quote) => sum + (Number(quote.total) || 0), 0),
    quotes: records
  };
}

export function searchCustomers(customers = [], query = "") {
  const term = String(query || "").trim().toLocaleLowerCase();
  return customers.filter(customer => !term ||
    [customer.name, customer.phone, customer.email, customer.address]
      .some(value => String(value || "").toLocaleLowerCase().includes(term))
  );
}
