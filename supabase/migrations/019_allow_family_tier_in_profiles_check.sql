-- Allow private "family" role in tier constraint.
alter table profiles drop constraint if exists profiles_tier_check;
alter table profiles
  add constraint profiles_tier_check
  check (tier in ('free', 'newsletter', 'basic', 'premium', 'pro', 'family'));
