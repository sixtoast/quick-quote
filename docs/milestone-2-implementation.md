# Milestone 2 — Professional application experience

## Goal

Turn the existing browser-local workspace into a coherent, responsive SaaS-style application experience without implying that cloud accounts or synchronisation already exist.

## Delivery slices

### 2.1 Workspace shell (in progress)
- [x] Add a desktop workspace sidebar with clear navigation labels.
- [x] Add a compact mobile bottom navigation with safe-area spacing.
- [x] Establish a wider application canvas, consistent workspace surfaces and responsive layout tokens.
- [x] Keep the local-only storage status visible in the navigation.
- [ ] Add page-level breadcrumbs and a dynamic page title.
- [ ] Add active-page state tests and keyboard navigation checks.

### 2.2 Dedicated application pages
- [ ] Separate the current combined saved-quotes and finance screen into Overview, Quotes, Payments, Expenses and Reports pages.
- [ ] Keep the existing quote builder, customer directory and catalogue workflows intact during extraction.
- [ ] Add Settings for business profile, quote defaults, data export and privacy information.
- [ ] Add page-specific empty states and useful primary actions.

### 2.3 Shared interaction patterns
- [ ] Standardise buttons, form fields, tables, dialogs, status badges and notifications.
- [ ] Add loading, empty, success, validation and recoverable-error states.
- [ ] Improve keyboard focus order, landmarks, labels and screen-reader announcements.
- [ ] Check contrast, reduced motion and narrow viewport overflow.

### 2.4 Verification
- [ ] Extend Playwright coverage for each page and navigation state.
- [ ] Test representative desktop, tablet and mobile viewport sizes.
- [ ] Verify all existing quote, customer, payment, finance, PDF and WhatsApp workflows remain functional.
- [ ] Run accessibility checks and resolve high-impact issues.

## Constraints
- This milestone is a presentation and workflow improvement, not the cloud-backend milestone.
- Do not add sign-up, sign-in, subscriptions or a database in this milestone.
- Keep business records local until the account/data architecture is approved and implemented.
- Preserve all existing local data keys and quote snapshot formats.
- Do not merge or deploy automatically.
