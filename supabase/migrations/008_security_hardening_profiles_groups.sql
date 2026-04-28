-- 008_security_hardening_profiles_groups.sql
-- Security hardening: prevent self-escalation on profiles and enforce private groups visibility.

-- Profiles: owner can update only non-sensitive columns.
drop policy if exists "profiles_update_own" on profiles;
create policy "profiles_update_own" on profiles
for update
using (auth.uid() = id)
with check (
  auth.uid() = id
  and is_admin = (select p.is_admin from profiles p where p.id = auth.uid())
  and is_banned = (select p.is_banned from profiles p where p.id = auth.uid())
  and tier = (select p.tier from profiles p where p.id = auth.uid())
  and stripe_customer_id is not distinct from (select p.stripe_customer_id from profiles p where p.id = auth.uid())
);

-- Community groups: private groups visible only to members/admin.
drop policy if exists "community_groups_read_all" on community_groups;
create policy "community_groups_read_visible" on community_groups
for select using (
  type = 'public'
  or exists (
    select 1 from community_group_members m
    where m.group_id = community_groups.id
      and m.user_id = auth.uid()
  )
  or exists (select 1 from profiles p where p.id = auth.uid() and p.is_admin)
);

drop policy if exists "community_group_members_read_all" on community_group_members;
create policy "community_group_members_read_visible" on community_group_members
for select using (
  exists (
    select 1 from community_group_members selfm
    where selfm.group_id = community_group_members.group_id
      and selfm.user_id = auth.uid()
  )
  or exists (
    select 1
    from community_groups g
    where g.id = community_group_members.group_id
      and g.type = 'public'
  )
  or exists (select 1 from profiles p where p.id = auth.uid() and p.is_admin)
);
