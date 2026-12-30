# Milestone 3 — Accounts and secure cloud-data foundation

## Status: foundation prepared; production activation blocked on backend ownership

This branch proposes Supabase Auth and managed PostgreSQL with row-level security (RLS). It does not connect a live backend, enable sign-up, or migrate customer data. The product owners must first create or confirm a Supabase project under an account they control. Project URL and publishable key belong in deployment environment settings; secrets must never be committed.

## Included
- Business workspaces with owner membership created by a database trigger.
- Owner, admin, member and viewer roles.
- Business profile, catalogue, customers, quotes, quote items, payments, expenses and audit-event tables.
- ZAR-only initial currency, numeric precision and basic field validation.
- Composite foreign keys constrain quote items, payments and customer links to the same workspace.
- RLS enabled for every business-data table; membership-scoped reads and role-scoped writes.
- Server-maintained updated timestamps and workspace-oriented indexes.
- No anonymous/public data access policies.

## Migration
Apply supabase/migrations/202612300001_initial_schema.sql only to a new, founder-controlled Supabase project after review. It does not modify or upload existing localStorage records.

## Required before Phase 3 can be called complete
1. Confirm backend project ownership and create staging/production projects.
2. Configure auth providers, email delivery, redirect URLs and password recovery.
3. Implement sign-up, sign-in, sign-out and session lifecycle in the app.
4. Add workspace creation, invitation and role-management flows.
5. Implement authenticated data repositories and a consent-based local-data migration with validation, idempotency and rollback.
6. Test RLS with two unrelated users and multiple workspaces, including denied cross-tenant reads/writes.
7. Configure backups, restore drills, exports, deletion and audit retention.
8. Add server-side secret management, CSP, rate limits, monitoring and independent security review.

## Data migration safety
The app continues using its existing browser-local quote2 record. Nothing uploads automatically. A future migration must preview counts, offer a downloadable backup, require explicit confirmation, preserve quote snapshots and identifiers where possible, and never delete local data on partial failure.

## Security notes
- RLS helper functions use SECURITY DEFINER with an empty search_path; verify function ownership and grants in the target project.
- Membership management is owner-only. Invitations must use a narrowly scoped server-side acceptance function that verifies a signed invitation.
- Audit records are append-only for clients; production retention and privileged server-side event handling remain to be implemented.
- Never expose service-role or database credentials in browser code.
- This schema is a foundation, not a completed penetration test or compliance certification.
