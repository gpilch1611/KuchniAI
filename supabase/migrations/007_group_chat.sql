-- 007_group_chat.sql
-- Realtime group chat for community groups.

create table if not exists community_group_chat (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references community_groups(id) on delete cascade not null,
  user_id uuid references profiles(id) on delete cascade not null,
  user_name text not null,
  text text not null check (char_length(text) <= 500),
  created_at timestamptz not null default now()
);

create index if not exists idx_group_chat_group_created
  on community_group_chat(group_id, created_at);

alter table community_group_chat enable row level security;

drop policy if exists "group_chat_read_members" on community_group_chat;
create policy "group_chat_read_members" on community_group_chat
for select using (
  exists (
    select 1
    from community_group_members m
    where m.group_id = community_group_chat.group_id
      and m.user_id = auth.uid()
  )
);

drop policy if exists "group_chat_insert_members" on community_group_chat;
create policy "group_chat_insert_members" on community_group_chat
for insert with check (
  auth.uid() = user_id
  and exists (
    select 1
    from community_group_members m
    where m.group_id = community_group_chat.group_id
      and m.user_id = auth.uid()
  )
);

drop policy if exists "group_chat_delete_own_or_admin" on community_group_chat;
create policy "group_chat_delete_own_or_admin" on community_group_chat
for delete using (
  auth.uid() = user_id
  or exists (select 1 from profiles p where p.id = auth.uid() and p.is_admin)
);

alter publication supabase_realtime add table community_group_chat;
