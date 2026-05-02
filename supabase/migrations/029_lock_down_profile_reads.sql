-- 029_lock_down_profile_reads.sql
-- Remove broad profile table reads and expose only scoped RPCs.

drop policy if exists "profiles_read_all" on public.profiles;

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

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
for select using (auth.uid() = id);

drop policy if exists "profiles_select_admin" on public.profiles;
create policy "profiles_select_admin" on public.profiles
for select using (public.is_current_user_admin());

create or replace function public.get_public_profiles_by_usernames(p_usernames text[])
returns table (
  id uuid,
  username text,
  tier text,
  created_at timestamptz
)
language sql
security definer
set search_path = public
stable
as $$
  select p.id, p.username, p.tier, p.created_at
  from public.profiles p
  where lower(p.username) = any (
    select lower(trim(name))
    from unnest(coalesce(p_usernames, array[]::text[])) as input(name)
    where trim(name) <> ''
  )
  order by p.created_at asc;
$$;

revoke all on function public.get_public_profiles_by_usernames(text[]) from public;
grant execute on function public.get_public_profiles_by_usernames(text[]) to authenticated;

create or replace function public.admin_list_profiles()
returns table (
  id uuid,
  username text,
  is_admin boolean,
  is_banned boolean,
  tier text,
  newsletter boolean,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public
stable
as $$
begin
  if not public.is_current_user_admin() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  return query
  select p.id, p.username, p.is_admin, p.is_banned, p.tier, p.newsletter, p.created_at
  from public.profiles p
  order by p.created_at asc;
end;
$$;

revoke all on function public.admin_list_profiles() from public;
grant execute on function public.admin_list_profiles() to authenticated;
