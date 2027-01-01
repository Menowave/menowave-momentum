-- Anonymous daily count of quiz starts (Suzi, Jan 1 2027). One number per day, nothing about her, no answers.
create table if not exists public.quiz_starts (
  day date primary key,
  starts integer not null default 0
);
alter table public.quiz_starts enable row level security;
revoke all on public.quiz_starts from anon, authenticated;
grant select, insert, update on public.quiz_starts to service_role;

create or replace function public.count_quiz_start() returns void
language sql security definer set search_path = public as $$
  insert into public.quiz_starts (day, starts) values ((now() at time zone 'America/Boise')::date, 1)
  on conflict (day) do update set starts = public.quiz_starts.starts + 1;
$$;
revoke execute on function public.count_quiz_start() from public, anon, authenticated;
grant execute on function public.count_quiz_start() to service_role;
