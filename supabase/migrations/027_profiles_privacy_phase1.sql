-- 027_profiles_privacy_phase1.sql
-- Phase 1 privacy hardening for profiles with backward-compatible RPCs.

-- Remove broad profile reads and replace with least-privilege SELECT policies.
drop policy if exists "profiles_read_all" on public.profiles;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
for select using (auth.uid() = id);

drop policy if exists "profiles_select_admin" on public.profiles;
create policy "profiles_select_admin" on public.profiles
for select using (
  exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.is_admin = true
  )
);

-- Narrow public projection for non-sensitive cross-user needs (e.g. DM legacy migration).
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
as $$
  with normalized as (
    select distinct lower(trim(v)) as uname
    from unnest(coalesce(p_usernames, array[]::text[])) as t(v)
    where nullif(trim(v), '') is not null
    limit 500
  )
  select p.id, p.username, p.tier, p.created_at
  from public.profiles p
  join normalized n on lower(p.username) = n.uname
  where p.is_banned = false
  order by p.created_at asc;
$$;

revoke all on function public.get_public_profiles_by_usernames(text[]) from public;
grant execute on function public.get_public_profiles_by_usernames(text[]) to authenticated;

-- Admin-only all-users list for moderation/dashboard paths.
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
as $$
begin
  if not exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.is_admin = true
  ) then
    raise exception 'admin_required' using errcode = '42501';
  end if;

  return query
  select p.id, p.username, p.is_admin, p.is_banned, p.tier, p.newsletter, p.created_at
  from public.profiles p
  order by p.created_at asc;
end;
$$;

revoke all on function public.admin_list_profiles() from public;
grant execute on function public.admin_list_profiles() to authenticated;

-- Least-breaking mitigation for username->email lookup:
-- keep function contract for login compatibility, but normalize input and ignore banned users.
create or replace function public.get_email_by_username(uname text)
returns text
language sql
security definer
set search_path = public, auth
as $$
  select u.email
  from auth.users u
  join public.profiles p on p.id = u.id
  where lower(p.username) = lower(trim(coalesce(uname, '')))
    and length(trim(coalesce(uname, ''))) between 3 and 64
    and p.is_banned = false
  limit 1;
$$;

revoke all on function public.get_email_by_username(text) from public;
grant execute on function public.get_email_by_username(text) to anon, authenticated;
