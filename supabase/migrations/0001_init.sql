-- ChoreWise initial schema
-- All privileged writes happen server-side via the service role key (which
-- bypasses RLS entirely), so the policies below only grant SELECT to
-- authenticated household members. There are deliberately no browser-facing
-- INSERT/UPDATE/DELETE policies: RLS default-denies those for the anon and
-- authenticated roles.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table households (
  id                    uuid primary key default gen_random_uuid(),
  name                  text not null,
  timezone              text not null default 'Europe/Dublin',
  rotation_start_date   date not null,
  rotation_length_weeks integer not null check (rotation_length_weeks > 0),
  shared_space_note     text not null default 'Everyone''s responsible for shared areas between rota days — don''t wait for the next clean day.',
  created_at            timestamptz not null default now()
);

create table household_members (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references households(id) on delete cascade,
  user_id       uuid not null references auth.users(id) on delete cascade,
  role          text not null check (role in ('admin', 'member')),
  display_name  text not null,
  created_at    timestamptz not null default now(),
  unique (household_id, user_id)
);

create table rotation_weeks (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references households(id) on delete cascade,
  week_index    integer not null check (week_index >= 0),
  member_ids    uuid[] not null default '{}',
  unique (household_id, week_index)
);

create table tasks (
  id             uuid primary key default gen_random_uuid(),
  household_id   uuid not null references households(id) on delete cascade,
  name           text not null,
  frequency      text not null check (frequency in ('daily', 'every_n_days', 'weekly', 'monthly')),
  interval_days  integer check (interval_days is null or interval_days > 0),
  sort_order     integer not null default 0,
  checked        boolean not null default false,
  checked_by     uuid references household_members(id) on delete set null,
  checked_at     timestamptz,
  last_reset_at  timestamptz not null default now(),
  created_at     timestamptz not null default now(),
  constraint interval_days_required_for_every_n_days check (
    (frequency = 'every_n_days' and interval_days is not null)
    or (frequency <> 'every_n_days' and interval_days is null)
  )
);

create table supplies (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references households(id) on delete cascade,
  item          text not null,
  running_low   boolean not null default false,
  updated_by    uuid references household_members(id) on delete set null,
  updated_at    timestamptz not null default now(),
  created_at    timestamptz not null default now()
);

create table push_subscriptions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  household_id  uuid not null references households(id) on delete cascade,
  endpoint      text not null unique,
  p256dh        text not null,
  auth          text not null,
  created_at    timestamptz not null default now()
);

create table invites (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references households(id) on delete cascade,
  code          text not null unique,
  expires_at    timestamptz not null,
  created_by    uuid references household_members(id) on delete set null,
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

create index household_members_household_id_idx on household_members(household_id);
create index household_members_user_id_idx on household_members(user_id);
create index rotation_weeks_household_id_idx on rotation_weeks(household_id);
create index tasks_household_id_idx on tasks(household_id);
create index supplies_household_id_idx on supplies(household_id);
create index push_subscriptions_household_id_idx on push_subscriptions(household_id);
create index invites_household_id_idx on invites(household_id);
create index invites_code_idx on invites(code);

-- ---------------------------------------------------------------------------
-- Membership helper functions (security definer to avoid recursive RLS)
-- ---------------------------------------------------------------------------

create or replace function public.is_household_member(p_household_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from household_members
    where household_id = p_household_id
      and user_id = auth.uid()
  );
$$;

create or replace function public.is_household_admin(p_household_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from household_members
    where household_id = p_household_id
      and user_id = auth.uid()
      and role = 'admin'
  );
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table households enable row level security;
alter table household_members enable row level security;
alter table rotation_weeks enable row level security;
alter table tasks enable row level security;
alter table supplies enable row level security;
alter table push_subscriptions enable row level security;
alter table invites enable row level security;

create policy "members can view their households"
  on households for select
  using (is_household_member(id));

create policy "members can view their household roster"
  on household_members for select
  using (is_household_member(household_id));

create policy "members can view rotation weeks"
  on rotation_weeks for select
  using (is_household_member(household_id));

create policy "members can view tasks"
  on tasks for select
  using (is_household_member(household_id));

create policy "members can view supplies"
  on supplies for select
  using (is_household_member(household_id));

-- push_subscriptions and invites hold sensitive/pre-membership data and are
-- only ever read or written by API routes via the service role key, so no
-- policies are defined for them beyond enabling RLS (default deny).

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------

alter publication supabase_realtime add table tasks, supplies, rotation_weeks, household_members, households;
