import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL(path, import.meta.url), "utf8");

test("pilot trial records are private and enforce a fixed 72-hour window", async () => {
  const sql = await read("../supabase/migrations/202701020001_pilot_trial_access.sql");
  assert.match(sql, /create table if not exists public\.pilot_trials/i);
  assert.match(sql, /enable row level security/i);
  assert.match(sql, /revoke all on public\.pilot_trials from public, anon, authenticated/i);
  assert.match(sql, /expires_at = started_at \+ interval '72 hours'/i);
});

test("server access check verifies the Supabase identity and starts trial once", async () => {
  const source = await read("../api/pilot/access.js");
  assert.match(source, /auth\/v1\/user/);
  assert.match(source, /user_id: user\.id, started_at: startedAt, expires_at: expiresAt/);
  assert.match(source, /72 \* 60 \* 60 \* 1000/);
  assert.match(source, /remainingMs <= 0/);
  assert.match(source, /trial\.user_id !== user\.id/);
});

test("pilot invitation endpoint requires the founder-only secret", async () => {
  const source = await read("../api/pilot/invite.js");
  assert.match(source, /PILOT_ADMIN_SECRET/);
  assert.match(source, /timingSafeEqual/);
  assert.match(source, /auth\/v1\/invite/);
  assert.doesNotMatch(source, /SUPABASE_SERVICE_ROLE_KEY.*window/i);
});

test("workspace scripts are not loaded until access succeeds and data is account-scoped", async () => {
  const html = await read("../app.html");
  const access = await read("../src/pilot/access.js");
  const main = await read("../src/main.js");
  assert.match(html, /id="pilotGate"/);
  assert.match(html, /src="\.\/src\/pilot\/access\.js"/);
  assert.doesNotMatch(html, /src="\.\/src\/main\.js"/);
  assert.match(access, /await import\("\.\.\/main\.js"\)/);
  assert.match(main, /qq_pilot_workspace_/);
});

test("business pilot materials consistently describe a three-day evaluation", async () => {
  const guide = await read("../docs/business-pilot-guide.md");
  const invitation = await read("../docs/business-pilot-invitation.md");
  assert.match(guide, /72 hours from the first successful sign-in/i);
  assert.match(invitation, /72 hours from the first time you sign in/i);
  assert.doesNotMatch(guide + invitation, /14-day|14 days/i);
});

test("founders can revoke a trial using the protected administration endpoint", async () => {
  const source = await read("../api/pilot/revoke.js");
  assert.match(source, /PILOT_ADMIN_SECRET/);
  assert.match(source, /timingSafeEqual/);
  assert.match(source, /revoked_at: new Date\(\)\.toISOString\(\)/);
});
