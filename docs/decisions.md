# Engineering decisions

## 2026-12-30: Begin with a dependency-light refactor

**Decision:** Keep the first refactor as plain HTML, CSS and JavaScript modules. Use Node's built-in test runner for pure calculation tests.

**Reason:** The prototype is small and currently has no framework or build pipeline. Introducing a framework before separating and understanding the existing behaviour would increase migration risk without proving product value.

## 2026-12-30: Separate pricing logic from the DOM

**Decision:** Pricing calculations live in `src/pricing/calculations.js` and must remain pure functions.

**Reason:** The financial calculations are central to the product and need independent automated tests. UI rendering should call these functions rather than reimplement the formulas.

## 2026-12-30: Preserve current pricing semantics during extraction

**Decision:** The initial calculation module mirrors the current prototype: extras are treated as pass-through, and gross profit only subtracts the item costs entered by the user.

**Caveat:** This is not net profit. Future work must model labour and overheads separately and clearly distinguish gross margin from markup.
