-- 1) Explicit table privileges.
-- Supabase projects created after its 2026 default change no longer grant new public tables to
-- anon/authenticated/service_role automatically. Without these grants every signed-in read/write
-- fails ("We couldn't save your results"). Row Level Security policies from the init migration
-- remain the real access control; these grants only let requests reach those policies.
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke all on all tables in schema public from anon;

-- Re-apply the column/table hardening from the init migration (the grant above widened it).
revoke insert, update on public.profiles from authenticated;
grant update (first_name, timezone, referral_source, marketing_consent, marketing_consent_at) on public.profiles to authenticated;
revoke insert, update, delete on public.memberships, public.stripe_customers, public.billing_events, public.admin_audit, public.fix_unlocks from authenticated;
revoke select on public.stripe_customers, public.billing_events, public.admin_audit from authenticated;

-- 2) Quiz hand-off across browsers.
-- Phones often open the sign-in email in a different browser (e.g. Gmail's in-app browser), where
-- the quiz answers saved on the device are not available. Right before sending the sign-in email we
-- park the finished quiz here under an unguessable id that travels in the sign-in link, and claim it
-- (then delete it) once she is signed in. Service role only; rows expire after 2 hours.
create table public.quiz_handoffs (
  id uuid primary key default gen_random_uuid(),
  quiz_version text not null,
  responses jsonb not null,
  focus text,
  created_at timestamptz not null default now()
);
create index on public.quiz_handoffs (created_at);
alter table public.quiz_handoffs enable row level security;
revoke all on public.quiz_handoffs from anon, authenticated;
grant select, insert, delete on public.quiz_handoffs to service_role;
