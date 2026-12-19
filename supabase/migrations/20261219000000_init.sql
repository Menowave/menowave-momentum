-- Menopause Momentum: Phase 1 schema.
-- Principles: every user row is owner-only via RLS; entitlement tables are written only by the server
-- (service role) after verified billing events or audited admin grants; journals are never admin-readable
-- through the app. Content (quiz, focuses, experts, templates) lives in versioned code, referenced by stable keys.

create extension if not exists pgcrypto;

-- ---------- profiles ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text check (char_length(first_name) <= 60),
  timezone text not null default 'America/New_York' check (char_length(timezone) <= 64),
  referral_source text check (char_length(referral_source) <= 80),
  marketing_consent boolean not null default false,
  marketing_consent_at timestamptz,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- assessments (health-related; owner only) ----------
create table public.assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  quiz_version text not null,
  responses jsonb not null,
  ranked jsonb not null,           -- [{focus, score}] as computed by the server at save time
  is_synthetic boolean not null default true,
  created_at timestamptz not null default now()
);
create index on public.assessments (user_id, created_at desc);

-- ---------- focus cycles ----------
create table public.focus_cycles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  focus_key text not null,
  assessment_id uuid references public.assessments(id) on delete set null,
  started_on date not null,
  ended_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index focus_cycles_one_current on public.focus_cycles (user_id) where ended_at is null;

-- ---------- fix unlocks (Free policy record; server-written) ----------
create table public.fix_unlocks (
  user_id uuid not null references auth.users(id) on delete cascade,
  focus_key text not null,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, focus_key)
);

-- ---------- actions ----------
create table public.actions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('personal','expert')),
  template_key text,
  focus_cycle_id uuid references public.focus_cycles(id) on delete set null,
  label text not null check (char_length(label) between 1 and 120),
  frequency_type text not null check (frequency_type in ('daily','weekly')),
  times_per_week int check (times_per_week between 1 and 7),
  target_value numeric check (target_value >= 0),
  target_unit text check (char_length(target_unit) <= 30),
  status text not null default 'active' check (status in ('active','paused','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  check ((frequency_type = 'weekly') = (times_per_week is not null))
);
create unique index actions_one_personal on public.actions (user_id) where kind = 'personal' and status <> 'archived';
create index on public.actions (user_id, status);

-- ---------- action logs + day check-ins ----------
create table public.action_logs (
  action_id uuid not null references public.actions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  local_date date not null,
  created_at timestamptz not null default now(),
  primary key (action_id, local_date)
);
create index on public.action_logs (user_id, local_date);

create table public.checkins (
  user_id uuid not null references auth.users(id) on delete cascade,
  local_date date not null,
  kind text not null default 'action' check (kind in ('action','rest')),
  created_at timestamptz not null default now(),
  primary key (user_id, local_date)
);

-- ---------- journal (Plus) ----------
create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_type text not null check (entry_type in ('symptom','mood','energy','sleep')),
  label text check (char_length(label) <= 80),
  scale_value int not null check (scale_value between 1 and 5),
  occurred_at timestamptz not null default now(),
  note text check (char_length(note) <= 2000),
  is_synthetic boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((entry_type = 'symptom') = (label is not null))
);
create index on public.journal_entries (user_id, occurred_at desc);

-- ---------- memberships (server-written only) ----------
create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tier text not null check (tier in ('plus','club','mec')),
  source text not null check (source in ('stripe','comp','club_verified','mec_verified')),
  status text not null check (status in ('active','trialing','past_due','canceled','pending','incomplete','unpaid')),
  stripe_subscription_id text unique,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  expires_at timestamptz,
  recheck_on date,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.memberships (user_id);

create table public.stripe_customers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  customer_id text not null unique,
  created_at timestamptz not null default now()
);

create table public.billing_events (
  stripe_event_id text primary key,
  type text not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  error text
);

-- Club/MEC access requests (manual verification queue)
create table public.access_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  program text not null check (program in ('club','mec')),
  membership_email text not null check (char_length(membership_email) <= 254),
  status text not null default 'pending' check (status in ('pending','approved','declined')),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create unique index access_requests_one_pending on public.access_requests (user_id, program) where status = 'pending';

create table public.admin_audit (
  id bigserial primary key,
  actor text not null,
  action text not null,
  target_user uuid,
  details jsonb,
  created_at timestamptz not null default now()
);

-- ---------- entitlement function (mirror of src/lib/domain/entitlements.ts) ----------
create or replace function public.has_plus(uid uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.memberships m
    where m.user_id = uid
      and m.status in ('active','trialing','past_due')
      and (m.expires_at is null or m.expires_at > now())
  );
