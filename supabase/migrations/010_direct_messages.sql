-- 010_direct_messages.sql
-- Private direct messages (1:1) with RLS + realtime.

create table if not exists direct_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references profiles(id) on delete cascade,
  sender_name text not null default '',
  recipient_id uuid not null references profiles(id) on delete cascade,
  recipient_name text not null default '',
  text text not null check (length(trim(text)) > 0 and length(text) <= 500),
  created_at timestamptz not null default now(),
  constraint direct_messages_sender_not_recipient check (sender_id <> recipient_id)
);

create index if not exists idx_direct_messages_sender_recipient_created
  on direct_messages(sender_id, recipient_id, created_at);

create index if not exists idx_direct_messages_recipient_sender_created
  on direct_messages(recipient_id, sender_id, created_at);

create index if not exists idx_direct_messages_pair_created
  on direct_messages(least(sender_id, recipient_id), greatest(sender_id, recipient_id), created_at desc);

alter table direct_messages enable row level security;

drop policy if exists "direct_messages_read_participant" on direct_messages;
create policy "direct_messages_read_participant" on direct_messages
  for select using (
    auth.uid() = sender_id or auth.uid() = recipient_id
  );

drop policy if exists "direct_messages_insert_sender_only" on direct_messages;
create policy "direct_messages_insert_sender_only" on direct_messages
  for insert with check (
    auth.uid() = sender_id
  );

drop policy if exists "direct_messages_delete_participant_admin" on direct_messages;
create policy "direct_messages_delete_participant_admin" on direct_messages
  for delete using (
    auth.uid() = sender_id
    or auth.uid() = recipient_id
    or exists (select 1 from profiles p where p.id = auth.uid() and p.is_admin)
  );

alter publication supabase_realtime add table direct_messages;
