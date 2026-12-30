# Quick Quote

A South African small-business platform in development, with a public marketing website at index.html and a separate business workspace at app.html. The product direction is a connected SaaS for pricing, quoting, customer management, payments and business insights.

## Current product

The current modular application shell is a single-page HTML application. It supports:

- Business categories and editable product/service prices, with optional address, phone, email and VAT registration details
- Quote building with quantities, extras, discounts, deposits and optional configurable VAT
- Basic gross-profit estimates and target-margin pricing
- Budget negotiation checks
- Quote preview, WhatsApp sharing, clipboard copy, PDF export and optional EFT payment instructions
- A browser-local saved-quote list with versioned quote snapshots, in-place editing and basic win-rate summary
- A customer directory with contact details, search, linked quote history and paid/quoted totals
- Partial and full payment tracking, outstanding/overdue balances, payment due dates and WhatsApp payment reminders
- An installable PWA manifest and cached offline application shell, with an online/offline indicator

## Project status

The modular application now has an HTML entry page, separate state/pricing/quote/service/UI modules and automated tests. The original supplied HTML remains the behavioural reference, but its exact file still needs to be committed under `legacy/`. Browser and mobile regression testing is not yet complete.

**Important current limitations:** saved quotes with versioned snapshots can be reopened and edited in place; older legacy records cannot be reconstructed because they do not contain item-level data. VAT is an optional configurable estimate and must be checked against the business's VAT registration and applicable tax treatment before use; this app does not generate a tax-compliant VAT invoice. Business contact, address and EFT details can be included in quotes; bank details are stored in browser localStorage and should only be entered on a trusted device. Data is stored in browser localStorage; cost estimates do not include all business overheads; and there is no account or cloud-sync system. The offline cache keeps the application shell available after a successful first load; it does not sync or back up quote data. Quote data remains in browser localStorage and can be lost if browser storage is cleared. Installation and offline behaviour still require real-device testing.

## Development principles

1. Preserve the original prototype before refactoring.
2. Work on feature branches. Do not make unreviewed changes directly on `main`.
3. Separate financial calculations from interface rendering.
4. Add tests before changing pricing behaviour.
5. Never present gross profit as net profit.
6. Keep South African Rand (ZAR) as the initial currency, while avoiding assumptions that prevent future localisation.

## Planned structure

See [docs/architecture.md](docs/architecture.md) and [docs/roadmap.md](docs/roadmap.md).

## Running

Run the modular app from the repository root with a local static server (ES modules should be served over HTTP):

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`. You can also run the automated checks with:

```sh
npm run check
npm test
```

No bundler or third-party runtime package is required. The Google Fonts stylesheet is optional; system fonts are used as fallbacks.
