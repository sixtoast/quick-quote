# Extracted module boundaries

This document records the first working extraction pass on
`refactor/modular-foundation`. The modules are deliberately framework-free and
can be imported independently. The original single-file UI has not yet been
rewired to use them, so this is a modular foundation rather than a completed
replacement application.

## Current modules

| Module | Responsibility | Browser dependency |
|---|---|---|
| `src/data/business-templates.js` | Default catalogues, category metadata and fresh catalogue copies | None |
| `src/core/storage.js` | Safe read/write of the existing `quote2` localStorage record | Injected Storage-compatible object |
| `src/core/state.js` | Business state and quote-draft factories; state persistence boundary | Injected storage |
| `src/pricing/calculations.js` | Pure line-item, total, cost, gross-profit, budget and target-price calculations | None |
| `src/quotes/quote-format.js` | Shared quote details, Rand formatting and WhatsApp message text | None |
| `src/services/whatsapp.js` | Encodes a prefilled WhatsApp share URL | None |
| `src/services/clipboard.js` | Clipboard write adapter with structured success/failure result | Injected Clipboard API |

## Data-flow direction

1. UI code owns user interaction and passes current state into domain functions.
2. Pricing calculations return numbers and line-item data. They do not read the DOM.
3. Quote formatting turns business state, quote draft and calculation output into
   display-ready quote details.
4. Sharing services receive already formatted text. They do not calculate prices.
5. Storage receives the business state object and reports whether persistence worked.

This keeps the financial rules separate from browser effects and presentation.

## Compatibility decisions

- The existing `quote2` storage key and business-state property names are retained.
- Default catalogue entries retain the prototype's `n`, `p` and `c` fields.
- The original seven-day displayed validity period is retained.
- WhatsApp sharing still creates a prefilled message, not an automatically sent
  message.
- Extras remain pass-through amounts in the current gross-profit estimate.
- No new quote ID, full quote snapshot, customer database or schema migration is
  introduced in this extraction pass.

## Remaining integration work

- Preserve the original HTML under `legacy/` before editing its structure.
- Extract the PDF writer behind a service boundary and test its output.
- Split CSS into files without changing the visual design.
- Extract screen rendering and event wiring into UI modules.
- Add a real module-based application entry point and reconnect each screen.
- Run browser-level regression checks on desktop and mobile before replacing the
  original prototype.
