create extension if not exists pgcrypto;
create table public.workspaces (
 id uuid primary key default gen_random_uuid(),
 name text not null check (length(trim(name)) between 1 and 120),
 owner_user_id uuid not null references auth.users(id) on delete restrict,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.workspace_members (
 workspace_id uuid not null references public.workspaces(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null default 'owner' check (role in ('owner','admin','member','viewer')),
 created_at timestamptz not null default now(), primary key (workspace_id,user_id)
);
create or replace function public.is_workspace_member(target_workspace uuid)
returns boolean language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.workspace_members m where m.workspace_id=target_workspace and m.user_id=(select auth.uid())); $$;
create or replace function public.has_workspace_role(target_workspace uuid, allowed_roles text[])
returns boolean language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.workspace_members m where m.workspace_id=target_workspace and m.user_id=(select auth.uid()) and m.role=any(allowed_roles)); $$;
create or replace function public.add_workspace_owner_membership()
returns trigger language plpgsql security definer set search_path = ''
as $$ begin insert into public.workspace_members(workspace_id,user_id,role) values(new.id,new.owner_user_id,'owner'); return new; end; $$;
create trigger workspaces_add_owner after insert on public.workspaces for each row execute function public.add_workspace_owner_membership();
create table public.business_profiles (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null unique references public.workspaces(id) on delete cascade,
 business_name text not null default 'My Business' check(length(business_name)<=160), business_type text, email text, phone text, address text, vat_number text,
 vat_enabled boolean not null default false, eft_details jsonb not null default '{}'::jsonb check(jsonb_typeof(eft_details)='object'),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.catalogue_items (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 name text not null check(length(trim(name)) between 1 and 180), category text,
 selling_price numeric(12,2) not null default 0 check(selling_price>=0), unit_cost numeric(12,2) not null default 0 check(unit_cost>=0),
 active boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(id,workspace_id)
);
create table public.customers (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 name text not null check(length(trim(name)) between 1 and 180), email text, phone text, address text, notes text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(id,workspace_id)
);
create table public.quotes (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 customer_id uuid, reference text not null, status text not null default 'Draft' check(status in ('Draft','Sent','Accepted','Paid','Declined','Expired')),
 currency char(3) not null default 'ZAR' check(currency='ZAR'), subtotal numeric(12,2) not null default 0 check(subtotal>=0),
 discount numeric(12,2) not null default 0 check(discount>=0), vat_amount numeric(12,2) not null default 0 check(vat_amount>=0),
 total numeric(12,2) not null default 0 check(total>=0), deposit_amount numeric(12,2) not null default 0 check(deposit_amount>=0),
 valid_until date, snapshot jsonb not null default '{}'::jsonb check(jsonb_typeof(snapshot)='object'),
 created_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(id,workspace_id), unique(workspace_id,reference),
 foreign key(customer_id,workspace_id) references public.customers(id,workspace_id) on delete set null
);
create table public.quote_items (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 quote_id uuid not null, description text not null check(length(trim(description)) between 1 and 240),
 quantity numeric(12,3) not null default 1 check(quantity>0), unit_price numeric(12,2) not null default 0 check(unit_price>=0),
 unit_cost numeric(12,2) not null default 0 check(unit_cost>=0), line_total numeric(12,2) not null default 0 check(line_total>=0),
 created_at timestamptz not null default now(), foreign key(quote_id,workspace_id) references public.quotes(id,workspace_id) on delete cascade
);
create table public.payments (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 quote_id uuid not null, amount numeric(12,2) not null check(amount>0), payment_date date not null default current_date,
 method text not null default 'Other' check(method in ('Cash','EFT','Card','Other')), reference text, notes text,
 recorded_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now(),
 foreign key(quote_id,workspace_id) references public.quotes(id,workspace_id) on delete cascade
);
create table public.expenses (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 description text not null check(length(trim(description)) between 1 and 240), amount numeric(12,2) not null check(amount>=0),
 expense_date date not null default current_date, category text not null default 'Other', notes text,
 created_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.audit_events (
 id bigint generated always as identity primary key, workspace_id uuid not null references public.workspaces(id) on delete cascade,
 actor_user_id uuid references auth.users(id) on delete set null, action text not null check(length(action) between 1 and 100),
 entity_type text not null check(length(entity_type) between 1 and 80), entity_id text,
 metadata jsonb not null default '{}'::jsonb check(jsonb_typeof(metadata)='object'), created_at timestamptz not null default now()
);
create index catalogue_items_workspace_idx on public.catalogue_items(workspace_id);
create index customers_workspace_name_idx on public.customers(workspace_id,name);
create index quotes_workspace_created_idx on public.quotes(workspace_id,created_at desc);
create index quote_items_quote_idx on public.quote_items(workspace_id,quote_id);
create index payments_quote_date_idx on public.payments(workspace_id,quote_id,payment_date desc);
create index expenses_workspace_date_idx on public.expenses(workspace_id,expense_date desc);
create index audit_events_workspace_created_idx on public.audit_events(workspace_id,created_at desc);
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = ''
as $$ begin new.updated_at=now(); return new; end; $$;
create trigger workspaces_updated_at before update on public.workspaces for each row execute function public.set_updated_at();
create trigger business_profiles_updated_at before update on public.business_profiles for each row execute function public.set_updated_at();
create trigger catalogue_items_updated_at before update on public.catalogue_items for each row execute function public.set_updated_at();
create trigger customers_updated_at before update on public.customers for each row execute function public.set_updated_at();
create trigger quotes_updated_at before update on public.quotes for each row execute function public.set_updated_at();
create trigger expenses_updated_at before update on public.expenses for each row execute function public.set_updated_at();
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.business_profiles enable row level security;
alter table public.catalogue_items enable row level security;
alter table public.customers enable row level security;
alter table public.quotes enable row level security;
alter table public.quote_items enable row level security;
alter table public.payments enable row level security;
alter table public.expenses enable row level security;
alter table public.audit_events enable row level security;
create policy "workspace members read workspace" on public.workspaces for select to authenticated using(public.is_workspace_member(id));
create policy "users create owned workspace" on public.workspaces for insert to authenticated with check(owner_user_id=(select auth.uid()));
create policy "admins update workspace" on public.workspaces for update to authenticated using(public.has_workspace_role(id,array['owner','admin'])) with check(public.has_workspace_role(id,array['owner','admin']));
create policy "owners delete workspace" on public.workspaces for delete to authenticated using(public.has_workspace_role(id,array['owner']));
create policy "members read memberships" on public.workspace_members for select to authenticated using(public.is_workspace_member(workspace_id));
create policy "owners manage memberships" on public.workspace_members for all to authenticated using(public.has_workspace_role(workspace_id,array['owner'])) with check(public.has_workspace_role(workspace_id,array['owner']));
create policy "members read business profile" on public.business_profiles for select to authenticated using(public.is_workspace_member(workspace_id));
create policy "admins manage business profile" on public.business_profiles for all to authenticated using(public.has_workspace_role(workspace_id,array['owner','admin'])) with check(public.has_workspace_role(workspace_id,array['owner','admin']));
create policy "members read catalogue" on public.catalogue_items for select to authenticated using(public.is_workspace_member(workspace_id));
create policy "admins manage catalogue" on public.catalogue_items for all to authenticated using(public.has_workspace_role(workspace_id,array['owner','admin'])) with check(public.has_workspace_role(workspace_id,array['owner','admin']));
create policy "members read customers" on public.customers for select to authenticated using(public.is_workspace_member(workspace_id));
create policy "members manage customers" on public.customers for all to authenticated using(public.has_workspace_role(workspace_id,array['owner','admin','member'])) with check(public.has_workspace_role(workspace_id,array['owner','admin','member']));
create policy "members read quotes" on public.quotes for select to authenticated using(public.is_workspace_member(workspace_id));
create policy "members manage quotes" on public.quotes for all to authenticated using(public.has_workspace_role(workspace_id,array['owner','admin','member'])) with check(public.has_workspace_role(workspace_id,array['owner','admin','member']));
create policy "members read quote items" on public.quote_items for select to authenticated using(public.is_workspace_member(workspace_id));
create policy "members manage quote items" on public.quote_items for all to authenticated using(public.has_workspace_role(workspace_id,array['owner','admin','member'])) with check(public.has_workspace_role(workspace_id,array['owner','admin','member']));
create policy "members read payments" on public.payments for select to authenticated using(public.is_workspace_member(workspace_id));
create policy "members manage payments" on public.payments for all to authenticated using(public.has_workspace_role(workspace_id,array['owner','admin','member'])) with check(public.has_workspace_role(workspace_id,array['owner','admin','member']));
create policy "members read expenses" on public.expenses for select to authenticated using(public.is_workspace_member(workspace_id));
create policy "members manage expenses" on public.expenses for all to authenticated using(public.has_workspace_role(workspace_id,array['owner','admin','member'])) with check(public.has_workspace_role(workspace_id,array['owner','admin','member']));
create policy "members read audit" on public.audit_events for select to authenticated using(public.is_workspace_member(workspace_id));
create policy "members append audit" on public.audit_events for insert to authenticated with check(public.is_workspace_member(workspace_id) and actor_user_id=(select auth.uid()));
