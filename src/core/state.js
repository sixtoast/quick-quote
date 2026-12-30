import { createBusinessCatalog, BUSINESS_TYPES } from "../data/business-templates.js";
import { inspectBusinessState, saveBusinessState } from "./storage.js";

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
 * Existing unreadable browser data is preserved and never overwritten.
 */
export function createAppState(storage = null) {
  const loaded = inspectBusinessState(storage);
  const business = loaded.state ?? createInitialBusinessState();
  const quote = createQuoteDraft();
  const writesBlocked = loaded.reason === "invalid-existing-data" || loaded.reason === "read-failed";

  return {
    business,
    quote,
    persist({ recoverInvalidData = false } = {}) {
      if (writesBlocked && !recoverInvalidData) {
        return { saved: false, reason: "invalid-existing-data" };
      }
      const result = saveBusinessState(business, storage);
      if (result.saved && recoverInvalidData) writesBlocked = false;
      return result;
    },
    resetQuote() {
      return Object.assign(quote, createQuoteDraft());
    }
  };
}
