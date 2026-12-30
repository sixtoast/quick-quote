# Architecture and code map

## Existing prototype

The original application is a single HTML document containing markup, two overlapping CSS theme sections, and one inline JavaScript script.

### User-facing screens

| Screen | Main responsibilities |
|---|---|
| Business setup | Choose a business type, edit business details and item prices |
| Quote builder | Select items and quantities, add custom items, extras, discounts and deposits |
| Quote preview | Preview, share through WhatsApp, copy and export a PDF |
| Saved quotes | View saved totals, update statuses, send a follow-up message and delete records |

### Existing JavaScript responsibilities

| Function(s) | Responsibility | Proposed module |
|---|---|---|
| `I`, `TYPES`, `fresh`, `LOOK` | Default templates and category presentation metadata | `src/data/business-templates.js` |
| `$`, `el`, `bump`, `party`, `show` | DOM helpers, navigation and effects | `src/ui/` and `src/core/` |
| `S`, `Q`, `keep`, `list` | Application state and browser persistence | `src/core/state.js`, `src/core/storage.js` |
| `price`, `num`, `calc`, `totals` | Pricing, totals, profit and budget calculations | `src/pricing/` |
| `items`, `types`, `edit`, `paint` | Business setup and quote-builder rendering | `src/ui/` |
| `info`, `text`, `preview` | Quote data and presentation | `src/quotes/` |
| `makePdf`, `getPdf` | PDF creation and download/share | `src/services/pdf.js` |
| `copy` | Clipboard interaction | `src/services/clipboard.js` |
| WhatsApp link construction | Share quote text | `src/services/whatsapp.js` |
| `stats`, `quotes` | Saved quote list and summary | `src/ui/quote-list.js`, `src/quotes/quote-manager.js` |

## Target structure

```text
quick-quote/
├── index.html
├── package.json
├── README.md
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
│   │   ├── calculations.js
│   │   ├── profit.js
│   │   └── budget.js
│   ├── quotes/
│   │   ├── quote-manager.js
│   │   ├── quote-format.js
│   │   └── quote-validation.js
│   ├── customers/
│   │   └── customer-manager.js
│   ├── services/
│   │   ├── pdf.js
│   │   ├── whatsapp.js
│   │   └── clipboard.js
│   ├── ui/
│   │   ├── setup.js
│   │   ├── quote-builder.js
│   │   ├── quote-preview.js
│   │   ├── quote-list.js
│   │   └── dashboard.js
│   └── main.js
├── tests/
│   ├── pricing.test.js
│   ├── profit.test.js
│   ├── quote.test.js
│   └── storage.test.js
└── docs/
    ├── architecture.md
    ├── roadmap.md
    └── decisions.md
```

## Important domain rules to preserve or clarify

- Extras are currently treated as pass-through amounts: they increase the customer total but are subtracted before gross profit is calculated.
- The current profit figure is an estimate based on entered item costs. It excludes unentered labour, overheads, tax and other expenses.
- The target-price calculation currently uses item cost and a target percentage. Tests must define whether the target is a gross margin or markup before changing this formula.
- A quote's displayed validity date is currently generated as seven days after creation.
- Quote status values currently include Sent, Accepted, Paid and Declined.

## Refactoring constraints

- Keep the original HTML as an immutable baseline under `legacy/`.
- Extract code in small steps and keep the app runnable after each step.
- Avoid changing calculation semantics during structural extraction.
- Add unit tests for financial rules before improving them.
- Do not add a backend, authentication or paid dependency until the product requirements justify it.
