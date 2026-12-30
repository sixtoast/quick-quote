# Quick Quote product platform roadmap

## Product direction

Quick Quote is moving from a single-page quoting prototype towards a premium SaaS platform for South African small businesses. The public marketing website and the signed-in business workspace are separate product surfaces.

## Delivery phases

### Phase 1 — Public website and product separation
- [x] Create a dedicated public marketing homepage.
- [x] Move the existing quoting application to a separate workspace route (app.html).
- [x] Give the public site a responsive navigation, product story, feature sections and calls to action.
- [x] Keep the PWA install target pointed at the business workspace.
- [x] Cache both public and workspace routes for offline shell navigation.
- [x] Add automated route, link and manifest checks.

### Phase 2 — Professional application experience
- [x] Replace the current prototype-style application layout with a consistent SaaS shell (responsive sidebar and mobile navigation foundation).
- [x] Add a desktop sidebar, workspace header and responsive mobile navigation.\n- [ ] Add page-level breadcrumbs and dynamic page titles.
- [ ] Build dedicated dashboard, quotes, customers, catalogue, payments, expenses, reports and settings pages.
- [ ] Add empty, loading, error, success and confirmation states.
- [ ] Establish shared design tokens, form controls, tables, dialogs and notification patterns.
- [ ] Run keyboard, accessibility, responsive and browser regression testing.

### Phase 3 — Accounts and secure cloud data
- [ ] Confirm the production backend project and environment ownership before connecting business data.
- [ ] Implement sign-up, sign-in, sign-out, password reset and account recovery.
- [ ] Design multi-tenant business/workspace membership and roles.
- [ ] Move business profiles, catalogue, customers, quotes, payments and expenses into a managed database.
- [ ] Enforce row-level access controls and verify cross-account isolation.
- [ ] Add migration, backup, recovery, audit and data export processes.
- [ ] Keep secrets server-side; expose only publishable client configuration.

### Phase 4 — Commercial readiness
- [ ] Finalise Free and Pro entitlements and usage limits.
- [ ] Implement subscription checkout, billing portal, invoices and cancellation handling.
- [ ] Add product analytics and privacy-respecting operational monitoring.
- [ ] Publish terms, privacy notice, data retention and support processes.
- [ ] Review South African tax, POPIA, consumer and electronic communications requirements with qualified advisers.

### Phase 5 — Launch quality
- [ ] Complete end-to-end testing across desktop and mobile browsers.
- [ ] Test PWA installation and offline behaviour on real devices.
- [ ] Run security review, dependency review and accessibility audit.
- [ ] Add production domain, metadata, sitemap, robots rules and search previews.
- [ ] Complete a controlled beta before public launch.

## Current limitations

The marketing website is a product presentation, not proof that every advertised workflow is already cloud-backed. The workspace currently stores business data in browser localStorage. There is no production authentication, multi-user cloud database, subscription billing or account sync yet. Do not describe the service as secure cloud storage or a live paid SaaS until those phases are implemented and tested.
