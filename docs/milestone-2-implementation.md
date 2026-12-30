# Milestone 2 — Professional application experience

## Goal

Turn the existing browser-local workspace into a coherent, responsive application experience without implying that cloud accounts or synchronisation already exist.

## Delivery status

### 2.1 Workspace shell — complete
- [x] Desktop sidebar with clear navigation labels.
- [x] Mobile bottom navigation with safe-area spacing.
- [x] Wider application canvas and consistent workspace surfaces.
- [x] Visible local-only storage status.
- [x] Page-level breadcrumbs and dynamic page titles.
- [x] Active-page state, keyboard activation and visible focus checks.

### 2.2 Dedicated application pages — complete
- [x] Separate Overview, Quotes, Payments, Expenses and Reports screens.
- [x] Preserve the quote builder, customer directory and catalogue workflows.
- [x] Add Settings for business profile, VAT/EFT details, backup, restore and exports.
- [x] Add page-specific empty states and primary actions.
- [x] Keep payment recording attached to the relevant quote, with a dedicated payment ledger overview.

### 2.3 Shared interaction patterns — complete for the current local app
- [x] Reuse consistent buttons, form controls, cards, status and notification patterns.
- [x] Preserve success, validation, empty and recoverable-error messages.
- [x] Use semantic navigation/main landmarks, associated form labels, live status regions and keyboard-visible focus.
- [x] Add reduced-motion support and responsive layout rules.
- [x] Improve contrast of the new navigation and page-context text.

Note: the current app uses synchronous browser-local data operations, so loading skeletons are not useful yet. Add loading and retry states when asynchronous account/cloud operations are introduced. A formal full-product WCAG audit remains a launch-readiness task.

### 2.4 Verification
- [x] Playwright coverage for all dedicated pages and navigation states.
- [x] Desktop, tablet and mobile viewport checks, including horizontal overflow.
- [x] Keyboard navigation and visible focus smoke checks.
- [x] Automated checks for landmarks, form labels, duplicate IDs and navigation text contrast.
- [x] End-to-end quote creation, customer creation, PDF download, WhatsApp link generation, payment recording and expense entry.
- [x] Backup restore, malformed/oversized backup, quota failure, malformed storage and unavailable storage regression checks.
- [x] Unit tests and Chromium browser smoke suite pass on the latest verified workflow run.

## Constraints and known limitations
- This milestone improves the local application experience; it does not add authentication, cloud sync, subscriptions or a database.
- Business records remain in browser localStorage on the current device.
- Real Android/iOS installation and offline checks, formal accessibility review and a production security review remain later launch-readiness work.
- Preserve existing local data keys and quote snapshot formats.
- Keep this work in a draft pull request until the founders review and explicitly approve it. Do not merge or deploy automatically.
