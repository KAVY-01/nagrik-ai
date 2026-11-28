-- Complaints filed in the labelled test area (Hyderabad, where the team is). Never IMC, never in public counts.
alter table public.complaints add column if not exists is_test boolean not null default false;
