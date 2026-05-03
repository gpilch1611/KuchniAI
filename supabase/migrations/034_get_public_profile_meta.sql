-- Public read of profile_meta for hero / preview (RLS po 027 blokuje SELECT cudzych wierszy).
-- Wywoływane tylko dla obcego user id; właściciel nadal czyta bezpośrednio z profiles.

create or replace function public.get_public_profile_meta(p_user_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_meta jsonb := '{}'::jsonb;
  v_banned boolean;
  v_vis text;
  v_viewer uuid := auth.uid();
begin
  if p_user_id is null then
    return '{}'::jsonb;
  end if;

  select p.is_banned, coalesce(p.profile_meta, '{}'::jsonb)
  into v_banned, v_meta
  from public.profiles p
  where p.id = p_user_id;

  if not found then
    return '{}'::jsonb;
  end if;

  if coalesce(v_banned, false) then
    return '{}'::jsonb;
  end if;

  if v_viewer is not distinct from p_user_id then
    return v_meta;
  end if;

  if public.is_current_user_admin() then
    return v_meta;
  end if;

  select pr.profile_visibility into v_vis
  from public.profile_privacy_rules pr
  where pr.user_id = p_user_id;

  v_vis := coalesce(v_vis, 'public');

  if v_vis = 'private' then
    return '{}'::jsonb;
  end if;

  if v_vis = 'followers_only' then
    if v_viewer is null then
      return '{}'::jsonb;
    end if;
    if not exists (
      select 1
      from public.user_follows uf
      where uf.follower_id = v_viewer
        and uf.followed_id = p_user_id
    ) then
      return '{}'::jsonb;
    end if;
  end if;

  return v_meta;
end;
$$;

revoke all on function public.get_public_profile_meta(uuid) from public;
grant execute on function public.get_public_profile_meta(uuid) to anon, authenticated;
