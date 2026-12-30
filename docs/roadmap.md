# Roadmap

## Phase 0: Preserve and map the prototype
- [ ] Commit the original HTML unchanged under `legacy/`.
- [x] Document the existing screens and function responsibilities.
- [x] Identify data-loss and calculation limitations.
- [x] Record a baseline manual test checklist in `docs/manual-test-checklist.md`.

## Phase 1: Safe structural refactor
- [x] Split the original CSS into reset, base and theme layers while preserving its cascade order.
- [x] Extract business templates and presentation metadata.
- [x] Extract pure pricing calculations from DOM code.
- [x] Extract business/quote state and browser storage boundaries.
- [x] Extract quote formatting, WhatsApp URL and clipboard services.
- [x] Extract the PDF writer behind a tested service boundary.
- [x] Extract reusable UI renderers for business setup, quote items, quote preview and saved quote cards, plus a navigation controller.
- [x] Add `index.html` and a module-based application entry point connecting the extracted modules.
- [ ] Confirm the refactored app behaves like the baseline.

## Phase 2: Reliability and data integrity
- [x] Add unit tests for totals, discounts, target margins, budget checks, quote formatting, deposit formatting and storage failure handling.
- [x] Store complete, versioned quote snapshots, including business/customer details, line items, unit costs, pricing inputs, totals, deposit and validity dates.
- [x] Add stable quote IDs and human-readable references to new quote snapshots.
- [x] Support reopening and editing versioned saved quotes in place while preserving their identity and status.
- [ ] Add explicit schema versioning and migrations.

## Phase 3: Better small-business workflows
- [x] Customer records with contact details, search, editing and deletion.
- [x] Link saved quotes to customer records and show per-customer quote totals and paid totals.
- [x] Record full and partial payments against saved quotes, with payment method and history.\n- [x] Calculate received, outstanding and overdue balances; set payment due dates.\n- [x] Generate WhatsApp payment reminders for customers with a saved phone number (manual send).\n- [ ] Scheduled/background payment reminders and automated notifications.
- [ ] Quote expiry and additional statuses.
- [x] Add business contact/address/VAT-number profile and optional EFT details to quote outputs.
- [ ] Business logo and custom terms.
- [x] Add optional configurable VAT to quote totals and customer-facing breakdowns (not a tax-compliance feature).
- [ ] Separate direct costs, labour, overheads and tax treatment.
- [ ] Distinguish gross margin, markup and net profit estimates.

## Phase 4: Product infrastructure
- [x] Add a web app manifest and scalable app icon for installation.
- [x] Cache the static application shell for offline reopening.
- [x] Show online/offline connection state in the app header.
- [ ] Verify installation and offline behaviour on real Android and iOS devices.
- [x] Add versioned JSON business backup and explicit restore with confirmation.\n- [x] Export quote, customer, payment and expense records as CSV.\n- [x] Add expense tracking and monthly cash-in/cash-out reporting (not a formal P&L).
- [ ] Validate demand before building accounts and cloud sync.
- [ ] Select a backend only after requirements and cost are understood.
- [ ] Add authentication, backup and cross-device sync.
- [ ] Add privacy, security and data-export controls.

## Release rule

Each phase should be delivered in small reviewable pull requests. Do not merge untested changes or deploy automatically as part of the initial refactor.
