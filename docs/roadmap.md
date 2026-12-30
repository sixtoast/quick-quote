# Roadmap

## Phase 0: Preserve and map the prototype
- [ ] Commit the original HTML unchanged under `legacy/`.
- [x] Document the existing screens and function responsibilities.
- [x] Identify data-loss and calculation limitations.
- [ ] Record a baseline manual test checklist.

## Phase 1: Safe structural refactor
- [ ] Extract CSS into maintainable files without changing the visual design.
- [ ] Extract business templates and presentation metadata.
- [ ] Extract pure pricing calculations from DOM code.
- [ ] Extract quote formatting, PDF, WhatsApp and clipboard services.
- [ ] Extract UI rendering and navigation.
- [ ] Confirm the refactored app behaves like the baseline.

## Phase 2: Reliability and data integrity
- [ ] Add tests for totals, discounts, deposits, target margins and budget checks.
- [ ] Store complete quote snapshots, including line items and financial inputs.
- [ ] Add stable quote reference IDs.
- [ ] Support reopening and editing saved quotes.
- [ ] Handle storage failures and schema migrations safely.

## Phase 3: Better small-business workflows
- [ ] Customer records and quote history.
- [ ] Quote expiry and additional statuses.
- [ ] Business profile, logo, payment details and terms.
- [ ] Separate direct costs, labour, overheads and tax treatment.
- [ ] Distinguish gross margin, markup and net profit estimates.

## Phase 4: Product infrastructure
- [ ] Validate demand before building accounts and cloud sync.
- [ ] Select a backend only after requirements and cost are understood.
- [ ] Add authentication, backup and cross-device sync.
- [ ] Add privacy, security and data-export controls.

## Release rule

Each phase should be delivered in small reviewable pull requests. Do not merge untested changes or deploy automatically as part of the initial refactor.
