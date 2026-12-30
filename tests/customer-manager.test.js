import test from "node:test";
import assert from "node:assert/strict";
import {
  createCustomer, findCustomer, getCustomerHistory, removeCustomer, searchCustomers, upsertCustomer
} from "../src/customers/customer-manager.js";

test("creates a trimmed customer record with optional contact details", () => {
  const customer = createCustomer({
    name: "  Sam Mokoena ",
    phone: " 071 123 4567 ",
    email: " sam@example.co.za ",
    now: new Date("2026-12-30T10:00:00.000Z"),
    id: "customer-1"
  });
  assert.equal(customer.name, "Sam Mokoena");
  assert.equal(customer.phone, "071 123 4567");
  assert.equal(customer.email, "sam@example.co.za");
  assert.equal(customer.id, "customer-1");
  assert.equal(customer.createdAt, "2026-12-30T10:00:00.000Z");
});

test("upserts an existing customer without creating duplicate names", () => {
  const customers = [];
  const first = upsertCustomer(customers, { name: "Sam", phone: "071" });
  const updated = upsertCustomer(customers, { name: "Sam", phone: "072", email: "sam@example.co.za" });
  assert.equal(customers.length, 1);
  assert.equal(updated.id, first.id);
  assert.equal(updated.phone, "072");
});

test("finds customers by name, email or phone and searches partial details", () => {
  const customers = [createCustomer({ name: "Sam Mokoena", phone: "071 123", email: "sam@example.co.za", id: "sam" })];
  assert.equal(findCustomer(customers, "sam").id, "sam");
  assert.equal(findCustomer(customers, "SAM MOKOENA").id, "sam");
  assert.equal(findCustomer(customers, "071 123").id, "sam");
  assert.equal(searchCustomers(customers, "example.co.za").length, 1);
  assert.equal(searchCustomers(customers, "not found").length, 0);
});

test("summarises a customer's quote history by linked ID and legacy name", () => {
  const customer = createCustomer({ name: "Sam", id: "sam" });
  const history = getCustomerHistory(customer, [
    { customer: { id: "sam" }, total: 100, status: "Paid" },
    { client: "Sam", total: 50, status: "Sent" },
    { customer: { id: "other" }, total: 900, status: "Paid" }
  ]);
  assert.deepEqual({ count: history.count, total: history.total, paid: history.paid }, {
    count: 2, total: 150, paid: 100
  });
});

test("deletes only the requested customer", () => {
  const customers = [createCustomer({ name: "Sam", id: "sam" }), createCustomer({ name: "Lee", id: "lee" })];
  assert.equal(removeCustomer(customers, "sam"), true);
  assert.deepEqual(customers.map(customer => customer.id), ["lee"]);
  assert.equal(removeCustomer(customers, "missing"), false);
});

test("requires a customer name", () => {
  assert.throws(() => createCustomer({ name: " " }), TypeError);
  assert.throws(() => upsertCustomer([], { name: "" }), TypeError);
});
