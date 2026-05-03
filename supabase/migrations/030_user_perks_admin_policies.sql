-- Allow admins to read and insert shop entitlements for any user (support / moderation).
-- DELETE already allowed for admin in 009_shop_entitlements.sql.

drop policy if exists "user_perks_select_admin" on public.user_perks;
create policy "user_perks_select_admin" on public.user_perks
for select using (public.is_current_user_admin());

drop policy if exists "user_perks_insert_admin" on public.user_perks;
create policy "user_perks_insert_admin" on public.user_perks
for insert with check (public.is_current_user_admin());
