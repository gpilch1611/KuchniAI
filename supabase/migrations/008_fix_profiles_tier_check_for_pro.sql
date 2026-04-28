-- Ensure legacy tier values do not block tightening the constraint.
update profiles
set tier = 'pro'
where tier = 'family';

alter table profiles drop constraint if exists profiles_tier_check;

alter table profiles
  add constraint profiles_tier_check
  check (tier in ('free', 'newsletter', 'basic', 'premium', 'pro'));
