-- Admin list extensions, audit log, home location RPC, discovery RPCs, block list helper.

-- ── admin_audit_log ────────────────────────────────────────────
create table if not exists public.admin_audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_user_id uuid references public.profiles(id) on delete set null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_audit_log_created on public.admin_audit_log (created_at desc);

alter table public.admin_audit_log enable row level security;

drop policy if exists "admin_audit_log_select_admins" on public.admin_audit_log;
create policy "admin_audit_log_select_admins" on public.admin_audit_log
for select using (public.is_current_user_admin());

-- Rows inserted only via security definer RPC (no direct client insert).

create or replace function public.admin_log_action(
  p_action text,
  p_target_user_id uuid default null,
  p_payload jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if not public.is_current_user_admin() then
    raise exception 'admin_required' using errcode = '42501';
  end if;
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  insert into public.admin_audit_log (actor_id, action, target_user_id, payload)
  values (v_uid, trim(coalesce(p_action, '')), p_target_user_id, coalesce(p_payload, '{}'::jsonb));
end;
$$;

revoke all on function public.admin_log_action(text, uuid, jsonb) from public;
grant execute on function public.admin_log_action(text, uuid, jsonb) to authenticated;

create or replace function public.admin_list_audit(p_limit int default 80)
returns table (
  id bigint,
  actor_id uuid,
  action text,
  target_user_id uuid,
  payload jsonb,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_lim int := greatest(1, least(500, coalesce(p_limit, 80)));
begin
  if not public.is_current_user_admin() then
    raise exception 'admin_required' using errcode = '42501';
  end if;
  return query
  select a.id, a.actor_id, a.action, a.target_user_id, a.payload, a.created_at
  from public.admin_audit_log a
  order by a.created_at desc
  limit v_lim;
end;
$$;

revoke all on function public.admin_list_audit(int) from public;
grant execute on function public.admin_list_audit(int) to authenticated;

-- ── Replace admin_list_profiles (sort + extra columns) ───────────
create or replace function public.admin_list_profiles(
  p_sort text default 'created_at',
  p_dir text default 'desc'
)
returns table (
  id uuid,
  username text,
  email text,
  is_admin boolean,
  is_banned boolean,
  tier text,
  newsletter boolean,
  streak int,
  total_cooked int,
  perk_count bigint,
  discoverable boolean,
  home_lat double precision,
  home_lng double precision,
  last_sign_in_at timestamptz,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_sort text := lower(trim(coalesce(p_sort, 'created_at')));
  v_dir text := lower(trim(coalesce(p_dir, 'desc')));
begin
  if not exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true
  ) then
    raise exception 'admin_required' using errcode = '42501';
  end if;

  if v_sort not in ('created_at', 'username', 'streak', 'total_cooked', 'perk_count', 'last_sign_in') then
    v_sort := 'created_at';
  end if;
  if v_dir not in ('asc', 'desc') then
    v_dir := 'desc';
  end if;

  return query
  select
    p.id,
    p.username,
    coalesce(u.email::text, '') as email,
    p.is_admin,
    p.is_banned,
    p.tier,
    p.newsletter,
    coalesce(p.streak, 0)::int as streak,
    coalesce(p.total_cooked, 0)::int as total_cooked,
    coalesce(perk.cnt, 0::bigint) as perk_count,
    coalesce(p.discoverable, false) as discoverable,
    p.home_lat,
    p.home_lng,
    u.last_sign_in_at,
    p.created_at
  from public.profiles p
  join auth.users u on u.id = p.id
  left join lateral (
    select count(*)::bigint as cnt from public.user_perks up where up.user_id = p.id
  ) perk on true
  order by
    case when v_sort = 'created_at' and v_dir = 'desc' then p.created_at end desc nulls last,
    case when v_sort = 'created_at' and v_dir = 'asc' then p.created_at end asc nulls last,
    case when v_sort = 'username' and v_dir = 'asc' then lower(p.username) end asc nulls last,
    case when v_sort = 'username' and v_dir = 'desc' then lower(p.username) end desc nulls last,
    case when v_sort = 'streak' and v_dir = 'desc' then p.streak end desc nulls last,
    case when v_sort = 'streak' and v_dir = 'asc' then p.streak end asc nulls last,
    case when v_sort = 'total_cooked' and v_dir = 'desc' then p.total_cooked end desc nulls last,
    case when v_sort = 'total_cooked' and v_dir = 'asc' then p.total_cooked end asc nulls last,
    case when v_sort = 'perk_count' and v_dir = 'desc' then coalesce(perk.cnt, 0::bigint) end desc nulls last,
    case when v_sort = 'perk_count' and v_dir = 'asc' then coalesce(perk.cnt, 0::bigint) end asc nulls last,
    case when v_sort = 'last_sign_in' and v_dir = 'desc' then u.last_sign_in_at end desc nulls last,
    case when v_sort = 'last_sign_in' and v_dir = 'asc' then u.last_sign_in_at end asc nulls last,
    p.created_at desc;
end;
$$;

revoke all on function public.admin_list_profiles(text, text) from public;
grant execute on function public.admin_list_profiles(text, text) to authenticated;

-- ── Home location (7-day cooldown for non-admins) ────────────────
create or replace function public.profile_set_home_location(
  p_lat double precision,
  p_lng double precision,
  p_discoverable boolean,
  p_consent boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_is_admin boolean;
  v_last timestamptz;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  if p_lat is null or p_lng is null
     or p_lat < -90 or p_lat > 90 or p_lng < -180 or p_lng > 180 then
    raise exception 'invalid_coordinates' using errcode = '22023';
  end if;

  select p.is_admin, p.location_updated_at
  into v_is_admin, v_last
  from public.profiles p
  where p.id = v_uid;

  if v_is_admin is null then
    raise exception 'profile_not_found' using errcode = '23503';
  end if;

  if not v_is_admin then
    if v_last is not null and v_last > now() - interval '7 days' then
      raise exception 'location_cooldown' using errcode = '23514';
    end if;
  end if;

  update public.profiles
  set
    home_lat = p_lat,
    home_lng = p_lng,
    discoverable = coalesce(p_discoverable, discoverable),
    location_updated_at = now(),
    location_consent_at = case when coalesce(p_consent, false) then now() else location_consent_at end
  where id = v_uid;
end;
$$;

revoke all on function public.profile_set_home_location(double precision, double precision, boolean, boolean) from public;
grant execute on function public.profile_set_home_location(double precision, double precision, boolean, boolean) to authenticated;

create or replace function public.admin_override_user_location(
  p_user_id uuid,
  p_lat double precision,
  p_lng double precision
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_current_user_admin() then
    raise exception 'admin_required' using errcode = '42501';
  end if;
  if p_user_id is null or p_lat is null or p_lng is null then
    raise exception 'invalid_payload' using errcode = '22023';
  end if;
  update public.profiles
  set home_lat = p_lat, home_lng = p_lng, location_updated_at = now()
  where id = p_user_id;
  insert into public.admin_audit_log (actor_id, action, target_user_id, payload)
  values (
    auth.uid(),
    'override_location',
    p_user_id,
    jsonb_build_object('lat', p_lat, 'lng', p_lng)
  );
end;
$$;

revoke all on function public.admin_override_user_location(uuid, double precision, double precision) from public;
grant execute on function public.admin_override_user_location(uuid, double precision, double precision) to authenticated;

-- ── Block list with usernames (definer) ─────────────────────────
create or replace function public.list_my_blocks_detailed()
returns table (
  blocked_id uuid,
  username text
)
language sql
security definer
set search_path = public
stable
as $$
  select b.blocked_id, pr.username
  from public.user_blocks b
  join public.profiles pr on pr.id = b.blocked_id
  where b.blocker_id = auth.uid();
$$;

revoke all on function public.list_my_blocks_detailed() from public;
grant execute on function public.list_my_blocks_detailed() to authenticated;

-- ── Discovery: nearby profiles (server-side exclusions) ─────────
create or replace function public.discover_nearby_profiles(
  p_radius_km numeric,
  p_limit int default 40
)
returns table (
  id uuid,
  username text,
  distance_km double precision,
  tier text
)
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_uid uuid := auth.uid();
  v_lat double precision;
  v_lng double precision;
  v_rad numeric := greatest(0.5::numeric, least(500::numeric, coalesce(p_radius_km, 50::numeric)));
  v_lim int := greatest(1, least(200, coalesce(p_limit, 40)));
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  select p.home_lat, p.home_lng into v_lat, v_lng
  from public.profiles p
  where p.id = v_uid;

  if v_lat is null or v_lng is null then
    raise exception 'viewer_no_home_location' using errcode = '23502';
  end if;

  return query
  select
    p.id,
    p.username,
    (
      6371 * acos(
        least(
          1::double precision,
          greatest(
            -1::double precision,
            cos(radians(v_lat)) * cos(radians(p.home_lat))
              * cos(radians(p.home_lng) - radians(v_lng))
              + sin(radians(v_lat)) * sin(radians(p.home_lat))
          )
        )
      )
    )::double precision as distance_km,
    p.tier
  from public.profiles p
  where p.id <> v_uid
    and coalesce(p.discoverable, false) = true
    and p.home_lat is not null
    and p.home_lng is not null
    and coalesce(p.is_admin, false) = false
    and coalesce(lower(p.tier), 'free') <> 'family'
    and not exists (select 1 from public.moderators m where m.user_id = p.id)
    and not exists (
      select 1 from public.user_blocks b
      where (b.blocker_id = v_uid and b.blocked_id = p.id)
         or (b.blocker_id = p.id and b.blocked_id = v_uid)
    )
    and (
      6371 * acos(
        least(
          1::double precision,
          greatest(
            -1::double precision,
            cos(radians(v_lat)) * cos(radians(p.home_lat))
              * cos(radians(p.home_lng) - radians(v_lng))
              + sin(radians(v_lat)) * sin(radians(p.home_lat))
          )
        )
      )
    ) <= v_rad::double precision
  order by distance_km asc
  limit v_lim;
end;
$$;

revoke all on function public.discover_nearby_profiles(numeric, int) from public;
grant execute on function public.discover_nearby_profiles(numeric, int) to authenticated;

create or replace function public.discover_public_groups_nearby(
  p_radius_km numeric,
  p_limit int default 30
)
returns table (
  group_id uuid,
  name text,
  icon text,
  distance_km double precision
)
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_uid uuid := auth.uid();
  v_lat double precision;
  v_lng double precision;
  v_rad numeric := greatest(0.5::numeric, least(500::numeric, coalesce(p_radius_km, 50::numeric)));
  v_lim int := greatest(1, least(100, coalesce(p_limit, 30)));
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  select p.home_lat, p.home_lng into v_lat, v_lng
  from public.profiles p
  where p.id = v_uid;

  if v_lat is null or v_lng is null then
    raise exception 'viewer_no_home_location' using errcode = '23502';
  end if;

  return query
  select
    g.id,
    g.name,
    g.icon,
    (
      6371 * acos(
        least(
          1::double precision,
          greatest(
            -1::double precision,
            cos(radians(v_lat)) * cos(radians(g.center_lat))
              * cos(radians(g.center_lng) - radians(v_lng))
              + sin(radians(v_lat)) * sin(radians(g.center_lat))
          )
        )
      )
    )::double precision as distance_km
  from public.community_groups g
  join public.profiles cr on cr.id = g.created_by
  where coalesce(g.is_location_public, false) = true
    and g.center_lat is not null
    and g.center_lng is not null
    and coalesce(cr.discoverable, false) = true
    and coalesce(cr.is_admin, false) = false
    and coalesce(lower(cr.tier), 'free') <> 'family'
    and not exists (select 1 from public.moderators m where m.user_id = cr.id)
    and (
      6371 * acos(
        least(
          1::double precision,
          greatest(
            -1::double precision,
            cos(radians(v_lat)) * cos(radians(g.center_lat))
              * cos(radians(g.center_lng) - radians(v_lng))
              + sin(radians(v_lat)) * sin(radians(g.center_lat))
          )
        )
      )
    ) <= v_rad::double precision
  order by distance_km asc
  limit v_lim;
end;
$$;

revoke all on function public.discover_public_groups_nearby(numeric, int) from public;
grant execute on function public.discover_public_groups_nearby(numeric, int) to authenticated;

-- For client UIs (e.g. battle list) that need discoverable without broad profile SELECT.
create or replace function public.discoverable_flags(p_user_ids uuid[])
returns table (id uuid, discoverable boolean)
language sql
security definer
set search_path = public
stable
as $$
  select p.id, coalesce(p.discoverable, false) as discoverable
  from public.profiles p
  where p.id = any(coalesce(p_user_ids, array[]::uuid[]));
$$;

revoke all on function public.discoverable_flags(uuid[]) from public;
grant execute on function public.discoverable_flags(uuid[]) to authenticated;
