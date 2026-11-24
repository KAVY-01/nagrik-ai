-- Nagrik AI: initial schema. Applied by `npm run db:migrate`.
-- All tables have RLS on with NO policies: only server code (service role / direct DB) can touch them.
-- The public never talks to the database directly; public pages go through our API, which strips private fields.

create extension if not exists postgis with schema extensions;

-- 85 IMC wards (loaded by `npm run db:wards` from src/data/wards_indore.geojson.json)
create table if not exists public.wards (
  ward_no     int primary key,
  ward_name   text not null,
  lgd_code    int,
  zone        text,                       -- NULL until we have a sourced ward→zone list
  geom        extensions.geometry(MultiPolygon, 4326) not null
);
create index if not exists wards_geom_idx on public.wards using gist (geom);

create sequence if not exists public.complaint_no_seq start 1;

create table if not exists public.complaints (
  id            uuid primary key default gen_random_uuid(),
  public_id     text unique not null default ('NGR-' || lpad(nextval('public.complaint_no_seq')::text, 4, '0')),
  category      text not null check (category in (
                  'garbage_dump','garbage_vehicle','dustbin_overflow','dead_animal','public_toilet',
                  'pothole_road','streetlight','sewer_drainage','water_leak','dangerous_other')),
  confidence    real not null,
  severity      text not null check (severity in ('low','medium','high')),
  summary_en    text not null,
  summary_hi    text not null,
  transcript    text,
  location_hint text,
  lat           double precision,
  lng           double precision,
  location      extensions.geography(Point, 4326),
  ward_no       int references public.wards(ward_no),
  department    text,
  sla_hours     int,
  sla_due_at    timestamptz,
  status        text not null default 'open' check (status in (
                  'awaiting_location','needs_confirmation','open','in_progress',
                  'resolved_pending','closed','flagged','needs_review')),
  upvotes       int not null default 0,      -- duplicate reports merged into this one
  parent_id     uuid references public.complaints(id),
  channel       text not null check (channel in ('whatsapp','web')),
  phone_hash    text,                         -- sha256(phone + salt); raw number never stored
  has_faces_or_plates boolean not null default false,
  model         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists complaints_location_idx on public.complaints using gist (location);
create index if not exists complaints_status_idx on public.complaints (status, category);

create table if not exists public.media (
  id            uuid primary key default gen_random_uuid(),
  complaint_id  uuid not null references public.complaints(id) on delete cascade,
  kind          text not null check (kind in ('before','after','voice')),
  storage_path  text not null,
  blurred_path  text,
  mime          text not null,
  exif_lat      double precision,
  exif_lng      double precision,
  exif_time     timestamptz,
  created_at    timestamptz not null default now()
);

create table if not exists public.events (
  id            bigint generated always as identity primary key,
  complaint_id  uuid not null references public.complaints(id) on delete cascade,
  type          text not null,  -- created | duplicate | assigned | after_photo | truth_check | citizen_confirm
  payload       jsonb not null default '{}',
  created_at    timestamptz not null default now()
);

create table if not exists public.ai_logs (
  id            bigint generated always as identity primary key,
  complaint_id  uuid references public.complaints(id) on delete set null,
  task          text not null,   -- triage | compare | blur
  model         text,
  input_kinds   text[] not null default '{}',
  output        jsonb,
  ok            boolean not null,
  ms            int,
  created_at    timestamptz not null default now()
);

alter table public.wards      enable row level security;
alter table public.complaints enable row level security;
alter table public.media      enable row level security;
alter table public.events     enable row level security;
alter table public.ai_logs    enable row level security;

-- Private bucket for photos / voice notes (served only via short-lived signed URLs)
insert into storage.buckets (id, name, public)
values ('media', 'media', false)
on conflict (id) do nothing;
