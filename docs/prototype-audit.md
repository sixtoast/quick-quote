# Original HTML prototype audit

**Reviewed file:** `Quick Quote.html`  
**Source size:** 26,293 bytes; 277 lines  
**Review date:** 2026-12-30  
**Review type:** Static source inspection. A complete interactive browser test has not yet been performed.

## Application structure

The document contains the page markup, two style blocks, and one inline JavaScript application.

### Markup screens

- `#setup`: business type, business name/contact and product/service prices.
- `#build`: customer name, item quantities, custom items, extras, discount, deposit, target-profit helper and budget helper.
- `#send`: quote preview, WhatsApp link, PDF export, clipboard copy and save action.
- `#list`: saved quote list, status controls and simple performance summary.
- Fixed bottom navigation switches between the screens.

### JavaScript inventory

| Function / constant | Current responsibility |
|---|---|
| `$` | DOM lookup by ID |
| `I`, `TYPES`, `fresh` | Default product/service templates |
| `S` | Business profile, selected category, editable catalogue, quotes and setup state |
| `Q` | In-progress quote state |
| `list`, `price`, `num` | Item list and numeric/price helpers |
| `keep` | Persist business state to localStorage key `quote2` |
| `el` | DOM element factory |
| `calc` | Line items, subtotal, total, item cost and gross profit |
| `party`, `bump` | Visual feedback effects |
| `totals` | Update total, gross-profit message, target price and budget feedback |
| `items` | Render selectable items and quantity controls |
| `LOOK`, `icon`, `paint`, `types` | Category colours/icons and category selection |
| `info`, `text`, `preview` | Shared quote data, WhatsApp text and visual quote preview |
| `makePdf`, `getPdf` | Hand-built PDF generation and download/share |
| `copy` | Clipboard copy |
| `stats`, `quotes` | Saved quote summary, statuses, follow-up message and deletion |
| `edit` | Business details and catalogue editing |
| `show` | Screen navigation and screen-specific rendering |

## Current data model

### Business state

- `biz`: business name
- `type`: selected business category
- `cats`: category catalogue; each item has `n` (name), `p` (selling price), `c` (unit cost)
- `quotes`: saved quote summaries
- `contact`: optional contact detail
- `ready`: whether setup has been completed

### In-progress quote state

- `client`: customer name
- `qty`: quantities indexed against the active item list
- `extra`: pass-through extras
- `disc`: discount
- `dep`: deposit percentage
- `mark`: temporary selling-price multiplier
- `custom`: additional items for the current quote

### Saved quote shape

The save action currently stores only:

```js
{
  client,
  total,
  status: "Sent",
  date
}
```

This is insufficient to reconstruct the quote. It omits line items, quantities, unit prices/costs, extras, discount, deposit, business details and quote validity. The quote list cannot reopen or regenerate the original quote.

## Financial calculation behaviour

The current calculation is effectively:

```text
subtotal = sum(quantity × selling price)
customer total = max(0, subtotal + extras - discount)
item cost = sum(quantity × entered unit cost)
gross profit estimate = customer total - extras - item cost
gross margin estimate = gross profit estimate / (customer total - extras)
```

Extras are treated as pass-through amounts and do not contribute to gross profit. Only item costs entered by the user are deducted. Labour, travel not entered as an extra, utilities, rent, equipment, packaging, tax and other overheads are not comprehensively modelled. The displayed amount must therefore not be described as net profit.

The target-price helper uses the entered item cost and target percentage to calculate a suggested amount. The code needs explicit tests and terminology distinguishing gross margin from markup before this area is enhanced.

## Confirmed limitations from source inspection

1. Saved quotes are incomplete and cannot be reconstructed.
2. Persistence is browser-local via `localStorage`; there is no account, remote database or cross-device synchronisation.
3. No customer directory or reusable customer profiles.
4. No stable quote reference/ID.
5. Quote statuses are limited to Sent, Accepted, Paid and Declined.
6. Quote validity is generated as seven days from the current date, but expiry is not tracked as a saved-quote state.
7. Financial estimates omit overheads that the user has not explicitly entered.
8. PDF generation is a custom, hand-built PDF writer with built-in Helvetica fonts and limited layout/branding support.
9. The CSS contains an initial theme followed by a second set of overriding theme rules, making the final appearance harder to maintain.
10. UI rendering, calculations, persistence, PDF generation and sharing are coupled in one inline script.

## Refactor order

1. Preserve the exact original HTML as `legacy/quick-quote-original.html`.
2. Extract and test pure pricing functions.
3. Extract data templates and state/persistence.
4. Extract quote snapshot creation and validation.
5. Extract PDF, WhatsApp and clipboard services.
6. Extract UI screen rendering and navigation.
7. Run regression checks against the original workflow before changing features.

## Verification boundary

This audit is based on source inspection. It does not claim that every browser interaction, PDF edge case, storage migration or mobile behaviour has been manually reproduced and tested.
