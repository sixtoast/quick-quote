const money = value => {
  const amount = Number(value);
  return Number.isFinite(amount) && amount >= 0 ? Math.round(amount * 100) / 100 : 0;
};

export function createExpense({ description, amount, date = new Date(), category = "Other", notes = "", id }) {
  const name = String(description || "").trim();
  const value = Number(amount);
  if (!name) throw new TypeError("Enter an expense description.");
  if (!Number.isFinite(value) || value <= 0) throw new RangeError("Expense amount must be greater than zero.");
  const parsedDate = date instanceof Date ? date.toISOString().slice(0, 10) : String(date);
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(parsedDate);
  const parsed = dateMatch ? new Date(Date.UTC(Number(dateMatch[1]), Number(dateMatch[2]) - 1, Number(dateMatch[3]))) : null;
  if (!parsed || parsed.toISOString().slice(0, 10) !== parsedDate) {
    throw new TypeError("Enter a valid expense date.");
  }
  return {
    id: id || globalThis.crypto?.randomUUID?.() || "expense-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8),
    date: parsedDate,
    description: name,
    category: String(category || "Other").trim() || "Other",
    amount: money(value),
    notes: String(notes || "").trim()
  };
}

export function addExpense(expenses, input) {
  if (!Array.isArray(expenses)) throw new TypeError("Expenses must be an array.");
  const expense = createExpense(input);
  expenses.unshift(expense);
  return expense;
}

export function removeExpense(expenses, id) {
  const index = expenses.findIndex(expense => expense.id === id);
  if (index < 0) return false;
  expenses.splice(index, 1);
  return true;
}

export function summariseMonth({ quotes = [], expenses = [], month }) {
  if (!/^\d{4}-\d{2}$/.test(month || "")) throw new TypeError("Month must use YYYY-MM.");
  const inMonth = date => String(date || "").slice(0, 7) === month;
  const payments = quotes.flatMap(quote => (quote.payments || [])
    .filter(payment => inMonth(payment.date))
    .map(payment => money(payment.amount)));
  const received = money(payments.reduce((sum, value) => sum + value, 0));
  const monthExpenses = expenses.filter(expense => inMonth(expense.date));
  const spent = money(monthExpenses.reduce((sum, expense) => sum + money(expense.amount), 0));
  const outstanding = money(quotes.reduce((sum, quote) => {
    const paid = (quote.payments || []).reduce((total, payment) => total + money(payment.amount), 0);
    return sum + (quote.status === "Paid" && !(quote.payments || []).length ? 0 : Math.max(0, money(quote.total) - paid));
  }, 0));
  return {
    month, received, expenses: spent, cashDifference: Math.round((received - spent) * 100) / 100,
    outstanding, expenseCount: monthExpenses.length,
    expenseBreakdown: monthExpenses.reduce((result, expense) => {
      const category = expense.category || "Other";
      result[category] = money((result[category] || 0) + money(expense.amount));
      return result;
    }, {})
  };
}
