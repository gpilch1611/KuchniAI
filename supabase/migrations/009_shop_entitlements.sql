-- 009_shop_entitlements.sql
-- Server-side ownership for perk shop items.

create table if not exists user_perks (
  user_id uuid references profiles(id) on delete cascade not null,
  perk_id text not null,
  source text not null default 'manual',
  created_at timestamptz not null default now(),
  primary key (user_id, perk_id)
);

create index if not exists idx_user_perks_user on user_perks(user_id);

alter table user_perks enable row level security;

drop policy if exists "user_perks_read_own" on user_perks;
create policy "user_perks_read_own" on user_perks
for select using (auth.uid() = user_id);

drop policy if exists "user_perks_insert_own" on user_perks;
create policy "user_perks_insert_own" on user_perks
for insert with check (auth.uid() = user_id);

drop policy if exists "user_perks_delete_own_or_admin" on user_perks;
create policy "user_perks_delete_own_or_admin" on user_perks
for delete using (
  auth.uid() = user_id
  or exists (select 1 from profiles p where p.id = auth.uid() and p.is_admin)
);
