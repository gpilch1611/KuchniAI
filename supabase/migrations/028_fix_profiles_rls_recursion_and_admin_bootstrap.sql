-- 028_fix_profiles_rls_recursion_and_admin_bootstrap.sql
-- Fix recursive RLS on profiles and ensure initial admin bootstrap.

-- Helper executed as definer to avoid RLS self-recursion.
create or replace function public.is_current_user_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.is_admin = true
  );
$$;

revoke all on function public.is_current_user_admin() from public;
grant execute on function public.is_current_user_admin() to authenticated;

-- Replace recursive policy from migration 027.
drop policy if exists "profiles_select_admin" on public.profiles;
create policy "profiles_select_admin" on public.profiles
for select using (public.is_current_user_admin());

-- Bootstrap safety: if no admin exists, promote the oldest profile.
do $$
begin
  if not exists (select 1 from public.profiles where is_admin = true) then
    update public.profiles
    set is_admin = true
    where id = (
      select p.id
      from public.profiles p
      order by p.created_at asc
      limit 1
    );
  end if;
end $$;

