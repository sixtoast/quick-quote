# Quick Quote

A lightweight quoting and gross-profit estimation tool for small businesses.

## Current product

The original prototype is a single-page HTML application. It supports:

- Business categories and editable product/service prices
- Quote building with quantities, extras, discounts and deposits
- Basic gross-profit estimates and target-margin pricing
- Budget negotiation checks
- Quote preview, WhatsApp sharing, clipboard copy and PDF export
- A browser-local saved-quote list and basic win-rate summary

## Project status

The existing HTML prototype is the baseline. The first engineering phase is to preserve its behaviour while separating the code into maintainable modules and adding tests.

**Important current limitations:** saved quotes do not retain their complete line-item details; data is stored in browser localStorage; cost estimates do not include all business overheads; and there is no account or cloud-sync system.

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

The initial prototype is static HTML and can be opened directly in a browser. The refactored application tooling will be documented once the build setup is selected.