$$;
revoke all on function public.has_plus(uuid) from public, anon;
grant execute on function public.has_plus(uuid) to authenticated, service_role;

-- ---------- updated_at trigger ----------
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;
create trigger t_profiles before update on public.profiles for each row execute function public.touch_updated_at();
create trigger t_actions before update on public.actions for each row execute function public.touch_updated_at();
create trigger t_journal before update on public.journal_entries for each row execute function public.touch_updated_at();
create trigger t_memberships before update on public.memberships for each row execute function public.touch_updated_at();

-- profile row on sign-up
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- profiles: users may not flip is_admin themselves
create or replace function public.guard_profile() returns trigger language plpgsql as $$
begin
  if current_user in ('authenticated','anon') and new.is_admin is distinct from old.is_admin then
    raise exception 'not allowed';
  end if;
  return new;
end; $$;
create trigger t_guard_profile before update on public.profiles for each row execute function public.guard_profile();

-- ---------- Row Level Security ----------
alter table public.profiles enable row level security;
alter table public.assessments enable row level security;
alter table public.focus_cycles enable row level security;
alter table public.fix_unlocks enable row level security;
alter table public.actions enable row level security;
alter table public.action_logs enable row level security;
alter table public.checkins enable row level security;
alter table public.journal_entries enable row level security;
alter table public.memberships enable row level security;
alter table public.stripe_customers enable row level security;
alter table public.billing_events enable row level security;
alter table public.access_requests enable row level security;
alter table public.admin_audit enable row level security;

-- Nothing is reachable by anonymous visitors.
revoke all on all tables in schema public from anon;

create policy "own profile read" on public.profiles for select to authenticated using (id = auth.uid());
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "own assessments read" on public.assessments for select to authenticated using (user_id = auth.uid());
create policy "own assessments insert" on public.assessments for insert to authenticated with check (user_id = auth.uid());

create policy "own cycles read" on public.focus_cycles for select to authenticated using (user_id = auth.uid());
create policy "own cycles insert" on public.focus_cycles for insert to authenticated with check (user_id = auth.uid());
create policy "own cycles update" on public.focus_cycles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "own unlocks read" on public.fix_unlocks for select to authenticated using (user_id = auth.uid());
-- fix_unlocks inserts happen server-side after the Free-policy check.

create policy "own actions read" on public.actions for select to authenticated using (user_id = auth.uid());
create policy "own actions insert" on public.actions for insert to authenticated
  with check (user_id = auth.uid() and (kind = 'personal' or public.has_plus(auth.uid())));
create policy "own actions update" on public.actions for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and (kind = 'personal' or public.has_plus(auth.uid())));

create policy "own logs read" on public.action_logs for select to authenticated using (user_id = auth.uid());
create policy "own logs insert" on public.action_logs for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.actions a where a.id = action_id and a.user_id = auth.uid()));
create policy "own logs delete" on public.action_logs for delete to authenticated using (user_id = auth.uid());

create policy "own checkins read" on public.checkins for select to authenticated using (user_id = auth.uid());
create policy "own checkins insert" on public.checkins for insert to authenticated with check (user_id = auth.uid());
create policy "own checkins delete" on public.checkins for delete to authenticated using (user_id = auth.uid());

-- Journal: read and delete your own forever (no data loss on downgrade); create/edit needs Plus.
create policy "own journal read" on public.journal_entries for select to authenticated using (user_id = auth.uid());
create policy "own journal delete" on public.journal_entries for delete to authenticated using (user_id = auth.uid());
create policy "plus journal insert" on public.journal_entries for insert to authenticated
  with check (user_id = auth.uid() and public.has_plus(auth.uid()));
create policy "plus journal update" on public.journal_entries for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.has_plus(auth.uid()));

create policy "own memberships read" on public.memberships for select to authenticated using (user_id = auth.uid());
create policy "own access requests read" on public.access_requests for select to authenticated using (user_id = auth.uid());
create policy "own access requests insert" on public.access_requests for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending');
-- memberships, stripe_customers, billing_events, admin_audit, fix_unlocks writes: service role only (no policies).

-- Column-level hardening: authenticated users can't write server-owned columns.
revoke insert, update on public.profiles from authenticated;
grant update (first_name, timezone, referral_source, marketing_consent, marketing_consent_at) on public.profiles to authenticated;
revoke insert, update, delete on public.memberships, public.stripe_customers, public.billing_events, public.admin_audit, public.fix_unlocks from authenticated;
revoke select on public.stripe_customers, public.billing_events, public.admin_audit from authenticated;
