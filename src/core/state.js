import { createBusinessCatalog, BUSINESS_TYPES } from "../data/business-templates.js";
import { loadBusinessState, saveBusinessState } from "./storage.js";

export function createInitialBusinessState() {
  return {
    biz: "My Business",
    type: BUSINESS_TYPES[0],
    cats: createBusinessCatalog(),
    quotes: []
  };
}

export function createQuoteDraft() {
  return {
    client: "",
    qty: [],
    extra: "",
    disc: "",
    dep: 0,
    mark: 1,
    custom: []
  };
}

/**
 * Creates the same S/Q state shape used by the original prototype.
 * Pass a Storage-compatible object to load and persist the legacy quote2 data.
 */
export function createAppState(storage = null) {
  const business = loadBusinessState(storage) ?? createInitialBusinessState();
  const quote = createQuoteDraft();

  return {
    business,
    quote,
    persist() {
      return saveBusinessState(business, storage);
    },
    resetQuote() {
      return Object.assign(quote, createQuoteDraft());
    }
  };
}
