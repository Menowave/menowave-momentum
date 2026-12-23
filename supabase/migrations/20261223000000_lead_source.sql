-- Where a woman first found the app (app.menowave.org/msg, /ig, ...). A short label only.
-- Kept in our own database; never quiz answers; never sent to GHL, ad or analytics tools.
alter table public.leads add column if not exists source text check (source is null or char_length(source) <= 20);
