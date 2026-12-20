-- Adds "regular periods" as a stage answer (Suzi, Dec 20 2026). Safe to run whether or not the first stage SQL ran.
alter table public.assessments add column if not exists stage text;
alter table public.assessments drop constraint if exists assessments_stage_check;
alter table public.assessments add constraint assessments_stage_check
  check (stage in ('regular', 'peri', 'post', 'other', 'not_sure'));
