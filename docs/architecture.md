# Architecture and code map

## Existing prototype

The supplied prototype is a single HTML document containing page markup, two overlapping CSS theme sections and one inline JavaScript application.

### User-facing screens

| Screen | Main responsibilities |
|---|---|
| Business setup | Choose a business type, edit business details and item prices |
| Quote builder | Select items and quantities, add custom items, extras, discounts and deposits |
| Quote preview | Preview, share through WhatsApp, copy and export a PDF |
| Saved quotes | View saved totals, update statuses, send a follow-up message and delete records |

## Current extracted modules

| Module | Responsibility |
|---|---|
| `src/data/business-templates.js` | Default catalogues and category presentation metadata |
| `src/core/state.js` | Business state and in-progress quote draft factories |
| `src/core/storage.js` | Safe access to the existing `quote2` localStorage record |
| `src/pricing/calculations.js` | Pure pricing, total, cost, gross-profit, budget and target-price calculations |
| `src/quotes/quote-format.js` | Shared quote details, Rand formatting and WhatsApp message text |
| `src/quotes/quote-manager.js` | Saved quote record creation, status changes, deletion and summary metrics |
| `src/ui/dom.js` | Safe DOM creation and basic node helpers |
| `src/ui/navigation.js` | Screen visibility and navigation state |
| `src/ui/business-setup.js` | Business type and catalogue editor rendering |
| `src/ui/quote-items.js` | Quote item quantity controls |
| `src/ui/quote-preview.js` | Quote preview rendering |
| `src/ui/quote-list.js` | Saved quote card rendering with injected actions |
| `src/services/whatsapp.js` | Prefilled WhatsApp URL construction |
| `src/services/clipboard.js` | Clipboard adapter with explicit success/failure results |
| `src/services/pdf.js` | A4 PDF generation from the shared quote-details model |
| `src/ui/dashboard.js` | Saved-quote dashboard metrics and bar rendering |
| `src/styles/reset.css` | Original page reset and hidden-state rules |
| `src/styles/base.css` | First-pass layout and component styles |
| `src/styles/theme.css` | Original second-pass theme overrides; must load after `base.css` |

The modular page shell (`index.html`) and browser entry point (`src/main.js`) now connect the extracted state, pricing, quote, sharing, PDF and UI modules. Automated unit tests and syntax checks run in GitHub Actions. A full browser/mobile regression pass is still outstanding, and the supplied original HTML has not yet been preserved under `legacy/`.

See [module boundaries](module-boundaries.md) for dependency rules and compatibility decisions.

## Remaining target structure

```text
quick-quote/
├── legacy/
│   └── quick-quote-original.html
├── index.html
├── package.json
├── src/
│   ├── styles/
│   │   ├── tokens.css
│   │   ├── base.css
│   │   ├── layout.css
│   │   └── components.css
│   ├── data/
│   │   └── business-templates.js
│   ├── core/
│   │   ├── state.js
│   │   ├── storage.js
│   │   └── events.js
│   ├── pricing/
│   │   └── calculations.js
│   ├── quotes/
│   │   └── quote-format.js
│   ├── services/
│   │   ├── pdf.js
│   │   ├── whatsapp.js
│   │   └── clipboard.js
│   ├── ui/
│   │   ├── setup.js
│   │   ├── quote-builder.js
│   │   ├── quote-preview.js
│   │   ├── quote-list.js\n│   │   └── dashboard.js
│   │   └── dashboard.js
│   └── main.js
├── tests/
└── docs/
```

## Important domain rules to preserve or clarify

- Extras are currently treated as pass-through amounts: they increase the customer total but are subtracted before gross profit is calculated.
- The current profit figure is an estimate based on entered item costs. It excludes unentered labour, overheads, tax and other expenses.
- The target-price calculation currently uses item cost and a target percentage. The current implementation treats this as a gross-margin target, not a markup.
- A quote's displayed validity date is generated as seven days after creation.
- Quote status values currently include Sent, Accepted, Paid and Declined.

## Refactoring constraints

- Preserve the original HTML as an immutable baseline under `legacy/` before modifying its structure.
- Extract code in small steps and keep the app runnable after the UI integration stage.
- Avoid changing calculation semantics during structural extraction.
- Keep pure business logic independent of the DOM and browser APIs.
- Do not add a backend, authentication or paid dependency until product requirements justify it.
