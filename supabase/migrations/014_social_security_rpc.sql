-- 014_social_security_rpc.sql
-- Move key social rules from UI to backend (RPC/trigger constraints).

create or replace function public.social_username_for(p_user_id uuid)
returns text
language sql
stable
set search_path = public
as $$
  select coalesce(p.username, '')
  from public.profiles p
  where p.id = p_user_id
  limit 1;
$$;

create or replace function public.social_tier_for(p_user_id uuid)
returns text
language sql
stable
set search_path = public
as $$
  select coalesce(p.tier, 'free')
  from public.profiles p
  where p.id = p_user_id
  limit 1;
$$;

create or replace function public.social_is_admin(p_user_id uuid)
returns boolean
language sql
stable
set search_path = public
as $$
  select exists(
    select 1
    from public.profiles p
    where p.id = p_user_id
      and p.is_admin = true
  );
$$;

create or replace function public.social_sync_user_name_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_table_name = 'global_chat' then
    new.user_name := public.social_username_for(new.user_id);
    return new;
  end if;

  if tg_table_name = 'community_group_chat' then
    new.user_name := public.social_username_for(new.user_id);
    return new;
  end if;

  if tg_table_name = 'community_group_members' then
    new.user_name := public.social_username_for(new.user_id);
    return new;
  end if;

  if tg_table_name = 'community_groups' then
    new.creator_name := public.social_username_for(new.created_by);
    return new;
  end if;

  if tg_table_name = 'recipe_comments' then
    new.user_name := public.social_username_for(new.user_id);
    return new;
  end if;

  if tg_table_name = 'reports' then
    new.reporter_name := public.social_username_for(new.reporter_id);
    return new;
  end if;

  if tg_table_name = 'direct_messages' then
    new.sender_name := public.social_username_for(new.sender_id);
    new.recipient_name := public.social_username_for(new.recipient_id);
    return new;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_global_chat_sync_user_name on public.global_chat;
create trigger trg_global_chat_sync_user_name
before insert or update on public.global_chat
for each row
execute function public.social_sync_user_name_fields();

drop trigger if exists trg_group_chat_sync_user_name on public.community_group_chat;
create trigger trg_group_chat_sync_user_name
before insert or update on public.community_group_chat
for each row
execute function public.social_sync_user_name_fields();

drop trigger if exists trg_group_members_sync_user_name on public.community_group_members;
create trigger trg_group_members_sync_user_name
before insert or update on public.community_group_members
for each row
execute function public.social_sync_user_name_fields();

drop trigger if exists trg_groups_sync_creator_name on public.community_groups;
create trigger trg_groups_sync_creator_name
before insert or update on public.community_groups
for each row
execute function public.social_sync_user_name_fields();

drop trigger if exists trg_recipe_comments_sync_user_name on public.recipe_comments;
create trigger trg_recipe_comments_sync_user_name
before insert or update on public.recipe_comments
for each row
execute function public.social_sync_user_name_fields();

drop trigger if exists trg_reports_sync_reporter_name on public.reports;
create trigger trg_reports_sync_reporter_name
before insert or update on public.reports
for each row
execute function public.social_sync_user_name_fields();

drop trigger if exists trg_direct_messages_sync_names on public.direct_messages;
create trigger trg_direct_messages_sync_names
before insert or update on public.direct_messages
for each row
execute function public.social_sync_user_name_fields();

