-- 005_community_groups.sql
-- Shared community groups and memberships (replaces local-only storage).

create table if not exists community_groups (
  id uuid primary key default gen_random_uuid(),
  icon text not null default '🍽️',
  name text not null,
  description text not null default '',
  type text not null default 'public' check (type in ('public','private')),
  created_by uuid references profiles(id) on delete cascade not null,
  creator_name text not null,
  created_at timestamptz not null default now()
);

create table if not exists community_group_members (
  group_id uuid references community_groups(id) on delete cascade not null,
  user_id uuid references profiles(id) on delete cascade not null,
  user_name text not null,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create index if not exists idx_comm_group_members_user on community_group_members(user_id);
create index if not exists idx_comm_group_members_group on community_group_members(group_id);
create index if not exists idx_comm_groups_created_at on community_groups(created_at desc);

alter table community_groups enable row level security;
alter table community_group_members enable row level security;

drop policy if exists "community_groups_read_all" on community_groups;
create policy "community_groups_read_all" on community_groups for select using (true);

drop policy if exists "community_groups_create_auth" on community_groups;
create policy "community_groups_create_auth" on community_groups for insert with check (auth.uid() = created_by);

drop policy if exists "community_groups_update_creator_admin" on community_groups;
create policy "community_groups_update_creator_admin" on community_groups
for update using (
  created_by = auth.uid()
  or exists (select 1 from profiles p where p.id = auth.uid() and p.is_admin)
);

drop policy if exists "community_groups_delete_creator_admin" on community_groups;
create policy "community_groups_delete_creator_admin" on community_groups
for delete using (
  created_by = auth.uid()
  or exists (select 1 from profiles p where p.id = auth.uid() and p.is_admin)
);

drop policy if exists "community_group_members_read_all" on community_group_members;
create policy "community_group_members_read_all" on community_group_members for select using (true);

drop policy if exists "community_group_members_insert_own" on community_group_members;
create policy "community_group_members_insert_own" on community_group_members
for insert with check (auth.uid() = user_id);

drop policy if exists "community_group_members_delete_own_admin" on community_group_members;
create policy "community_group_members_delete_own_admin" on community_group_members
for delete using (
  auth.uid() = user_id
  or exists (select 1 from profiles p where p.id = auth.uid() and p.is_admin)
);
