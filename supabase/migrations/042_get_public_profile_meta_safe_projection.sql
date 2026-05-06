-- Public profile_meta must not expose owner-only settings or hidden social graph data.
-- Owners/admins still receive the full JSON; public callers receive display-safe fields only.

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
  v_vis text := 'public';
  v_show_followers boolean := true;
  v_show_following boolean := true;
  v_show_social_links boolean := true;
  v_viewer uuid := auth.uid();
  v_followers jsonb := '[]'::jsonb;
  v_following jsonb := '[]'::jsonb;
begin
  if p_user_id is null then
    return '{}'::jsonb;
  end if;

  select p.is_banned, coalesce(p.profile_meta, '{}'::jsonb)
  into v_banned, v_meta
  from public.profiles p
  where p.id = p_user_id;

  if not found or coalesce(v_banned, false) then
    return '{}'::jsonb;
  end if;

  if v_viewer is not distinct from p_user_id then
    return v_meta;
  end if;

  if public.is_current_user_admin() then
    return v_meta;
  end if;

  select
    coalesce(pr.profile_visibility, 'public'),
    coalesce(pr.show_followers, true),
    coalesce(pr.show_following, true),
    coalesce(pr.show_social_links, true)
  into v_vis, v_show_followers, v_show_following, v_show_social_links
  from public.profile_privacy_rules pr
  where pr.user_id = p_user_id;

  v_vis := coalesce(v_vis, 'public');
  v_show_followers := coalesce(v_show_followers, true);
  v_show_following := coalesce(v_show_following, true);
  v_show_social_links := coalesce(v_show_social_links, true);

  if v_vis = 'private' then
    return '{}'::jsonb;
  end if;

  if v_show_followers then
    select coalesce(jsonb_agg(uf.follower_id::text order by uf.created_at desc), '[]'::jsonb)
    into v_followers
    from public.user_follows uf
    where uf.followed_id = p_user_id;
  end if;

  if v_show_following then
    select coalesce(jsonb_agg(uf.followed_id::text order by uf.created_at desc), '[]'::jsonb)
    into v_following
    from public.user_follows uf
    where uf.follower_id = p_user_id;
  end if;

  return jsonb_strip_nulls(jsonb_build_object(
    'avatar', v_meta->'avatar',
    'color', v_meta->'color',
    'nickColor', v_meta->'nickColor',
    'animation', v_meta->'animation',
    'bio', v_meta->'bio',
    'country', v_meta->'country',
    'profileTheme', v_meta->'profileTheme',
    'frameStyle', v_meta->'frameStyle',
    'accentStyle', v_meta->'accentStyle',
    'profileEmblem', v_meta->'profileEmblem',
    'profileTitle', v_meta->'profileTitle',
    'profileStatus', v_meta->'profileStatus',
    'presenceStatus', v_meta->'presenceStatus',
    'profileTag', v_meta->'profileTag',
    'lookingFor', v_meta->'lookingFor',
    'profileMilestone', v_meta->'profileMilestone',
    'showcaseSlotsBonus', v_meta->'showcaseSlotsBonus',
    'proIntro', v_meta->'proIntro',
    'socialLinks', case when v_show_social_links then coalesce(v_meta->'socialLinks', '{}'::jsonb) else '{}'::jsonb end,
    'pinnedBadges', coalesce(v_meta->'pinnedBadges', '[]'::jsonb),
    'unlockedBadges', coalesce(v_meta->'unlockedBadges', '[]'::jsonb),
    'unlockedFrames', coalesce(v_meta->'unlockedFrames', '[]'::jsonb),
    'unlockedAccents', coalesce(v_meta->'unlockedAccents', '[]'::jsonb),
    'unlockedEmblems', coalesce(v_meta->'unlockedEmblems', '[]'::jsonb),
    'featuredRecipeIds', coalesce(v_meta->'featuredRecipeIds', '[]'::jsonb),
    'publicCollections', coalesce(v_meta->'publicCollections', '[]'::jsonb),
    'followers', case when v_show_followers then v_followers else null end,
    'following', case when v_show_following then v_following else null end
  ));
end;
$$;

revoke all on function public.get_public_profile_meta(uuid) from public;
grant execute on function public.get_public_profile_meta(uuid) to anon, authenticated;
