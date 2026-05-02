-- 018_super_social_profile_foundation.sql
-- Foundation tables for Profile v2 social graph, activity, privacy and analytics.

create table if not exists user_follows (
  follower_id uuid not null references profiles(id) on delete cascade,
  followed_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followed_id),
  constraint user_follows_not_self check (follower_id <> followed_id)
);

create index if not exists user_follows_followed_idx on user_follows(followed_id, created_at desc);

create table if not exists profile_activity_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references profiles(id) on delete cascade,
  subject_id uuid not null references profiles(id) on delete cascade,
  event_type text not null,
  title text not null default '',
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists profile_activity_events_subject_idx on profile_activity_events(subject_id, created_at desc);
create index if not exists profile_activity_events_actor_idx on profile_activity_events(actor_id, created_at desc);

create table if not exists profile_privacy_rules (
  user_id uuid primary key references profiles(id) on delete cascade,
  profile_visibility text not null default 'public' check (profile_visibility in ('public', 'followers_only', 'private')),
  show_followers boolean not null default true,
  show_following boolean not null default true,
  show_activity boolean not null default true,
  dm_permission text not null default 'everyone' check (dm_permission in ('everyone', 'followers_only', 'nobody')),
  show_social_links boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists profile_stats_daily (
  user_id uuid not null references profiles(id) on delete cascade,
  day date not null,
  profile_views integer not null default 0,
  profile_visitors integer not null default 0,
  follows_gained integer not null default 0,
  link_clicks integer not null default 0,
  recipe_opens integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

create index if not exists profile_stats_daily_day_idx on profile_stats_daily(day desc);

alter table user_follows enable row level security;
alter table profile_activity_events enable row level security;
alter table profile_privacy_rules enable row level security;
alter table profile_stats_daily enable row level security;

drop policy if exists "user_follows_read_visible" on user_follows;
create policy "user_follows_read_visible" on user_follows
for select using (
  auth.uid() = follower_id
  or auth.uid() = followed_id
  or exists (
    select 1
    from profile_privacy_rules pr
    where pr.user_id = followed_id
      and pr.show_followers = true
      and pr.profile_visibility <> 'private'
  )
  or not exists (select 1 from profile_privacy_rules pr where pr.user_id = followed_id)
);

drop policy if exists "user_follows_write_own" on user_follows;
create policy "user_follows_write_own" on user_follows
for all using (auth.uid() = follower_id)
with check (auth.uid() = follower_id);

drop policy if exists "profile_activity_events_read_visible" on profile_activity_events;
create policy "profile_activity_events_read_visible" on profile_activity_events
for select using (
  auth.uid() = subject_id
  or exists (
    select 1
    from profile_privacy_rules pr
    where pr.user_id = subject_id
      and pr.show_activity = true
      and pr.profile_visibility <> 'private'
  )
  or not exists (select 1 from profile_privacy_rules pr where pr.user_id = subject_id)
);

drop policy if exists "profile_activity_events_insert_actor" on profile_activity_events;
create policy "profile_activity_events_insert_actor" on profile_activity_events
for insert with check (auth.uid() = actor_id);

drop policy if exists "profile_privacy_rules_read_visible" on profile_privacy_rules;
create policy "profile_privacy_rules_read_visible" on profile_privacy_rules
for select using (
  auth.uid() = user_id
  or profile_visibility <> 'private'
);

drop policy if exists "profile_privacy_rules_write_own" on profile_privacy_rules;
create policy "profile_privacy_rules_write_own" on profile_privacy_rules
for all using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "profile_stats_daily_read_own_or_admin" on profile_stats_daily;
create policy "profile_stats_daily_read_own_or_admin" on profile_stats_daily
for select using (
  auth.uid() = user_id
  or exists (select 1 from profiles p where p.id = auth.uid() and p.is_admin = true)
);

drop policy if exists "profile_stats_daily_write_own" on profile_stats_daily;
create policy "profile_stats_daily_write_own" on profile_stats_daily
for all using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create or replace function touch_profile_privacy_rules_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profile_privacy_rules_updated_at on profile_privacy_rules;
create trigger trg_profile_privacy_rules_updated_at
before update on profile_privacy_rules
for each row execute function touch_profile_privacy_rules_updated_at();

create or replace function touch_profile_stats_daily_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profile_stats_daily_updated_at on profile_stats_daily;
create trigger trg_profile_stats_daily_updated_at
before update on profile_stats_daily
for each row execute function touch_profile_stats_daily_updated_at();