create or replace function public.community_create_group_secure(
  p_name text,
  p_type text default 'public',
  p_icon text default '🍽️'
)
returns public.community_groups
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_tier text;
  v_is_admin boolean;
  v_created_count integer;
  v_name text := left(trim(coalesce(p_name, '')), 64);
  v_type text := lower(trim(coalesce(p_type, 'public')));
  v_icon text := left(coalesce(nullif(trim(p_icon), ''), '🍽️'), 16);
  v_group public.community_groups;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  if v_name = '' then
    raise exception 'invalid_group_name' using errcode = '22023';
  end if;

  if v_type not in ('public', 'private') then
    raise exception 'invalid_group_type' using errcode = '22023';
  end if;

  v_tier := public.social_tier_for(v_uid);
  v_is_admin := public.social_is_admin(v_uid);
  if not v_is_admin and v_tier not in ('basic', 'premium', 'pro') then
    raise exception 'tier_not_allowed' using errcode = '42501';
  end if;

  if not v_is_admin then
    select count(*)::int into v_created_count
    from public.community_groups g
    where g.created_by = v_uid;
    if v_created_count >= 1 then
      raise exception 'group_create_limit_reached' using errcode = '23514';
    end if;
  end if;

  insert into public.community_groups (icon, name, description, type, created_by, creator_name)
  values (v_icon, v_name, '', v_type, v_uid, '')
  returning * into v_group;

  insert into public.community_group_members (group_id, user_id, user_name)
  values (v_group.id, v_uid, '')
  on conflict (group_id, user_id) do nothing;

  return v_group;
end;
$$;

create or replace function public.community_join_group_secure(
  p_group_id uuid
)
returns public.community_group_members
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_is_admin boolean;
  v_joined_count integer;
  v_member public.community_group_members;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  if p_group_id is null then
    raise exception 'invalid_group_id' using errcode = '22023';
  end if;

  if not exists (select 1 from public.community_groups g where g.id = p_group_id) then
    raise exception 'group_not_found' using errcode = '23503';
  end if;

  v_is_admin := public.social_is_admin(v_uid);
  if not v_is_admin then
    select count(*)::int into v_joined_count
    from public.community_group_members m
    where m.user_id = v_uid;
    if v_joined_count >= 3 then
      raise exception 'group_join_limit_reached' using errcode = '23514';
    end if;
  end if;

  insert into public.community_group_members (group_id, user_id, user_name)
  values (p_group_id, v_uid, '')
  on conflict (group_id, user_id)
  do update set user_name = excluded.user_name
  returning * into v_member;

  return v_member;
end;
$$;

create or replace function public.social_send_global_message_secure(
  p_text text,
  p_channel text default 'pl'
)
returns public.global_chat
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_text text := trim(coalesce(p_text, ''));
  v_channel text := lower(trim(coalesce(p_channel, 'pl')));
  v_row public.global_chat;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  if v_text = '' or length(v_text) > 1000 then
    raise exception 'invalid_message_text' using errcode = '22023';
  end if;
  if v_channel not in ('pl', 'en') then
    raise exception 'invalid_channel' using errcode = '22023';
  end if;

  insert into public.global_chat (user_id, user_name, text, channel)
  values (v_uid, '', v_text, v_channel)
  returning * into v_row;
  return v_row;
end;
$$;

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

  insert into public.direct_messages (sender_id, sender_name, recipient_id, recipient_name, text)
  values (v_uid, '', p_recipient_id, '', v_text)
  returning * into v_row;
  return v_row;
end;
$$;

create or replace function public.social_send_group_message_secure(
  p_group_id uuid,
  p_text text
)
returns public.community_group_chat
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_text text := trim(coalesce(p_text, ''));
  v_row public.community_group_chat;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  if p_group_id is null then
    raise exception 'invalid_group_id' using errcode = '22023';
  end if;
  if not exists (
    select 1
    from public.community_group_members m
    where m.group_id = p_group_id
      and m.user_id = v_uid
  ) then
    raise exception 'not_group_member' using errcode = '42501';
  end if;
  if v_text = '' or length(v_text) > 500 then
    raise exception 'invalid_message_text' using errcode = '22023';
  end if;

  insert into public.community_group_chat (group_id, user_id, user_name, text)
  values (p_group_id, v_uid, '', v_text)
  returning * into v_row;
  return v_row;
end;
$$;

grant execute on function public.community_create_group_secure(text, text, text) to authenticated;
grant execute on function public.community_join_group_secure(uuid) to authenticated;
grant execute on function public.social_send_global_message_secure(text, text) to authenticated;
grant execute on function public.social_send_direct_message_secure(uuid, text) to authenticated;
grant execute on function public.social_send_group_message_secure(uuid, text) to authenticated;
