-- Quiz contacts and marketing consent records (Dec 21 2026). One row per email.
-- Holds ONLY contact details and consent proof: never quiz answers, symptoms or results.
-- Server-only: no policies, so nobody can read or write it from the browser.
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  first_name text,
  phone text,
  user_id uuid references auth.users(id) on delete set null,
  health_consent_version text,
  health_consent_at timestamptz,
  email_opt_in boolean not null default false,
  email_opt_in_at timestamptz,
  email_opt_in_version text,
  email_opt_in_text text,
  sms_opt_in boolean not null default false,
  sms_opt_in_at timestamptz,
  sms_opt_in_version text,
  sms_opt_in_text text,
  consent_ip text,
  consent_user_agent text,
  ghl_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists leads_email_key on public.leads (lower(email));
alter table public.leads enable row level security;
grant all on public.leads to service_role;
revoke all on public.leads from anon, authenticated;
