# Quick Quote Privacy Operations and Launch Checklist

**Purpose:** Engineering and operations checklist; not a certification of compliance.

## Known baseline from project documentation

- The documented prototype is a static/browser-based app.
- Saved quotes are described as being stored in browser localStorage.
- The README says there is no account or cloud-sync system.
- The prototype can share quote content through WhatsApp, clipboard and PDF export.
- These statements must be rechecked against the deployed version before publication.

## Before public launch

### Governance
- [ ] Insert the full legal names of both founders and document that Digital Grove is the public-facing brand / trading name, not a registered company.
- [ ] Record the founders' intended 50/50 ownership and profit-sharing arrangement in a separate founder agreement, including contributions, decision-making, deadlock, exit, IP ownership and dispute handling.
- [ ] Confirm with a South African attorney the appropriate legal structure and who is the contracting provider / POPIA responsible party for each activity. Company registration is not assumed to be a launch prerequisite; do not describe the venture as a partnership or other legal form until confirmed.
- [ ] Confirm with South African counsel the correct responsible-party and contracting-party wording for the founders' actual arrangement.
- [ ] Decide with appropriate advice whether and when a separate entity would be useful; update contracts and notices if the legal structure changes.
- [ ] Identify the responsible party / legal entity and its address.
- [ ] Appoint and register an Information Officer and deputy where required; confirm current Information Regulator process.
- [ ] Maintain an information inventory and record of processing activities.
- [ ] Assess whether a POPIA impact assessment is needed and complete it where appropriate.
- [ ] Decide whether Quick Quote is a responsible party, operator, or both for each processing activity.
- [ ] Approve a retention schedule and secure deletion process.
- [ ] Train people who can access support, hosting, repositories or production data.

### Technical discovery
- [ ] Inspect production code and all deployed domains.
- [ ] Inventory localStorage, sessionStorage, IndexedDB, cookies, service-worker caches and browser permissions.
- [ ] Inventory hosting, DNS, CDN, fonts, analytics, error reporting, email, support, payment and other providers.
- [ ] Identify log fields, IP address processing, retention, access controls and provider locations.
- [ ] Check whether quote/customer data is transmitted in URLs, telemetry, logs or third-party requests.
- [ ] Check PWA install/offline behaviour and what happens on shared devices.
- [ ] Confirm HTTPS, security headers, dependency updates and secret handling.

### User controls and notices
- [ ] Publish reviewed Privacy Policy, Terms and Conditions and storage/cookie notice.
- [ ] Link notices from the app's visible footer/settings and relevant collection points.
- [ ] Explain local-only storage and data-loss implications in the UI.
- [ ] Provide working export and deletion controls and test them.
- [ ] Provide a privacy contact and rights-request workflow.
- [ ] Avoid collecting customer data that is not needed.
- [ ] Ensure any consent is specific, informed, recorded where appropriate, and not bundled with unrelated terms.

### Third parties and transfers
- [ ] List each operator / provider, purpose, data categories and location.
- [ ] Sign POPIA-compliant operator agreements where required.
- [ ] Assess cross-border transfers under POPIA section 72.
- [ ] Review provider security, subprocessors, deletion and breach-notification terms.
- [ ] Review WhatsApp / external sharing disclosures.

### Incident readiness
- [ ] Assign incident lead and escalation contacts.
- [ ] Preserve logs and evidence safely while limiting access.
- [ ] Assess affected data subjects, information, systems and likely harm.
- [ ] Obtain legal advice promptly and assess notification obligations under POPIA section 22.
- [ ] Notify the Information Regulator and affected data subjects as required by law, as soon as reasonably possible, subject to lawful exceptions and directions.
- [ ] Record decisions, remediation and follow-up.

### Paid plans (only before enabling payments)
- [ ] Confirm merchant of record and payment provider.
- [ ] Document payment data flow; avoid storing card data in Quick Quote.
- [ ] Complete price, renewal, cancellation, refund and consumer disclosures.
- [ ] Ensure billing data retention and deletion are documented.
- [ ] Review CPA and ECTA requirements with South African counsel.

## Release gate

Do not describe Quick Quote as POPIA-compliant or legally approved merely because draft documents exist. Public launch requires verified data-flow facts, completed provider and legal-entity details, implemented controls, and review by a qualified South African legal professional.
