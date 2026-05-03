-- 017 WITH CHECK on profiles_update_own used subqueries to public.profiles.
-- Under stricter RLS (027+), those reads recurse and block updates — profile_meta never persists
-- (themes stay local-only; public_recipes_view + get_public_profile_meta see empty / none).

create or replace function public.profile_sensitive_unchanged(
  p_uid uuid,
  p_is_admin boolean,
  p_is_banned boolean,
  p_tier text,
  p_stripe text
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = p_uid
      and p.is_admin is not distinct from p_is_admin
      and p.is_banned is not distinct from p_is_banned
      and p.tier is not distinct from p_tier
      and p.stripe_customer_id is not distinct from p_stripe
  );
$$;

revoke all on function public.profile_sensitive_unchanged(uuid, boolean, boolean, text, text) from public;
grant execute on function public.profile_sensitive_unchanged(uuid, boolean, boolean, text, text) to authenticated;
grant execute on function public.profile_sensitive_unchanged(uuid, boolean, boolean, text, text) to service_role;

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
for update
using (auth.uid() = id)
with check (
  auth.uid() = id
  and public.profile_sensitive_unchanged(
    auth.uid(),
    is_admin,
    is_banned,
    tier,
    stripe_customer_id
  )
);
