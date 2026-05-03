-- Break RLS cycle: profiles_select_published_authors -> recipes -> recipes_select -> profiles.
-- Error seen at runtime: PostgREST profCode 42P17, getCurrentUser profile row unavailable.

-- Published recipes for an author (bypasses recipes RLS; safe read-only).
create or replace function public.profile_has_published_recipe(profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.recipes r
    where r.author_id = profile_id
      and coalesce(r.is_published, false) = true
  );
$$;

revoke all on function public.profile_has_published_recipe(uuid) from public;
grant execute on function public.profile_has_published_recipe(uuid) to anon, authenticated;

drop policy if exists "profiles_select_published_authors" on public.profiles;
create policy "profiles_select_published_authors" on public.profiles
for select using (
  not coalesce(profiles.is_banned, false)
  and public.profile_has_published_recipe(profiles.id)
);

-- Same pattern as 028: tier check must not query profiles under recipes RLS.
create or replace function public.auth_user_has_family_space_tier()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and (p.tier in ('pro', 'family') or coalesce(p.is_admin, false) = true)
  );
$$;

revoke all on function public.auth_user_has_family_space_tier() from public;
grant execute on function public.auth_user_has_family_space_tier() to anon, authenticated;

drop policy if exists recipes_select on public.recipes;
create policy recipes_select on public.recipes for select using (
  author_id = auth.uid()
  or is_published = true
  or public.auth_user_has_family_space_tier()
);
