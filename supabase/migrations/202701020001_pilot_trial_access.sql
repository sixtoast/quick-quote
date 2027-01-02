-- Invitation-only pilot access. The 72-hour clock starts on first authenticated use.
-- No browser role can read or modify this table; only the server service role may access it.
create table if not exists public.pilot_trials (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(trim(email)) and length(email) between 3 and 254),
  user_id uuid unique references auth.users(id) on delete cascade,
  invited_at timestamptz not null default now(),
  started_at timestamptz,
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  constraint pilot_trial_start_expiry_pair check (
    (started_at is null and expires_at is null) or
    (started_at is not null and expires_at = started_at + interval '72 hours')
  )
);

create index if not exists pilot_trials_active_expiry_idx
  on public.pilot_trials(expires_at) where revoked_at is null;

alter table public.pilot_trials enable row level security;
revoke all on public.pilot_trials from public, anon, authenticated;
grant all on public.pilot_trials to service_role;
