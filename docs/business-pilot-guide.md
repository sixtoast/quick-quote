# Quick Quote — controlled business pilot

## Purpose

This is a limited evaluation of an unfinished product. The pilot exists to collect usability feedback from a small number of South African small businesses before a wider release. It is not a free production subscription or a transfer of ownership.

## Pilot limits

- **Duration:** 72 hours from the first successful sign-in.
- **Participants:** invited businesses only; one business and one nominated tester per invitation.
- **Use:** evaluation and feedback only. Do not rely on Quick Quote to run live business operations.
- **Data:** use fictional/sample data only. Do not enter real customer personal information, banking/EFT details, confidential business records or commercially sensitive information.
- **Sharing:** do not forward the pilot link, publish screenshots containing private information, redistribute the app, or share copies of its source code or assets.
- **No onward access:** do not create accounts or access for other people on behalf of the founders.
- **End of pilot:** access may be withdrawn when the evaluation period ends. Participants should not expect their locally stored data to be retained or transferred.

These are participant rules supported by an invitation and trial-expiry gate. They do not prevent copying or redistribution, and they are not a substitute for a reviewed legal agreement.

## Important technical limitations

The pilot build now requires an invited Supabase account to enter the workspace. Business records are still stored locally in that tester's browser and are namespaced by invited account on that device. There is no cloud synchronisation, shared workspace, or reliable cross-device recovery. Clearing browser data, changing devices, or browser storage failure may result in loss of test data. Exported backups are sensitive and should not contain real customer data during this pilot.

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

## Access-control implementation

The pilot branch includes invitation-based Supabase authentication and a server endpoint that checks each invited user's trial record. The 72-hour clock starts at the first successful authenticated workspace check. Access is checked again while the app is open, and the workspace is gated when the server reports expiry or revocation.

This is an initial access gate, not DRM or a guarantee against copying. The repository is currently public, browser code can be inspected, and local data is not stored in a server-authoritative workspace. Do not claim the trial prevents copying, screenshots, or source-code access. Before a commercial launch, make the repository private, move business data to authenticated server-side storage, add rate limiting and monitoring, and complete an independent security review.

## Deployment activation required before invitations

The code is not active until the owners configure these Vercel environment variables and apply the new SQL migration to their own Supabase project:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-side only; never add it to browser code)
- `PILOT_ADMIN_SECRET` (long random secret used to authorise founder invitations)
- `PILOT_REDIRECT_URL` (the exact HTTPS URL ending in `/app.html`)

Apply `supabase/migrations/202701020001_pilot_trial_access.sql` after the existing initial schema. Configure Supabase Auth email delivery and allowed redirect URLs for the preview domain.

To invite a business, send a POST request to `/api/pilot/invite` with JSON `{"email":"tester@example.co.za"}` and header `x-pilot-admin-secret: [PILOT_ADMIN_SECRET]`. The endpoint creates an email invitation and a pending trial record. The clock starts when the invited user first completes authentication and enters the workspace. The invite endpoint must only be used by the founders; never put the admin secret in the browser or send it to testers. To revoke an invitation, POST the tester email to `/api/pilot/revoke` with the same `x-pilot-admin-secret` header. Access checks will then deny that account.
