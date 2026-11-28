-- Fingerprint of each photo, to catch the same "after" photo being reused for another complaint.
alter table public.media add column if not exists phash bigint;
create index if not exists media_phash_idx on public.media (phash) where phash is not null;
