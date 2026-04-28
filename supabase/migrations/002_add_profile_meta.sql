-- Add missing profile metadata column used by frontend API
alter table profiles
  add column if not exists profile_meta jsonb default '{}'::jsonb;
