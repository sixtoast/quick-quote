/** Browser persistence adapter. Storage is injected to keep this module testable. */

export const LEGACY_STORAGE_KEY = "quote2";

/**
 * Distinguishes an empty store from existing data that cannot safely be read.
 * Invalid existing data must never be overwritten automatically.
 */
export function inspectBusinessState(storage, key = LEGACY_STORAGE_KEY) {
  if (!storage || typeof storage.getItem !== "function") {
    return { state: null, reason: "unavailable" };
  }

  try {
    const raw = storage.getItem(key);
    if (!raw) return { state: null, reason: "empty" };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) ||
        !parsed.cats || typeof parsed.cats !== "object" || Array.isArray(parsed.cats) ||
        Object.values(parsed.cats).some(items => !Array.isArray(items) ||
          items.some(item => !item || typeof item !== "object" || Array.isArray(item))) ||
        (parsed.quotes != null && !Array.isArray(parsed.quotes)) ||
        (parsed.customers != null && !Array.isArray(parsed.customers)) ||
        (parsed.expenses != null && !Array.isArray(parsed.expenses)) ||
        (parsed.bankDetails != null && (typeof parsed.bankDetails !== "object" || Array.isArray(parsed.bankDetails)))) {
      return { state: null, reason: "invalid-existing-data" };
    }
    return { state: parsed, reason: null };
  } catch {
    return { state: null, reason: "read-failed" };
  }
}

export function loadBusinessState(storage, key = LEGACY_STORAGE_KEY) {
  return inspectBusinessState(storage, key).state;
}

export function saveBusinessState(state, storage, key = LEGACY_STORAGE_KEY) {
  if (!storage || typeof storage.setItem !== "function") {
    return { saved: false, reason: "unavailable" };
  }

  try {
    storage.setItem(key, JSON.stringify(state));
    return { saved: true };
  } catch (error) {
    return {
      saved: false,
      reason: error?.name === "QuotaExceededError" ? "quota" : "write-failed"
    };
  }
}
