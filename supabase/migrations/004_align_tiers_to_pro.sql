-- 004_align_tiers_to_pro.sql
-- Align tier vocabulary and RLS from legacy "family" to "pro".

-- Normalize legacy rows first.
update profiles
set tier = 'pro'
where tier = 'family';

-- Replace tier check constraint with "pro".
alter table profiles drop constraint if exists profiles_tier_check;
alter table profiles
  add constraint profiles_tier_check
  check (tier in ('free','newsletter','basic','premium','pro'));

-- Recipes visibility policy should allow pro/admin users.
drop policy if exists "recipes_select" on recipes;
create policy "recipes_select" on recipes for select using (
  author_id = auth.uid()
  or is_published = true
  or exists (select 1 from profiles where id = auth.uid() and (tier = 'pro' or is_admin))
);

-- Family-space policies: replace legacy family tier with pro tier.
drop policy if exists "family_chat_read" on family_chat;
create policy "family_chat_read" on family_chat for select using (
  exists (select 1 from profiles where id = auth.uid() and (tier = 'pro' or is_admin))
);

drop policy if exists "family_chat_insert" on family_chat;
create policy "family_chat_insert" on family_chat for insert with check (
  auth.uid() = user_id and
  exists (select 1 from profiles where id = auth.uid() and (tier = 'pro' or is_admin))
);

drop policy if exists "family_cols_read" on family_collections;
create policy "family_cols_read" on family_collections for select using (
  exists (select 1 from profiles where id = auth.uid() and (tier = 'pro' or is_admin))
);

drop policy if exists "family_cols_insert" on family_collections;
create policy "family_cols_insert" on family_collections for insert with check (
  exists (select 1 from profiles where id = auth.uid() and (tier = 'pro' or is_admin))
);

drop policy if exists "family_col_recipes_read" on family_collection_recipes;
create policy "family_col_recipes_read" on family_collection_recipes for select using (
  exists (select 1 from profiles where id = auth.uid() and (tier = 'pro' or is_admin))
);

drop policy if exists "family_col_recipes_insert" on family_collection_recipes;
create policy "family_col_recipes_insert" on family_collection_recipes for insert with check (
  exists (select 1 from profiles where id = auth.uid() and (tier = 'pro' or is_admin))
);

drop policy if exists "family_shared_read" on family_shared_recipes;
create policy "family_shared_read" on family_shared_recipes for select using (
  exists (select 1 from profiles where id = auth.uid() and (tier = 'pro' or is_admin))
);

drop policy if exists "family_shared_insert" on family_shared_recipes;
create policy "family_shared_insert" on family_shared_recipes for insert with check (
  exists (select 1 from profiles where id = auth.uid() and (tier = 'pro' or is_admin))
);
