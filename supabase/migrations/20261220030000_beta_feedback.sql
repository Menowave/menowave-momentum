-- Beta tester check-ins (day 3 and day 14). Owner can write and read her own; founders read in the Table Editor.
create table if not exists public.beta_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  survey text not null check (survey in ('day3', 'day14')),
  answers jsonb not null,
  created_at timestamptz not null default now(),
  unique (user_id, survey)
);
alter table public.beta_feedback enable row level security;
drop policy if exists "own feedback read" on public.beta_feedback;
drop policy if exists "own feedback insert" on public.beta_feedback;
create policy "own feedback read" on public.beta_feedback for select to authenticated using (user_id = auth.uid());
create policy "own feedback insert" on public.beta_feedback for insert to authenticated with check (user_id = auth.uid());
grant select, insert on public.beta_feedback to authenticated;
grant all on public.beta_feedback to service_role;
revoke all on public.beta_feedback from anon;
