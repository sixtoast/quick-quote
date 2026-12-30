import test from "node:test";
import assert from "node:assert/strict";
import {
  createAppState,
  createInitialBusinessState,
  createQuoteDraft
} from "../src/core/state.js";
import {
  LEGACY_STORAGE_KEY,
  loadBusinessState,
  saveBusinessState
} from "../src/core/storage.js";

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, value),
    values
  };
}

test("creates an independent default catalogue and quote draft", () => {
  const first = createInitialBusinessState();
  const second = createInitialBusinessState();
  first.cats.Caterer[0].p = 1;

  assert.equal(second.cats.Caterer[0].p, 85);
  assert.deepEqual(createQuoteDraft(), {
    client: "", qty: [], extra: "", disc: "", dep: 0, mark: 1, custom: []
  });
});

test("loads valid legacy quote2 business state without changing its shape", () => {
  const saved = { biz: "Test", type: "Other", cats: { Other: [] }, quotes: [] };
  const storage = memoryStorage({ [LEGACY_STORAGE_KEY]: JSON.stringify(saved) });
  assert.deepEqual(loadBusinessState(storage), saved);
  assert.deepEqual(createAppState(storage).business, saved);
});

test("returns null for missing, malformed or incompatible stored data", () => {
  assert.equal(loadBusinessState(memoryStorage()), null);
  assert.equal(loadBusinessState(memoryStorage({ quote2: "{" })), null);
  assert.equal(loadBusinessState(memoryStorage({ quote2: JSON.stringify({ biz: "x" }) })), null);
  assert.equal(loadBusinessState(null), null);
});

test("persists the existing business state under the legacy key", () => {
  const storage = memoryStorage();
  const state = createAppState(storage);
  state.business.biz = "A business";
  assert.deepEqual(state.persist(), { saved: true });
  assert.equal(JSON.parse(storage.values.get(LEGACY_STORAGE_KEY)).biz, "A business");
});

test("reports storage write failures without throwing", () => {
  const storage = {
    getItem: () => null,
    setItem: () => { const error = new Error("full"); error.name = "QuotaExceededError"; throw error; }
  };
  assert.deepEqual(saveBusinessState({}, storage), { saved: false, reason: "quota" });
});


test("does not overwrite malformed existing browser data", () => {
  const original = "{broken existing business data";
  const storage = memoryStorage({ [LEGACY_STORAGE_KEY]: original });
  const state = createAppState(storage);
  state.business.biz = "A new business";
  assert.deepEqual(state.persist(), { saved: false, reason: "invalid-existing-data" });
  assert.equal(storage.values.get(LEGACY_STORAGE_KEY), original);
});

test("does not overwrite structurally incompatible existing browser data", () => {
  const original = JSON.stringify({ biz: "Old data", cats: [] });
  const storage = memoryStorage({ [LEGACY_STORAGE_KEY]: original });
  const state = createAppState(storage);
  assert.deepEqual(state.persist(), { saved: false, reason: "invalid-existing-data" });
  assert.equal(storage.values.get(LEGACY_STORAGE_KEY), original);
});


test("preserves browser data with malformed nested business collections", () => {
  const original = JSON.stringify({
    biz: "Old data",
    cats: { Catering: "not-an-array" },
    quotes: []
  });
  const storage = memoryStorage({ [LEGACY_STORAGE_KEY]: original });
  const state = createAppState(storage);
  assert.deepEqual(state.persist(), { saved: false, reason: "invalid-existing-data" });
  assert.equal(storage.values.get(LEGACY_STORAGE_KEY), original);
});


test("allows an explicitly confirmed valid backup restore to recover from malformed stored data", () => {
  const original = "{broken existing business data";
  const storage = memoryStorage({ [LEGACY_STORAGE_KEY]: original });
  const state = createAppState(storage);
  state.business.biz = "Recovered business";

  assert.deepEqual(state.persist(), { saved: false, reason: "invalid-existing-data" });
  assert.equal(storage.values.get(LEGACY_STORAGE_KEY), original);

  assert.deepEqual(state.persist({ recoverInvalidData: true }), { saved: true });
  assert.equal(JSON.parse(storage.values.get(LEGACY_STORAGE_KEY)).biz, "Recovered business");

  state.business.biz = "Updated business";
  assert.deepEqual(state.persist(), { saved: true });
  assert.equal(JSON.parse(storage.values.get(LEGACY_STORAGE_KEY)).biz, "Updated business");
});

test("does not unlock malformed-data recovery when the replacement write fails", () => {
  const original = "{broken existing business data";
  const storage = {
    getItem: () => original,
    setItem: () => { const error = new Error("full"); error.name = "QuotaExceededError"; throw error; }
  };
  const state = createAppState(storage);
  assert.deepEqual(state.persist({ recoverInvalidData: true }), { saved: false, reason: "quota" });
  assert.deepEqual(state.persist(), { saved: false, reason: "invalid-existing-data" });
});
