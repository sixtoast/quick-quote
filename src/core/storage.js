/** Browser persistence adapter. Storage is injected to keep this module testable. */

export const LEGACY_STORAGE_KEY = "quote2";

export function loadBusinessState(storage, key = LEGACY_STORAGE_KEY) {
  if (!storage || typeof storage.getItem !== "function") return null;

  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && parsed.cats
      ? parsed
      : null;
  } catch {
    return null;
  }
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
