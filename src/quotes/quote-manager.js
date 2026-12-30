export const VALID_QUOTE_STATUSES = Object.freeze(["Sent", "Accepted", "Paid", "Declined"]);

export function isValidQuoteStatus(status) {
  return VALID_QUOTE_STATUSES.includes(status);
}

/** Preserve the prototype's existing saved-quote record shape. */
export function createSavedQuote({ client, total, date = new Date() }) {
  const amount = Number(total);
  return {
    client: String(client || "Client"),
    total: Number.isFinite(amount) ? amount : 0,
    status: "Sent",
    date: date instanceof Date ? date.toLocaleDateString("en-GB") : String(date)
  };
}

export function updateQuoteStatus(quotes, index, status) {
  if (!isValidQuoteStatus(status)) throw new RangeError("Invalid quote status");
  if (!Array.isArray(quotes) || !quotes[index]) return false;
  quotes[index].status = status;
  return true;
}

export function removeQuote(quotes, index) {
  if (!Array.isArray(quotes) || !Number.isInteger(index) || index < 0 || index >= quotes.length) {
    return false;
  }
  quotes.splice(index, 1);
  return true;
}

export function summariseQuotes(quotes = []) {
  const safeQuotes = Array.isArray(quotes) ? quotes : [];
  const won = safeQuotes.filter(quote =>
    quote.status === "Accepted" || quote.status === "Paid"
  );

  const sum = records => records.reduce((total, quote) => {
    const amount = Number(quote.total);
    return total + (Number.isFinite(amount) ? amount : 0);
  }, 0);

  return {
    count: safeQuotes.length,
    quotedTotal: sum(safeQuotes),
    wonTotal: sum(won),
    winRatePercent: safeQuotes.length ? Math.round(won.length / safeQuotes.length * 100) : 0
  };
}
