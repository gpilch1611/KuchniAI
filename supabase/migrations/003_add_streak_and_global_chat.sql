-- Add columns used by gamification updates
alter table profiles
  add column if not exists streak integer default 0,
  add column if not exists total_cooked integer default 0,
  add column if not exists streak_updated date;

-- Add global chat table used by community chat
create table if not exists global_chat (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade not null,
  user_name text not null,
  text text not null,
  channel text not null default 'pl' check (channel in ('pl', 'en')),
  created_at timestamptz default now()
);

alter table global_chat enable row level security;

create policy "global_chat_read_all"
  on global_chat for select
  using (true);

create policy "global_chat_insert_own"
  on global_chat for insert
  with check (auth.uid() = user_id);
