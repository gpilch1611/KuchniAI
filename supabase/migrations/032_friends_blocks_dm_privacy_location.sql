-- Friends, user blocks, home location fields, DM privacy in secure RPC, friend status RPC.

-- ── friend_requests ─────────────────────────────────────────────
create table if not exists public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references public.profiles(id) on delete cascade,
  to_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  constraint friend_requests_not_self check (from_id <> to_id),
  constraint friend_requests_unique_pair unique (from_id, to_id)
);

create index if not exists idx_friend_requests_to on public.friend_requests (to_id, status);
create index if not exists idx_friend_requests_from on public.friend_requests (from_id, status);

alter table public.friend_requests enable row level security;

drop policy if exists "friend_requests_select_parties" on public.friend_requests;
create policy "friend_requests_select_parties" on public.friend_requests
for select using (from_id = auth.uid() or to_id = auth.uid());

drop policy if exists "friend_requests_insert_own" on public.friend_requests;
create policy "friend_requests_insert_own" on public.friend_requests
for insert with check (from_id = auth.uid());

drop policy if exists "friend_requests_update_recipient" on public.friend_requests;
create policy "friend_requests_update_recipient" on public.friend_requests
for update using (to_id = auth.uid() and status = 'pending');

-- ── user_blocks ─────────────────────────────────────────────────
create table if not exists public.user_blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint user_blocks_not_self check (blocker_id <> blocked_id)
);

create index if not exists idx_user_blocks_blocked on public.user_blocks (blocked_id);

alter table public.user_blocks enable row level security;

drop policy if exists "user_blocks_select_own" on public.user_blocks;
create policy "user_blocks_select_own" on public.user_blocks
for select using (blocker_id = auth.uid());

drop policy if exists "user_blocks_insert_own" on public.user_blocks;
create policy "user_blocks_insert_own" on public.user_blocks
for insert with check (blocker_id = auth.uid());

drop policy if exists "user_blocks_delete_own" on public.user_blocks;
create policy "user_blocks_delete_own" on public.user_blocks
for delete using (blocker_id = auth.uid());

-- ── profiles: home / discovery (nullable) ───────────────────────
alter table public.profiles
  add column if not exists home_lat double precision,
  add column if not exists home_lng double precision,
  add column if not exists location_updated_at timestamptz,
  add column if not exists location_consent_at timestamptz,
  add column if not exists discoverable boolean not null default false;

-- ── community_groups: optional map pin ──────────────────────────
alter table public.community_groups
  add column if not exists center_lat double precision,
  add column if not exists center_lng double precision,
  add column if not exists is_location_public boolean not null default false;

-- ── Replace DM RPC: blocks + privacy (followers or accepted friends) ─
create or replace function public.social_send_direct_message_secure(
  p_recipient_id uuid,
  p_text text
)
returns public.direct_messages
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_text text := trim(coalesce(p_text, ''));
  v_row public.direct_messages;
  v_priv boolean;
  v_ignore_dm boolean;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  if p_recipient_id is null or p_recipient_id = v_uid then
    raise exception 'invalid_recipient' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles p where p.id = p_recipient_id) then
    raise exception 'recipient_not_found' using errcode = '23503';
  end if;
  if v_text = '' or length(v_text) > 500 then
    raise exception 'invalid_message_text' using errcode = '22023';
  end if;

  if exists (
    select 1 from public.user_blocks b
    where (b.blocker_id = p_recipient_id and b.blocked_id = v_uid)
       or (b.blocker_id = v_uid and b.blocked_id = p_recipient_id)
  ) then
    raise exception 'dm_blocked' using errcode = '42501';
  end if;

  select coalesce((pr.profile_meta->'privacy'->>'ignoreDmFromStrangers')::boolean, false)
  into v_ignore_dm
  from public.profiles pr
  where pr.id = p_recipient_id;

  if v_ignore_dm then
    if not exists (
      select 1 from public.user_follows uf
      where uf.follower_id = v_uid and uf.followed_id = p_recipient_id
    ) and not exists (
      select 1 from public.friend_requests fr
      where fr.status = 'accepted'
        and (
          (fr.from_id = v_uid and fr.to_id = p_recipient_id)
          or (fr.from_id = p_recipient_id and fr.to_id = v_uid)
        )
    ) then
      raise exception 'dm_blocked_by_recipient_privacy' using errcode = '42501';
    end if;
  end if;

  insert into public.direct_messages (sender_id, sender_name, recipient_id, recipient_name, text)
  values (v_uid, '', p_recipient_id, '', v_text)
  returning * into v_row;
  return v_row;
end;
$$;

-- ── Friend helpers (security definer) ───────────────────────────
create or replace function public.social_friend_send(p_to_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '42501'; end if;
  if p_to_id is null or p_to_id = v_uid then raise exception 'invalid_target' using errcode = '22023'; end if;
  if not exists (select 1 from public.profiles p where p.id = p_to_id) then
    raise exception 'target_not_found' using errcode = '23503';
  end if;
  if exists (select 1 from public.user_blocks b where (b.blocker_id = p_to_id and b.blocked_id = v_uid) or (b.blocker_id = v_uid and b.blocked_id = p_to_id)) then
    raise exception 'friend_blocked' using errcode = '42501';
  end if;
  if exists (select 1 from public.friend_requests fr where fr.status = 'accepted' and ((fr.from_id = v_uid and fr.to_id = p_to_id) or (fr.from_id = p_to_id and fr.to_id = v_uid))) then
    raise exception 'already_friends' using errcode = '23505';
  end if;
  if exists (select 1 from public.friend_requests fr where fr.status = 'pending' and fr.from_id = v_uid and fr.to_id = p_to_id) then
    return;
  end if;
  if exists (select 1 from public.friend_requests fr where fr.status = 'pending' and fr.from_id = p_to_id and fr.to_id = v_uid) then
    raise exception 'incoming_pending_respond_first' using errcode = '23505';
  end if;
  insert into public.friend_requests (from_id, to_id, status) values (v_uid, p_to_id, 'pending');
end;
$$;

create or replace function public.social_friend_respond(p_from_id uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '42501'; end if;
  if p_from_id is null or p_from_id = v_uid then raise exception 'invalid_from' using errcode = '22023'; end if;
  update public.friend_requests fr
  set status = case when p_accept then 'accepted' else 'rejected' end
  where fr.from_id = p_from_id and fr.to_id = v_uid and fr.status = 'pending';
  if not found then
    raise exception 'no_pending_request' using errcode = '23503';
  end if;
end;
$$;

create or replace function public.social_friend_status(p_other uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_uid uuid := auth.uid();
  r jsonb := '{}'::jsonb;
begin
  if v_uid is null or p_other is null or p_other = v_uid then
    return jsonb_build_object('outgoing_pending', false, 'incoming_pending', false, 'friends', false);
  end if;
  r := jsonb_build_object(
    'outgoing_pending', exists (select 1 from public.friend_requests fr where fr.from_id = v_uid and fr.to_id = p_other and fr.status = 'pending'),
    'incoming_pending', exists (select 1 from public.friend_requests fr where fr.from_id = p_other and fr.to_id = v_uid and fr.status = 'pending'),
    'friends', exists (
      select 1 from public.friend_requests fr
      where fr.status = 'accepted'
        and ((fr.from_id = v_uid and fr.to_id = p_other) or (fr.from_id = p_other and fr.to_id = v_uid))
    )
  );
  return r;
end;
$$;

grant execute on function public.social_friend_send(uuid) to authenticated;
grant execute on function public.social_friend_respond(uuid, boolean) to authenticated;
grant execute on function public.social_friend_status(uuid) to authenticated;
