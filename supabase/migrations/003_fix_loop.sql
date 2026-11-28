-- The closing loop: officer "after" photo → automatic fix check → citizen confirms.
alter table public.complaints
  add column if not exists phone_enc text,            -- AES-GCM encrypted, only so we can ask "is it fixed?"; never shown
  add column if not exists citizen_token_hash text,   -- web (Try-it) complaints: lets that browser confirm the fix
  add column if not exists resolved_at timestamptz,   -- officer submitted an after photo that passed the check
  add column if not exists closed_at timestamptz,     -- citizen confirmed fixed
  add column if not exists fix_check jsonb,           -- last fix check: distance, time order, AI verdict, reasons
  add column if not exists reopen_count int not null default 0;
