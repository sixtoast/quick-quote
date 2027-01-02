# Quick Quote — controlled business pilot

## Purpose

This is a limited evaluation of an unfinished product. The pilot exists to collect usability feedback from a small number of South African small businesses before a wider release. It is not a free production subscription or a transfer of ownership.

## Pilot limits

- **Duration:** 14 calendar days from the date access is provided.
- **Participants:** invited businesses only; one business and one nominated tester per invitation.
- **Use:** evaluation and feedback only. Do not rely on Quick Quote to run live business operations.
- **Data:** use fictional/sample data only. Do not enter real customer personal information, banking/EFT details, confidential business records or commercially sensitive information.
- **Sharing:** do not forward the pilot link, publish screenshots containing private information, redistribute the app, or share copies of its source code or assets.
- **No onward access:** do not create accounts or access for other people on behalf of the founders.
- **End of pilot:** access may be withdrawn when the evaluation period ends. Participants should not expect their locally stored data to be retained or transferred.

These are proposed pilot rules for participant communication, not technical access controls or a substitute for a reviewed legal agreement.

## Important technical limitations

The current pilot build stores business data in the browser on the device being used. It does not provide account sign-in, cloud synchronisation, shared workspaces, or reliable cross-device recovery. Clearing browser data, changing devices, or browser storage failure may result in loss of test data. Exported backups are sensitive and should not contain real customer data during this pilot.

The cloud database work in the repository is groundwork only. It is not connected to the PWA. Do not describe the product as cloud-backed, secure for live customer records, or production-ready.

## What participants should test

1. Set up a sample business profile and catalogue.
2. Create several sample quotes with different line items and totals.
3. Save and edit quotes; change their statuses.
4. Add sample customers and inspect customer history.
5. Record sample partial and full payments.
6. Add sample expenses and review reports.
7. Preview and download a sample PDF.
8. Try the experience on a phone and desktop; note any layout or usability problems.
9. Report confusing wording, broken actions, slow screens and missing features.

## Feedback requested

For each issue, ask for:
- Device and browser.
- What they were trying to do.
- Steps taken.
- What they expected.
- What happened instead.
- Screenshot or screen recording with all personal/business information removed.

Ask participants not to send customer lists, invoices, banking details, passwords or other confidential material.

## Founder checklist before inviting anyone

- [ ] Confirm the exact preview URL and verify it loads on mobile and desktop.
- [ ] Complete the manual regression checklist in `docs/manual-test-checklist.md`.
- [ ] Verify PDF generation, quote editing, customer history, payment tracking and backup/restore.
- [ ] Confirm the visible pilot notice and local-storage warning are present in the build being shared.
- [ ] Send the invitation and record each participant's start and end dates.
- [ ] Share the link individually; do not post it publicly.
- [ ] Send one midpoint check-in and one closing feedback request.
- [ ] Revoke/stop sharing access after the agreed period where technically possible.

## Access-control caveat

The current application has no authentication or invitation system. Anyone who obtains the preview URL may be able to open it, and the founders cannot technically enforce a 14-day expiry, one-user limit, quote limit, or prevent copying from this static preview. These limits are operational expectations only. Do not promise that the preview is access-controlled.

For enforceable limits, implement authentication and server-side entitlements before expanding the pilot. A client-side timer or hidden button is not a security boundary.
