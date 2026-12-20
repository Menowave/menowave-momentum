-- Her midlife stage from the quiz (health-related, so it lives on the owner-only assessment row).
alter table public.assessments add column if not exists stage text
  check (stage in ('peri', 'post', 'other', 'not_sure'));
