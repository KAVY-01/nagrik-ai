-- Webhook providers may deliver the same message more than once. Each message id is processed once.
create table if not exists public.inbound_messages (
  id          text primary key,
  provider    text not null,
  received_at timestamptz not null default now()
);
alter table public.inbound_messages enable row level security;
