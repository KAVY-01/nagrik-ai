-- Per-IP rate limit for the public web form (IP stored only as a salted hash).
create table if not exists public.rate_hits (
  key  text not null,
  at   timestamptz not null default now()
);
create index if not exists rate_hits_key_at_idx on public.rate_hits (key, at);
alter table public.rate_hits enable row level security;
